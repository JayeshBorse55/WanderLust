if (process.env.NODE_ENV !== "production") require("dotenv").config();
const mongoose = require("mongoose");

const dbUrl = process.env.ATLASDB_URL || "mongodb://127.0.0.1:27017/wanderlust";

(async () => {
  await mongoose.connect(dbUrl);
  const result = await mongoose.connection.collection("sessions").deleteMany({});
  console.log(`Cleared ${result.deletedCount} session(s).`);
})()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());