const mongoose = require("mongoose");
const Listing = require("./models/listing.js");
const Review = require("./models/review.js");
const ExpressError = require("./utils/ExpressError.js");
const { listingSchema, reviewSchema, signupSchema, bookingSchema } = require("./schema.js");

const joiValidator = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.body, { abortEarly: false });
  if (error) {
    const msg = error.details.map((d) => d.message).join(", ");
    return next(new ExpressError(400, msg));
  }
  req.body = value;
  next();
};

module.exports.validateListing = joiValidator(listingSchema);
module.exports.validateReview = joiValidator(reviewSchema);
module.exports.validateSignup = joiValidator(signupSchema);
module.exports.validateBooking = joiValidator(bookingSchema);

module.exports.isLoggedIn = (req, res, next) => {
  if (!req.isAuthenticated()) {
    // only remember GET pages; redirecting back to a POST/DELETE URL would 404
    if (req.method === "GET") req.session.redirectUrl = req.originalUrl;
    req.flash("error", "You must be logged in to do that.");
    return res.redirect("/login");
  }
  next();
};

// Must run BEFORE passport.authenticate (passport regenerates the session on login)
module.exports.saveRedirectUrl = (req, res, next) => {
  if (req.session.redirectUrl) {
    res.locals.redirectUrl = req.session.redirectUrl;
  }
  next();
};

module.exports.isOwner = async (req, res, next) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) return next(new ExpressError(404, "Listing not found"));
  const listing = await Listing.findById(id);
  if (!listing) {
    req.flash("error", "That listing does not exist.");
    return res.redirect("/listings");
  }
  if (!listing.owner.equals(req.user._id)) {
    req.flash("error", "You are not the owner of this listing.");
    return res.redirect(`/listings/${id}`);
  }
  next();
};

module.exports.isReviewAuthor = async (req, res, next) => {
  const { id, reviewId } = req.params;
  if (!mongoose.isValidObjectId(reviewId)) return next(new ExpressError(404, "Review not found"));
  const review = await Review.findById(reviewId);
  if (!review) {
    req.flash("error", "That review does not exist.");
    return res.redirect(`/listings/${id}`);
  }
  if (!review.author.equals(req.user._id)) {
    req.flash("error", "You are not the author of this review.");
    return res.redirect(`/listings/${id}`);
  }
  next();
};

// ---------- Role-based access ----------
const loginPath = { host: "/host/login", guest: "/login" };

const requireRole = (role) => (req, res, next) => {
  if (!req.isAuthenticated()) {
    if (req.method === "GET") req.session.redirectUrl = req.originalUrl;
    req.flash("error", role === "host" ? "Please log in with your host account to continue." : "Please log in to continue.");
    return res.redirect(loginPath[role]);
  }
  if (req.user.role !== role) {
    req.flash(
      "error",
      role === "host"
        ? "Only host accounts can do that. Create a host account to list your place."
        : "Only guest accounts can book stays. Hosts can't make bookings."
    );
    return res.redirect("/listings");
  }
  next();
};

module.exports.isHost = requireRole("host");
module.exports.isGuest = requireRole("guest");

// Used after passport.authenticate on a role-specific login page
module.exports.ensureRole = (role) => (req, res, next) => {
  if (req.user.role === role) return next();
  const actual = req.user.role;
  req.logout((err) => {
    if (err) return next(err);
    req.flash(
      "error",
      actual === "host"
        ? "This is a host account. Please use the Host login."
        : "This is a guest account. Please use the guest Log in."
    );
    res.redirect(loginPath[role]);
  });
};
