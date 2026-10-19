const mysql = require("mysql2/promise");
const fs = require("fs").promises;
const path = require("path");
const sharp = require("sharp");

const conn = mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

//@desc home page for gallery photo iuploading
//@route GET /gallery
//@access public
const galleryPhotoUpload = (req, res) => {
  res.render("gallery");
};

//@desc home page for gallery photo iuploading
//@route POST /gallery
//@access public
const galleryPhotoUploadPost = async (req, res) => {
  console.log(req.body);
  console.log(req.file);

  if (!req.file) {
    return res.status(400).send("Palun vali pildifail.");
  }

  try {
    //genereerimse oma failinime
    const fileName = "vp_" + Date.now() + ".jpg";
    const originalPath = path.join(req.file.destination, fileName);
    await fs.rename(req.file.path, originalPath);
    //pildi suuruse muutmine ( max 800x600 px)
    await sharp(originalPath)
      .resize(800, 600)
      .jpeg({ quality: 90 })
      .toFile(path.join("./public/gallery/normal", fileName));
    //teeme pisipildi (100x100 px)
    await sharp(originalPath)
      .resize(100, 100)
      .jpeg({ quality: 90 })
      .toFile(path.join("./public/gallery/thumbnails", fileName));
    let sqlReq =
      "INSERT INTO galleryphotos (filename, original_name, alt, privacy, user_id) VALUES (?, ?, ?, ?, ?) ";
    const userId = 1; //see on ajutine kuni paris kasutajakontod teeme
    const [result] = await (
      await conn
    ).execute(sqlReq, [
      fileName,
      req.file.originalname,
      req.body.altInput,
      req.body.privacyInput,
      userId,
    ]);
    console.log("Salvestatud id: " + result.insertId);
    res.render("gallery");
  } catch (err) {
    console.log("Viga: " + err);
    res.render("gallery");
  }
};

module.exports = {
  galleryPhotoUpload,
  galleryPhotoUploadPost,
};
