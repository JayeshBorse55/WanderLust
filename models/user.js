const mongoose = require("mongoose");
const Schema = mongoose.Schema;
const passportLocalMongoose = require("passport-local-mongoose");

const userSchema = new Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  // "guest" books stays, "host" lists them. Set by which signup page was used, never by form input.
  role: { type: String, enum: ["guest", "host"], default: "guest", required: true },
});

userSchema.plugin(passportLocalMongoose);

module.exports = mongoose.model("User", userSchema);
