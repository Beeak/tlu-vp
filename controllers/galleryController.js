const mysql = require("mysql2/promise");
const fs = require("fs").promises;
const path = require("path");
const sharp = require("sharp");

const originalPath = process.env.UPLOAD_ORIGINAL_PATH;
const resizedPath = process.env.UPLOAD_RESIZED_PATH;
const thumbnailPath = process.env.UPLOAD_THUMBNAIL_PATH;
const watermarkPath = process.env.WATERMARK_PATH || "./public/img/TLU-logo.jpg";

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

const galleryHome = (req, res) => {
  res.redirect("/gallery/1");
};

//@desc page for seeing all images
//@route GET /galleryphotos
//@access private
const galleryPhotos = async (req, res) => {
  let page = parseInt(req.params.page);
  let skip = 0;
  const limit = 5;
  //kontrollime et lk number poleks liiga vaike voi et ta uldse on number
  if (page < 1 || isNaN(page)) {
    page = 1;
  }
  try {
    //uurime palju galeriisse sobivaid fotosid uldse on
    const privacy = 2;
    let sqlReq =
      "SELECT count(id) AS photos FROM galleryphotos WHERE privacy >= ? AND deleted IS NULL";
    const [countResult] = await (await conn).execute(sqlReq, [privacy]);
    const photoCount = countResult[0].photos;

    //kui lehekulje nr on liiga suur
    if ((page - 1) * limit >= photoCount) {
      //valin koige viimase voimaliku lehekulje
      page = Math.max(1, Math.ceil(photoCount / limit));
    }
    skip = (page - 1) * limit;

    //teeme navigatsioonilingid
    let galleryLinks =
      page === 1
        ? "Eelmine leht"
        : `<a href="/gallery/${page - 1}">Eelmine leht</a>`;
    galleryLinks += " &nbsp;&nbsp;&nbsp; | &nbsp;&nbsp;&nbsp;";
    galleryLinks +=
      page * limit >= photoCount
        ? "Järgmine leht"
        : `<a href="/gallery/${page + 1}">Järgmine leht</a>`;

    sqlReq = `
      SELECT id, filename, alt AS alttext FROM galleryphotos
      WHERE privacy >= 2 AND deleted IS NULL ORDER BY id DESC LIMIT ?, ?`;
    const [photos] = await (await conn).execute(sqlReq, [skip, limit]);
    photos.forEach((photo) => {
      photo.alttext = photo.alttext || "Galerii foto";
    });
    res.render("galleryphotos", { photos, links: galleryLinks });
  } catch (err) {
    console.error("Viga galerii fotode lugemisel:", err);
    res.status(500).send("Galerii fotode laadimine ebaõnnestus.");
  }
};

//@desc page for seeing all personal images
//@route GET /galleryphotos/private
//@access private
const galleryPhotosPrivate = async (req, res) => {
  let page = parseInt(req.params.page);
  let skip = 0;
  const limit = 5;
  //kontrollime et lk number poleks liiga vaike voi et ta uldse on number
  if (page < 1 || isNaN(page)) {
    page = 1;
  }
  try {
    const userId = req.session.userId;
    let sqlReq =
      "SELECT count(id) AS photos FROM galleryphotos WHERE user_id = ? AND deleted IS NULL";
    const [countResult] = await (await conn).execute(sqlReq, [userId]);
    const photoCount = countResult[0].photos;

    //kui lehekulje nr on liiga suur
    if ((page - 1) * limit >= photoCount) {
      //valin koige viimase voimaliku lehekulje
      page = Math.max(1, Math.ceil(photoCount / limit));
    }
    skip = (page - 1) * limit;

    //teeme navigatsioonilingid
    let galleryLinks =
      page === 1
        ? "Eelmine leht"
        : `<a href="/gallery/photos/private/${page - 1}">Eelmine leht</a>`;
    galleryLinks += " &nbsp;&nbsp;&nbsp; | &nbsp;&nbsp;&nbsp;";
    galleryLinks +=
      page * limit >= photoCount
        ? "Järgmine leht"
        : `<a href="/gallery/photos/private/${page + 1}">Järgmine leht</a>`;

    sqlReq = `
      SELECT id, filename, alt AS alttext FROM galleryphotos
      WHERE deleted IS NULL AND user_id = ? ORDER BY id DESC LIMIT ?, ?`;
    const [photos] = await (await conn).execute(sqlReq, [userId, skip, limit]);
    photos.forEach((photo) => {
      photo.alttext = photo.alttext || "Galerii foto";
    });
    res.render("galleryphotosprivate", { photos, links: galleryLinks });
  } catch (err) {
    console.error("Viga galerii fotode lugemisel:", err);
    res.status(500).send("Galerii fotode laadimine ebaõnnestus.");
  }
};

//@desc page for editing a private photo
//@route GET /gallery/photos/private/edit/:id
//@access private
const galleryPhotoPrivateEdit = async (req, res) => {
  try {
    const photoId = parseInt(req.params.id, 10);
    if (!Number.isInteger(photoId) || photoId < 1) {
      return res.status(404).send("Fotot ei leitud.");
    }

    const userId = req.session.userId;
    let sqlReq =
      "SELECT id, filename, alt AS alttext, privacy FROM galleryphotos WHERE id = ? AND user_id = ? AND deleted IS NULL";
    const [photos] = await (await conn).execute(sqlReq, [photoId, userId]);
    if (!photos[0]) {
      return res.status(404).send("Fotot ei leitud.");
    }

    res.render("galleryphotosprivateedit", { photo: photos[0] });
  } catch (err) {
    console.error("Viga galerii fotode lugemisel:", err);
    res.status(500).send("Galerii fotode laadimine ebaõnnestus.");
  }
};

//@desc page for editing a private photo
//@route POST /gallery/photos/private/edit/:id
//@access private
const galleryPhotoPrivateEditPost = async (req, res) => {
  try {
    const photoId = Number(req.params.id);
    const userId = req.session.userId;
    if (!Number.isInteger(photoId) || photoId < 1) {
      return res.status(404).send("Fotot ei leitud.");
    }

    let sqlReq =
      "SELECT id FROM galleryphotos WHERE id = ? AND user_id = ? AND deleted IS NULL";
    const [photos] = await (await conn).execute(sqlReq, [photoId, userId]);
    if (!photos[0]) {
      return res.status(404).send("Fotot ei leitud.");
    }

    if (req.body.photoDelete !== undefined) {
      sqlReq =
        "UPDATE galleryphotos SET deleted = 1 WHERE id = ? AND user_id = ? AND deleted IS NULL";
      await (await conn).execute(sqlReq, [photoId, userId]);
    } else {
      const privacy = Number(req.body.privacyInput);
      const alttext = req.body.altInput;
      if (
        ![1, 2, 3].includes(privacy) ||
        typeof alttext !== "string" ||
        alttext.length > 256
      ) {
        return res.status(400).send("Foto andmed ei sobi.");
      }

      sqlReq =
        "UPDATE galleryphotos SET privacy = ?, alt = ? WHERE id = ? AND user_id = ? AND deleted IS NULL";
      await (
        await conn
      ).execute(sqlReq, [privacy, alttext.trim(), photoId, userId]);
    }
    res.redirect("/gallery/photos/private");
  } catch (err) {
    console.error("Viga foto uuendamisel:", err);
    res.status(500).send("Foto uuendamine ebaõnnestus.");
  }
};

//@desc home page for gallery photo iuploading
//@route GET /gallery
//@access private
const galleryPhotoUpload = (req, res) => {
  res.render("gallery");
};

//@desc home page for gallery photo iuploading
//@route POST /gallery
//@access private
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
    const userId = req.session.userId;
    const [result] = await (
      await conn
    ).execute(sqlReq, [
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
  galleryHome,
  galleryPhotos,
  galleryPhotosPrivate,
  galleryPhotoPrivateEdit,
  galleryPhotoPrivateEditPost,
  galleryPhotoUpload,
  galleryPhotoUploadPost,
};
