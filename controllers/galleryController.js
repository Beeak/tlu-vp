const mysql = require("mysql2/promise");
const fs = require("fs").promises;
const path = require("path");
const sharp = require("sharp");

const originalPath = process.env.UPLOAD_ORIGINAL_PATH;
const resizedPath = process.env.UPLOAD_RESIZED_PATH;
const thumbnailPath = process.env.UPLOAD_THUMBNAIL_PATH;
const watermarkPath =
  process.env.WATERMARK_PATH || "./public/img/TLU-logo.jpg";

const conn = mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

const getLatestPublicPhoto = async () => {
  const sqlReq = `
    SELECT filename, alt AS alttext FROM galleryphotos
    WHERE id=(SELECT MAX(id) FROM galleryphotos
    WHERE privacy=3 AND deleted IS NULL)`;
  const [rows] = await (await conn).execute(sqlReq);
  if (!rows[0]) return null;
  rows[0].alttext = rows[0].alttext || "Uusim avalik foto";
  return rows[0];
};

const galleryPhotos = async (req, res) => {
  try {
    const sqlReq = `
      SELECT filename, alt AS alttext FROM galleryphotos
      WHERE privacy >= 2 AND deleted IS NULL ORDER BY id DESC`;
    const [photos] = await (await conn).execute(sqlReq);
    photos.forEach((photo) => {
      photo.alttext = photo.alttext || "Galerii foto";
    });
    res.render("galleryphotos", { photos });
  } catch (err) {
    console.error("Viga galerii fotode lugemisel:", err);
    res.status(500).send("Galerii fotode laadimine ebaõnnestus.");
  }
};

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
    const savedOriginalPath = path.join(originalPath, fileName);
    await fs.mkdir(resizedPath, { recursive: true });
    await fs.mkdir(thumbnailPath, { recursive: true });
    await fs.rename(req.file.path, savedOriginalPath);
    //pildi suuruse muutmine ( max 800x600 px)
    await sharp(savedOriginalPath)
      .resize(800, 600, { fit: "inside", withoutEnlargement: true })
      .composite([{ input: watermarkPath, gravity: "southeast" }])
      .jpeg({ quality: 90 })
      .toFile(path.join(resizedPath, fileName));
    //teeme pisipildi (100x100 px)
    await sharp(savedOriginalPath)
      .resize(100, 100, { fit: "cover" })
      .jpeg({ quality: 90 })
      .toFile(path.join(thumbnailPath, fileName));
    let sqlReq =
      "INSERT INTO galleryphotos (filename, original_name, alt, privacy, user_id) VALUES (?, ?, ?, ?, ?) ";
    const userId = 1; //see on ajutine kuni paris kasutajakontod teeme
    const [result] = await (await conn).execute(sqlReq, [
      fileName,
      req.file.originalname,
      req.body.altInput?.trim() || "Uusim avalik foto",
      req.body.privacyInput,
      userId,
    ]);
    console.log("Salvestatud id: " + result.insertId);
    res.render("gallery");
  } catch (err) {
    console.error("Viga foto üleslaadimisel:", err);
    res.status(500).send("Foto üleslaadimine ebaõnnestus.");
  }
};

module.exports = {
  getLatestPublicPhoto,
  galleryPhotos,
  galleryPhotoUpload,
  galleryPhotoUploadPost,
};
