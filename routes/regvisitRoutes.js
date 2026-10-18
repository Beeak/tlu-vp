const express = require("express");
const router = express.Router();

//controllers
const {
  regvisit,
  regvisitAdd,
  regvisitAddPost,
} = require("../controllers/regvisitController");

//külastuste osa avaleht
router.route("/").get(regvisit);

//külastuse registreerimine
router.route("/add").get(regvisitAdd);
router.route("/add").post(regvisitAddPost);

module.exports = router;
