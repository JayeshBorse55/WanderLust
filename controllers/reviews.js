const Review = require("../models/review.js");
const Listing = require("../models/listing.js");
const Booking = require("../models/booking.js");

module.exports.createReview = async (req, res) => {
  const { id } = req.params;
  const listing = await Listing.findById(id).populate("reviews", "author");
  if (!listing) {
    req.flash("error", "That listing does not exist.");
    return res.redirect("/listings");
  }
  if (listing.owner.equals(req.user._id)) {
    req.flash("error", "You can't review your own listing.");
    return res.redirect(`/listings/${id}`);
  }
  const stayed = await Booking.exists({ listing: id, guest: req.user._id, status: "confirmed" });
  if (!stayed) {
    req.flash("error", "You can review a listing after the host confirms your booking.");
    return res.redirect(`/listings/${id}`);
  }
  if (listing.reviews.some((r) => r.author && r.author.equals(req.user._id))) {
    req.flash("error", "You have already reviewed this listing. Delete your old review to write a new one.");
    return res.redirect(`/listings/${id}`);
  }

  const review = new Review(req.body.review);
  review.author = req.user._id;
  await review.save();
  listing.reviews.push(review._id);
  await listing.save();

  req.flash("success", "Thanks! Your review was added.");
  res.redirect(`/listings/${id}`);
};

module.exports.destroyReview = async (req, res) => {
  const { id, reviewId } = req.params;
  await Listing.findByIdAndUpdate(id, { $pull: { reviews: reviewId } });
  await Review.findByIdAndDelete(reviewId);
  req.flash("success", "Review deleted.");
  res.redirect(`/listings/${id}`);
};
