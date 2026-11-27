const mongoose = require("mongoose");
const Schema = mongoose.Schema;
const Review = require("./review.js");
const Booking = require("./booking.js");
const categories = require("../utils/categories.js").map((c) => c.name);

const listingSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 3000 },
    image: {
      url: { type: String, required: true },
      filename: String,
    },
    price: { type: Number, required: true, min: 0 },
    location: { type: String, required: true, trim: true },
    country: { type: String, required: true, trim: true },
    category: { type: String, enum: categories },
    reviews: [{ type: Schema.Types.ObjectId, ref: "Review" }],
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true },
    geometry: {
      type: { type: String, enum: ["Point"], required: true },
      coordinates: { type: [Number], required: true },
    },
  },
  { timestamps: true }
);

listingSchema.index({ category: 1 });
listingSchema.index({ title: "text", location: "text", country: "text" });

// Deleting a listing also deletes its reviews and leftover bookings
listingSchema.post("findOneAndDelete", async (listing) => {
  if (listing) {
    await Review.deleteMany({ _id: { $in: listing.reviews } });
    await Booking.deleteMany({ listing: listing._id });
  }
});

module.exports = mongoose.model("Listing", listingSchema);
