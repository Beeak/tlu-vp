const express = require("express");
const router = express.Router();

//controllers
const {
  signupPage,
  signupPagePost,
  signinPage,
  signinPagePost,
} = require("../controllers/authController");

//marsruudid kasutajakonto loomiseks
router.route("/signup").get(signupPage);

router.route("/signup").post(signupPagePost);

router.route("/signin").get(signinPage);

router.route("/signin").post(signinPagePost);

module.exports = router;
