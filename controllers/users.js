const User = require("../models/user.js");

// Each handler is built for a role ("guest" or "host") so the two signup/login pages share one implementation.
module.exports.renderSignupForm = (role) => (req, res) => {
  res.render("users/signup.ejs", { role });
};

module.exports.signup = (role) => async (req, res, next) => {
  const base = role === "host" ? "/host" : "";
  try {
    const { username, email, password } = req.body;
    const registeredUser = await User.register(new User({ email, username, role }), password);
    req.login(registeredUser, (err) => {
      if (err) return next(err);
      req.flash("success", role === "host" ? "Welcome, host! Add your first listing." : "Welcome to Wanderlust!");
      res.redirect(role === "host" ? "/listings/new" : "/listings");
    });
  } catch (e) {
    const message = e.code === 11000 ? "An account with that email already exists." : e.message;
    req.flash("error", message);
    res.redirect(`${base}/signup`);
  }
};

module.exports.renderLoginForm = (role) => (req, res) => {
  res.render("users/login.ejs", { role });
};

module.exports.login = (role) => (req, res) => {
  req.flash("success", "Welcome back to Wanderlust!");
  const fallback = role === "host" ? "/host/listings" : "/listings";
  res.redirect(res.locals.redirectUrl || fallback);
};

module.exports.logout = (req, res, next) => {
  req.logout((err) => {
    if (err) return next(err);
    req.flash("success", "You are logged out.");
    res.redirect("/listings");
  });
};
