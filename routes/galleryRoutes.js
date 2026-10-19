const express = require("express");
const router = express.Router();
const multer = require("multer");

const upload = multer({ dest: "./public/gallery/original" });

const {
  galleryPhotoUpload,
  galleryPhotoUploadPost,
} = require("../controllers/galleryController");

router.route("/").get(galleryPhotoUpload);

//post osa suunatakse labi vahevara - upload
router.route("/").post(upload.single("photoInput"), galleryPhotoUploadPost);

module.exports = router;
