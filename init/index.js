// Seed script.
//   npm run seed          -> adds sample listings only if the database has none
//   npm run seed:reset    -> DELETES all listings, reviews and bookings, then re-adds the samples
if (process.env.NODE_ENV !== "production") require("dotenv").config();

const mongoose = require("mongoose");
const Listing = require("../models/listing.js");
const Review = require("../models/review.js");
const Booking = require("../models/booking.js");
const User = require("../models/user.js");
const { data } = require("./data.js");

const dbUrl = process.env.ATLASDB_URL || "mongodb://127.0.0.1:27017/wanderlust";
const reset = process.argv.includes("--reset");

(async () => {
  await mongoose.connect(dbUrl);
  console.log("Connected to DB");

  const existing = await Listing.countDocuments();
  if (existing > 0 && !reset) {
    console.log(`Database already has ${existing} listings. Use "npm run seed:reset" to wipe and re-seed.`);
    return;
  }
  if (reset) {
    await Listing.deleteMany({});
    await Review.deleteMany({});
    await Booking.deleteMany({});
  }

  // Sample listings need a host owner, and a guest account is handy for trying bookings
  let owner = await User.findOne({ username: "demo" });
  if (!owner) {
    owner = await User.register(new User({ username: "demo", email: "demo@wanderlust.test", role: "host" }), "demo12345");
    console.log("Created HOST account -> username: demo   password: demo12345  (log in at /host/login)");
  }
  if (!(await User.findOne({ username: "guest" }))) {
    await User.register(new User({ username: "guest", email: "guest@wanderlust.test", role: "guest" }), "guest12345");
    console.log("Created GUEST account -> username: guest  password: guest12345  (log in at /login)");
  }

  await Listing.insertMany(data.map((l) => ({ ...l, owner: owner._id })));
  console.log(`Seeded ${data.length} listings.`);
})()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
