const express = require("express");
const router = express.Router({ mergeParams: true });
const wrapAsync = require("../utils/wrapAsync.js");
const { validateReview, isLoggedIn, isGuest, isReviewAuthor } = require("../middleware.js");
const reviewController = require("../controllers/reviews.js");

router.post("/", isGuest, validateReview, wrapAsync(reviewController.createReview));
router.delete("/:reviewId", isLoggedIn, wrapAsync(isReviewAuthor), wrapAsync(reviewController.destroyReview));

module.exports = router;
