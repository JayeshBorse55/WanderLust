const Joi = require("joi");
const categories = require("./utils/categories.js").map((c) => c.name);

module.exports.listingSchema = Joi.object({
  listing: Joi.object({
    title: Joi.string().trim().max(120).required(),
    description: Joi.string().trim().max(3000).required(),
    location: Joi.string().trim().required(),
    country: Joi.string().trim().required(),
    price: Joi.number().min(0).required(),
    category: Joi.string().valid(...categories).allow("", null),
  }).required(),
});

module.exports.reviewSchema = Joi.object({
  review: Joi.object({
    rating: Joi.number().integer().min(1).max(5).required(),
    comment: Joi.string().trim().max(1000).required(),
  }).required(),
});

module.exports.signupSchema = Joi.object({
  username: Joi.string().trim().alphanum().min(3).max(30).required(),
  email: Joi.string().trim().email().required(),
  password: Joi.string().min(8).max(100).required(),
});

module.exports.bookingSchema = Joi.object({
  booking: Joi.object({
    checkIn: Joi.date().iso().required(),
    checkOut: Joi.date().iso().required(),
    guests: Joi.number().integer().min(1).max(16).required(),
  }).required(),
});
