// One-time migration for databases created BEFORE roles existed.
//   npm run migrate:roles
// Users who own at least one listing become "host"; everyone else becomes "guest".
if (process.env.NODE_ENV !== "production") require("dotenv").config();

const mongoose = require("mongoose");
const User = require("../models/user.js");
const Listing = require("../models/listing.js");

const dbUrl = process.env.ATLASDB_URL || "mongodb://127.0.0.1:27017/wanderlust";

(async () => {
  await mongoose.connect(dbUrl);
  const ownerIds = await Listing.distinct("owner");
  const hosts = await User.updateMany({ _id: { $in: ownerIds } }, { $set: { role: "host" } });
  const guests = await User.updateMany({ _id: { $nin: ownerIds }, role: { $exists: false } }, { $set: { role: "guest" } });
  console.log(`Hosts updated: ${hosts.modifiedCount}, guests set: ${guests.modifiedCount}`);
})()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
