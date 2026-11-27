const Listing = require("../models/listing.js");
const Booking = require("../models/booking.js");
const ExpressError = require("../utils/ExpressError.js");
const { cloudinary } = require("../cloudConfig.js");
const mbxGeocoding = require("@mapbox/mapbox-sdk/services/geocoding");
const geocodingClient = mbxGeocoding({ accessToken: process.env.MAP_TOKEN });

const PAGE_SIZE = 12;
const DEFAULT_IMAGE = {
  url: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=60",
  filename: "default",
};

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const averageRating = (reviews = []) =>
  reviews.length ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 0;

async function geocode(location, country) {
  const response = await geocodingClient
    .forwardGeocode({ query: `${location}, ${country}`, limit: 1 })
    .send();
  const feature = response.body.features[0];
  if (!feature) throw new ExpressError(400, `Could not find "${location}, ${country}" on the map. Try a more specific location.`);
  return feature.geometry;
}

async function removeImage(image) {
  if (image && image.filename && image.filename !== "default" && image.filename !== "listingimage") {
    try {
      await cloudinary.uploader.destroy(image.filename);
    } catch (e) {
      console.error("Could not delete old image:", e.message);
    }
  }
}

module.exports.index = async (req, res) => {
  const q = (req.query.q || "").trim().slice(0, 80);
  const category = (req.query.category || "").trim();
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);

  const filter = {};
  if (category) filter.category = category;
  if (q) {
    const rx = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ title: rx }, { location: rx }, { country: rx }];
  }

  const [total, found] = await Promise.all([
    Listing.countDocuments(filter),
    Listing.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .populate("reviews", "rating"),
  ]);

  const allListings = found.map((l) => {
    const obj = l.toObject();
    obj.avgRating = averageRating(obj.reviews);
    return obj;
  });

  res.render("listings/index.ejs", {
    allListings,
    q,
    category,
    page,
    totalPages: Math.max(Math.ceil(total / PAGE_SIZE), 1),
    total,
  });
};

module.exports.renderNewForm = (req, res) => {
  res.render("listings/new.ejs");
};

module.exports.showListing = async (req, res) => {
  const listing = await Listing.findById(req.params.id)
    .populate({ path: "reviews", populate: { path: "author", select: "username" } })
    .populate("owner", "username");
  if (!listing) {
    req.flash("error", "The listing you requested does not exist.");
    return res.redirect("/listings");
  }
  const avgRating = averageRating(listing.reviews);

  // Dates guests can't pick, and whether this guest has a confirmed stay (needed to leave a review)
  const upcoming = await Booking.find({ listing: listing._id, status: "confirmed", checkOut: { $gte: new Date() } })
    .sort({ checkIn: 1 })
    .select("checkIn checkOut");
  const canReview =
    !!req.user &&
    req.user.role === "guest" &&
    !!(await Booking.exists({ listing: listing._id, guest: req.user._id, status: "confirmed" }));

  res.render("listings/show.ejs", { listing, avgRating, bookedRanges: upcoming, canReview });
};

module.exports.createListing = async (req, res) => {
  const data = { ...req.body.listing };
  if (!data.category) delete data.category;

  const listing = new Listing(data);
  listing.owner = req.user._id;
  listing.geometry = await geocode(data.location, data.country);
  listing.image = req.file ? { url: req.file.path, filename: req.file.filename } : DEFAULT_IMAGE;

  await listing.save();
  req.flash("success", "New listing created!");
  res.redirect(`/listings/${listing._id}`);
};

module.exports.renderEditForm = async (req, res) => {
  const listing = await Listing.findById(req.params.id);
  if (!listing) {
    req.flash("error", "The listing you requested does not exist.");
    return res.redirect("/listings");
  }
  const previewUrl = listing.image.url.replace("/upload", "/upload/h_300,w_400,c_fill");
  res.render("listings/edit.ejs", { listing, previewUrl });
};

module.exports.updateListing = async (req, res) => {
  const { id } = req.params;
  const listing = await Listing.findById(id);
  const data = { ...req.body.listing };
  if (!data.category) data.category = undefined;

  const placeChanged = data.location !== listing.location || data.country !== listing.country;
  listing.set(data);
  if (placeChanged) listing.geometry = await geocode(data.location, data.country);

  if (req.file) {
    await removeImage(listing.image);
    listing.image = { url: req.file.path, filename: req.file.filename };
  }

  await listing.save();
  req.flash("success", "Listing updated!");
  res.redirect(`/listings/${id}`);
};

module.exports.destroyListing = async (req, res) => {
  const active = await Booking.exists({
    listing: req.params.id,
    status: { $in: ["pending", "confirmed"] },
    checkOut: { $gte: new Date() },
  });
  if (active) {
    req.flash("error", "This listing has upcoming or pending bookings. Decline or complete them before deleting it.");
    return res.redirect(`/listings/${req.params.id}`);
  }
  const deleted = await Listing.findByIdAndDelete(req.params.id);
  if (deleted) await removeImage(deleted.image);
  req.flash("success", "Listing deleted.");
  res.redirect("/listings");
};
