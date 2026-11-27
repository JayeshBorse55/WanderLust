const Booking = require("../models/booking.js");
const Listing = require("../models/listing.js");
const ExpressError = require("../utils/ExpressError.js");

const DAY = 24 * 60 * 60 * 1000;
const GST_RATE = 0.18;

// Two stays overlap if one starts before the other ends and ends after the other starts.
// Check-out day is free for the next guest, so the comparison is strict.
const hasConflict = (listingId, checkIn, checkOut, excludeId) => {
  const filter = { listing: listingId, status: "confirmed", checkIn: { $lt: checkOut }, checkOut: { $gt: checkIn } };
  if (excludeId) filter._id = { $ne: excludeId };
  return Booking.exists(filter);
};

// ---------- Guest ----------
module.exports.createBooking = async (req, res) => {
  const { id } = req.params;
  const listing = await Listing.findById(id);
  if (!listing) {
    req.flash("error", "That listing does not exist.");
    return res.redirect("/listings");
  }

  const { checkIn, checkOut, guests } = req.body.booking;
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  if (checkIn < today) throw new ExpressError(400, "Check-in can't be in the past.");
  if (checkOut <= checkIn) throw new ExpressError(400, "Check-out must be after check-in.");
  const nights = Math.round((checkOut - checkIn) / DAY);
  if (nights > 30) throw new ExpressError(400, "You can book a maximum of 30 nights at a time.");

  if (await hasConflict(listing._id, checkIn, checkOut)) {
    req.flash("error", "Sorry, those dates are already booked. Please pick different dates.");
    return res.redirect(`/listings/${id}`);
  }

  // Price is always calculated on the server from the listing, never trusted from the form
  const subtotal = nights * listing.price;
  const gst = Math.round(subtotal * GST_RATE);
  await Booking.create({
    listing: listing._id,
    guest: req.user._id,
    checkIn,
    checkOut,
    guests,
    nights,
    pricePerNight: listing.price,
    subtotal,
    gst,
    total: subtotal + gst,
  });

  req.flash("success", "Booking request sent! The host will confirm it shortly.");
  res.redirect("/bookings");
};

module.exports.myTrips = async (req, res) => {
  const bookings = await Booking.find({ guest: req.user._id })
    .sort({ createdAt: -1 })
    .populate("listing", "title location country image");
  res.render("bookings/trips.ejs", { bookings });
};

module.exports.cancelBooking = async (req, res) => {
  const booking = await Booking.findOne({ _id: req.params.bookingId, guest: req.user._id });
  if (!booking) throw new ExpressError(404, "Booking not found");
  if (!["pending", "confirmed"].includes(booking.status) || booking.checkIn <= new Date()) {
    req.flash("error", "This booking can no longer be cancelled.");
    return res.redirect("/bookings");
  }
  booking.status = "cancelled";
  await booking.save();
  req.flash("success", "Booking cancelled.");
  res.redirect("/bookings");
};

// ---------- Host ----------
module.exports.hostListings = async (req, res) => {
  const listings = await Listing.find({ owner: req.user._id }).sort({ createdAt: -1 });
  res.render("listings/mine.ejs", { listings });
};

module.exports.hostBookings = async (req, res) => {
  const myListingIds = await Listing.find({ owner: req.user._id }).distinct("_id");
  const bookings = await Booking.find({ listing: { $in: myListingIds } })
    .sort({ createdAt: -1 })
    .populate("listing", "title location")
    .populate("guest", "username");
  res.render("bookings/host.ejs", { bookings });
};

const loadHostBooking = async (req) => {
  const booking = await Booking.findById(req.params.bookingId).populate("listing", "owner");
  if (!booking || !booking.listing || !booking.listing.owner.equals(req.user._id)) {
    throw new ExpressError(404, "Booking not found");
  }
  return booking;
};

module.exports.confirmBooking = async (req, res) => {
  const booking = await loadHostBooking(req);
  if (booking.status !== "pending") {
    req.flash("error", "Only pending requests can be confirmed.");
    return res.redirect("/host/bookings");
  }
  // Another request for the same dates may have been confirmed first
  if (await hasConflict(booking.listing._id, booking.checkIn, booking.checkOut, booking._id)) {
    req.flash("error", "You already confirmed another booking for those dates.");
    return res.redirect("/host/bookings");
  }
  booking.status = "confirmed";
  await booking.save();
  req.flash("success", "Booking confirmed.");
  res.redirect("/host/bookings");
};

module.exports.declineBooking = async (req, res) => {
  const booking = await loadHostBooking(req);
  if (booking.status !== "pending") {
    req.flash("error", "Only pending requests can be declined.");
    return res.redirect("/host/bookings");
  }
  booking.status = "declined";
  await booking.save();
  req.flash("success", "Booking declined.");
  res.redirect("/host/bookings");
};
