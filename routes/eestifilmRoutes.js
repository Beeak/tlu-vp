const express = require("express");
const router = express.Router();

//controllers
const {
  eestifilm,
  inimesed,
  inimesedAdd,
  inimesedAddPost,
  filmidAdd,
  filmidAddPost,
  ametidAdd,
  ametidAddPost,
  filmiinimeneseos,
  filmiinimeneseosAdd,
  filmiinimeneseosAddPost,
} = require("../controllers/eestifilmController");

//marsruut filmide nägemise jaoks
router.route("/").get(eestifilm);

//marsruut inimeste nägemiseks
router.route("/inimesed").get(inimesed);

//marsruudid inimeste lisamise jaoks
router.route("/inimesed/add").get(inimesedAdd);
router.route("/inimesed/add").post(inimesedAddPost);

//marsruudid filmide lisamise jaoks
router.route("/filmid/add").get(filmidAdd);
router.route("/filmid/add").post(filmidAddPost);

//marsruudid ametite lisamise jaoks
router.route("/ametid/add").get(ametidAdd);
router.route("/ametid/add").post(ametidAddPost);

//marsruut person_in_movie seose nägemise jaoks
router.route("/filmiinimeneseos").get(filmiinimeneseos);

//marsruudid person_in_movie seose lisamise jaoks
router.route("/filmiinimeneseos/add").get(filmiinimeneseosAdd);
router.route("/filmiinimeneseos/add").post(filmiinimeneseosAddPost);

module.exports = router;
