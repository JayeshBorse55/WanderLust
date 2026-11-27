const express = require("express");
const router = express.Router();
const multer = require("multer");
const wrapAsync = require("../utils/wrapAsync.js");
const ExpressError = require("../utils/ExpressError.js");
const { isHost, isOwner, validateListing } = require("../middleware.js");
const listingController = require("../controllers/listings.js");
const { storage } = require("../cloudConfig.js");

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (req, file, cb) =>
    /^image\/(png|jpe?g|webp)$/.test(file.mimetype)
      ? cb(null, true)
      : cb(new ExpressError(400, "Only PNG, JPG or WEBP images are allowed.")),
});

router
  .route("/")
  .get(wrapAsync(listingController.index))
  .post(isHost, upload.single("listing[image]"), validateListing, wrapAsync(listingController.createListing));

router.get("/new", isHost, listingController.renderNewForm);

router
  .route("/:id")
  .get(wrapAsync(listingController.showListing))
  .put(isHost, wrapAsync(isOwner), upload.single("listing[image]"), validateListing, wrapAsync(listingController.updateListing))
  .delete(isHost, wrapAsync(isOwner), wrapAsync(listingController.destroyListing));

router.get("/:id/edit", isHost, wrapAsync(isOwner), wrapAsync(listingController.renderEditForm));

module.exports = router;
