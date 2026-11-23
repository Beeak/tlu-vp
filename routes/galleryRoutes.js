const express = require("express");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const checkLogin = require("../src/checkLogin");

const router = express.Router();
router.use(checkLogin.isLogin);

const originalPath =
  process.env.UPLOAD_ORIGINAL_PATH || "./public/gallery/original/";
fs.mkdirSync(path.resolve(originalPath), { recursive: true });
const upload = multer({ dest: originalPath });

const {
  galleryHome,
  galleryPhotos,
  galleryPhotosPrivate,
  galleryPhotoPrivateEdit,
  galleryPhotoPrivateEditPost,
  galleryPhotoUpload,
  galleryPhotoUploadPost,
} = require("../controllers/galleryController");

router.route("/").get(galleryPhotoUpload);
router.route("/photos").get(galleryHome);
router.route("/photos/private").get(galleryPhotosPrivate);
router.route("/photos/private/:page").get(galleryPhotosPrivate);
router.route("/photos/private/edit/:photo").get(galleryPhotoPrivateEdit);
router.route("/photos/private/edit/:photo").post(galleryPhotoPrivateEditPost);
router.route("/:page").get(galleryPhotos);

//post osa suunatakse labi vahevara - upload
router.route("/").post(upload.single("photoInput"), galleryPhotoUploadPost);

module.exports = router;
