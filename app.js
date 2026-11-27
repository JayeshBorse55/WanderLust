if (process.env.NODE_ENV !== "production") {
  require("dotenv").config();
}

const express = require("express");
const path = require("path");
const mongoose = require("mongoose");
const methodOverride = require("method-override");
const ejsMate = require("ejs-mate");
const session = require("express-session");
const MongoStore = require("connect-mongo");
const flash = require("connect-flash");
const passport = require("passport");
const LocalStrategy = require("passport-local");
const helmet = require("helmet");
const compression = require("compression");
const mongoSanitize = require("express-mongo-sanitize");

const ExpressError = require("./utils/ExpressError.js");
const categories = require("./utils/categories.js");
const User = require("./models/user.js");
const listingRouter = require("./routes/listing.js");
const reviewRouter = require("./routes/review.js");
const userRouter = require("./routes/user.js");
const pagesRouter = require("./routes/pages.js");
const bookingRouter = require("./routes/booking.js");

const isProd = process.env.NODE_ENV === "production";
const port = process.env.PORT || 8080;
const dbUrl = process.env.ATLASDB_URL || "mongodb://127.0.0.1:27017/wanderlust";

// Fail fast with a clear message instead of a confusing crash later
for (const key of ["SECRET", "MAP_TOKEN", "CLOUD_NAME", "CLOUD_API_KEY", "CLOUD_API_SECRET"]) {
  if (!process.env[key]) {
    console.error(`Missing environment variable ${key}. Copy .env.example to .env and fill it in.`);
    process.exit(1);
  }
}

const app = express();
if (isProd) app.set("trust proxy", 1); // needed for secure cookies behind Render/Heroku/etc.

app.engine("ejs", ejsMate);
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// ---------- Security & performance ----------
const cspDirectives = {
  "default-src": ["'self'"],
  "script-src": ["'self'", "https://cdn.jsdelivr.net", "https://api.mapbox.com"],
  "style-src": ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net", "https://cdnjs.cloudflare.com", "https://fonts.googleapis.com", "https://api.mapbox.com"],
  "font-src": ["'self'", "https://fonts.gstatic.com", "https://cdnjs.cloudflare.com"],
  "img-src": ["'self'", "data:", "blob:", "https://res.cloudinary.com", "https://images.unsplash.com", "https://*.mapbox.com"],
  "connect-src": ["'self'", "https://api.mapbox.com", "https://events.mapbox.com", "https://*.tiles.mapbox.com"],
  "worker-src": ["'self'", "blob:"],
  "child-src": ["blob:"],
  "object-src": ["'none'"],
};
if (!isProd) cspDirectives["upgrade-insecure-requests"] = null; // would break http://localhost in Safari

app.use(
  helmet({
    contentSecurityPolicy: { useDefaults: true, directives: cspDirectives },
    crossOriginEmbedderPolicy: false,
  })
);
app.use(compression());
app.use(express.urlencoded({ extended: true }));
app.use(mongoSanitize());
app.use(methodOverride("_method"));
app.use(express.static(path.join(__dirname, "public"), { maxAge: isProd ? "7d" : 0 }));

// ---------- Database & sessions ----------
mongoose
  .connect(dbUrl)
  .then(() => console.log("Connected to DB"))
  .catch((err) => {
    console.error("DB connection failed:", err.message);
    process.exit(1);
  });

// Safe defaults so templates (including the error page) render even if the session layer fails
app.use((req, res, next) => {
  res.locals.success = [];
  res.locals.error = [];
  res.locals.currUser = null;
  res.locals.categories = categories;
  res.locals.mapToken = process.env.MAP_TOKEN;
  // Stays are stored as UTC-midnight dates, so always format them in UTC
  res.locals.fmtDate = (d) =>
    new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  next();
});

const store = MongoStore.create({
  mongoUrl: dbUrl,
  touchAfter: 24 * 3600,
});
store.on("error", (e) => console.error("Session store error:", e.message));

app.use(
  session({
    store,
    name: "wl.sid",
    secret: process.env.SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 7 * 24 * 60 * 60 * 1000,
      httpOnly: true,
      sameSite: "lax", // also blocks cross-site form POSTs (CSRF) in modern browsers
      secure: isProd,
    },
  })
);
app.use(flash());

app.use(passport.initialize());
app.use(passport.session());
passport.use(new LocalStrategy(User.authenticate()));
passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());

app.use((req, res, next) => {
  res.locals.success = req.flash("success");
  res.locals.error = req.flash("error");
  res.locals.currUser = req.user;
  next();
});

// ---------- Routes ----------
app.use("/", pagesRouter);
app.use("/listings", listingRouter);
app.use("/listings/:id/reviews", reviewRouter);
app.use("/", bookingRouter);
app.use("/", userRouter);

app.all("*", (req, res, next) => next(new ExpressError(404, "Page not found")));

// ---------- Error handling ----------
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  let status = err.statusCode || 500;
  let message = err.message || "Something went wrong!";

  if (err.name === "CastError") {
    status = 404;
    message = "That page or item doesn't exist.";
  } else if (err.name === "MulterError") {
    status = 400;
    message = err.code === "LIMIT_FILE_SIZE" ? "Image is too large (max 5 MB)." : err.message;
  } else if (err.name === "ValidationError") {
    status = 400;
  }

  if (status >= 500) {
    console.error(err);
    if (isProd) message = "Something went wrong on our side. Please try again.";
  }
  res.status(status).render("error.ejs", { status, message });
});

app.listen(port, () => console.log(`Wanderlust running at http://localhost:${port}`));
