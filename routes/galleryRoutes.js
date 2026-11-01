const express = require("express");
const router = express.Router();
const multer = require("multer");
const fs = require("fs");
const path = require("path");

const originalPath =
  process.env.UPLOAD_ORIGINAL_PATH || "./public/gallery/original/";
fs.mkdirSync(path.resolve(originalPath), { recursive: true });
const upload = multer({ dest: originalPath });

const {
  galleryPhotos,
  galleryPhotoUpload,
  galleryPhotoUploadPost,
} = require("../controllers/galleryController");

router.route("/").get(galleryPhotoUpload);
router.route("/photos").get(galleryPhotos);

//post osa suunatakse labi vahevara - upload
router.route("/").post(upload.single("photoInput"), galleryPhotoUploadPost);

module.exports = router;
