const express = require("express");
const multer = require("multer");
const fs = require("fs");
const path = require("path");

const router = express.Router();

const {
  stepsHome,
  stepsAdd,
  stepsAddPost
} = require("../controllers/stepController");

// router.route("/").get(galleryPhotoUpload);
// router.route("/photos").get(galleryHome);
// router.route("/photos/private").get(galleryPhotosPrivate);
// router.route("/photos/private/:page").get(galleryPhotosPrivate);
// router.route("/photos/private/edit/:id").get(galleryPhotoPrivateEdit);
// router.route("/photos/private/edit/:id").post(galleryPhotoPrivateEditPost);
// router.route("/:page").get(galleryPhotos);

router.route("/").get(stepsHome);
router.route("/add").get(stepsAdd);
router.route("/add").post(stepsAddPost);

module.exports = router;
