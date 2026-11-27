const express = require("express");
const router = express.Router();
const passport = require("passport");
const rateLimit = require("express-rate-limit");
const wrapAsync = require("../utils/wrapAsync.js");
const { saveRedirectUrl, validateSignup, ensureRole } = require("../middleware.js");
const userController = require("../controllers/users.js");

// Slow down brute-force attempts on auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    req.flash("error", "Too many attempts. Please try again in a few minutes.");
    res.redirect(req.path);
  },
});

// Registers /signup + /login (guest) or /host/signup + /host/login (host)
function authRoutes(role) {
  const base = role === "host" ? "/host" : "";

  router
    .route(`${base}/signup`)
    .get(userController.renderSignupForm(role))
    .post(authLimiter, validateSignup, wrapAsync(userController.signup(role)));

  router
    .route(`${base}/login`)
    .get(userController.renderLoginForm(role))
    .post(
      authLimiter,
      saveRedirectUrl,
      passport.authenticate("local", { failureRedirect: `${base}/login`, failureFlash: true }),
      ensureRole(role),
      userController.login(role)
    );
}

authRoutes("guest");
authRoutes("host");

router.post("/logout", userController.logout);

module.exports = router;
