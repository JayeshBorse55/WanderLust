const cloudinary = require("cloudinary").v2;
const { CloudinaryStorage } = require("multer-storage-cloudinary");

cloudinary.config({
  cloud_name: process.env.CLOUD_NAME,
  api_key: process.env.CLOUD_API_KEY,
  api_secret: process.env.CLOUD_API_SECRET,
});

const storage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: "wanderlust_DEV",
    allowed_formats: ["png", "jpg", "jpeg", "webp"], // correct key name (the old "allowedFormats" was silently ignored)
    transformation: [{ width: 1600, height: 1600, crop: "limit", quality: "auto" }],
  },
});

module.exports = { cloudinary, storage };
