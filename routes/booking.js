const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync.js");
const { isGuest, isHost, validateBooking } = require("../middleware.js");
const bookingController = require("../controllers/bookings.js");

// Guest
router.post("/listings/:id/bookings", isGuest, validateBooking, wrapAsync(bookingController.createBooking));
router.get("/bookings", isGuest, wrapAsync(bookingController.myTrips));
router.post("/bookings/:bookingId/cancel", isGuest, wrapAsync(bookingController.cancelBooking));

// Host
router.get("/host/listings", isHost, wrapAsync(bookingController.hostListings));
router.get("/host/bookings", isHost, wrapAsync(bookingController.hostBookings));
router.post("/host/bookings/:bookingId/confirm", isHost, wrapAsync(bookingController.confirmBooking));
router.post("/host/bookings/:bookingId/decline", isHost, wrapAsync(bookingController.declineBooking));

module.exports = router;
