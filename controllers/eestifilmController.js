const mysql = require("mysql2/promise");
require("dotenv").config();

const conn = mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

//@desc home page for Estonian Film section
//@route GET /eestifilm
//@access public
const eestifilm = (req, res) => {
  res.render("eestifilm");
};

//@desc page for a list of people asscociated with Estonian Films
//@route GET /inimesed
//@access public
const inimesed = async (req, res) => {
  try {
    const sqlReq = "SELECT * FROM person ORDER by last_name";
    const [sqlRes] = await (await conn).execute(sqlReq);
    console.log(sqlRes);
    res.render("eestifilminimesed", { personList: sqlRes });
  } catch (err) {
    console.log("Viga andmebaasist lugemisel: " + err);
    res.render("eestifilminimesed", { personList: [] });
  } finally {
    if (conn) {
      (await conn).end;
    }
  }
};

//@desc page for adding people involved in the Estonian Film industry
//@route GET /inimesed/add
//@access public
const inimesedAdd = (req, res) => {
  res.render("eestifilminimesed_add", {
    notice: "Ootan sisestust!",
    firstNameInput: null,
    lastNameInput: null,
    bornInput: null,
    deceasedInput: null,
  });
};

//@desc page for adding people involved in the Estonian Film industry
//@route POST /inimesed/add
//@access public
const inimesedAddPost = async (req, res) => {
  console.log(req.body);
  const now = new Date();
  const bornDate = new Date(req.body.bornInput);
  const deceasedDate = new Date(req.body.deceasedInput);
  if (
    !req.body.firstNameInput ||
    !req.body.lastNameInput ||
    !req.body.bornInput ||
    isNaN(bornDate.getTime()) ||
    bornDate > now ||
    (req.body.deceasedInput != "" &&
      (isNaN(deceasedDate.getTime()) ||
        deceasedDate > now ||
        deceasedDate < bornDate))
  ) {
    console.log("Andmed pole korrektsed");
    return res.render("eestifilminimesed_add", {
      notice: "Andmed on puudulikud!",
      firstNameInput: req.body.firstNameInput,
      lastNameInput: req.body.lastNameInput,
      bornInput: req.body.bornInput,
      deceasedInput: req.body.deceasedInput,
    });
  }
  try {
    await conn;
    let sqlReq =
      "INSERT INTO person (first_name, last_name, born, deceased) VALUES (?, ?, ?, ?)";
    let deceasedDate = null;
    if (req.body.deceasedInput != "") {
      deceasedDate = req.body.deceasedInput;
    }
    await (
      await conn
    ).execute(sqlReq, [
      req.body.firstNameInput,
      req.body.lastNameInput,
      req.body.bornInput,
      deceasedDate,
    ]);
    res.render("eestifilminimesed_add", {
      notice: "Tekkis viga, andmed salvestati!",
      firstNameInput: null,
      lastNameInput: null,
      bornInput: null,
      deceasedInput: null,
    });
  } catch (err) {
    console.log("Viga andmebaasiga suhtlemisel: " + err);
    res.render("eestifilminimesed_add", {
      notice: "Tekkis viga, andmeid ei salvestatud!",
      firstNameInput: req.body.firstNameInput,
      lastNameInput: req.body.lastNameInput,
      bornInput: req.body.bornInput,
      deceasedInput: req.body.deceasedInput,
    });
  } finally {
    if (conn) {
      (await conn).end;
    }
  }
};

//@desc page for adding Estonian Films
//@route GET /filmid/add
//@access public
const filmidAdd = (req, res) => {
  res.render("eestifilm_movie_add", {
    notice: "Ootan sisestust!",
    titleInput: null,
    releaseYearInput: null,
    durationInput: null,
    descriptionInput: null,
  });
};

//@desc page for adding Estonian Films
//@route POST /filmid/add
//@access public
const filmidAddPost = async (req, res) => {
  const { titleInput, releaseYearInput, durationInput, descriptionInput } =
    req.body;
  const releaseYear = Number(releaseYearInput);
  const duration = Number(durationInput);

  if (
    !titleInput ||
    !releaseYearInput ||
    !durationInput ||
    !Number.isInteger(releaseYear) ||
    releaseYear < 1888 ||
    !Number.isInteger(duration) ||
    duration <= 0
  ) {
    return res.render("eestifilm_movie_add", {
      notice: "Andmed on puudulikud või vigased!",
      titleInput,
      releaseYearInput,
      durationInput,
      descriptionInput,
    });
  }

  try {
    const sqlReq =
      "INSERT INTO movie (title, release_year, duration_minutes, description) VALUES (?, ?, ?, ?)";
    await (
      await conn
    ).execute(sqlReq, [
      titleInput,
      releaseYear,
      duration,
      descriptionInput || null,
    ]);
    res.render("eestifilm_movie_add", {
      notice: "Film salvestati!",
      titleInput: null,
      releaseYearInput: null,
      durationInput: null,
      descriptionInput: null,
    });
  } catch (err) {
    console.log("Viga andmebaasiga suhtlemisel: " + err);
    res.render("eestifilm_movie_add", {
      notice: "Tekkis viga, filmi ei salvestatud!",
      titleInput,
      releaseYearInput,
      durationInput,
      descriptionInput,
    });
  }
};

//@desc page for adding professions associated with Estonian Films
//@route GET /ametid/add
//@access public
const ametidAdd = (req, res) => {
  res.render("eestifilm_profession_add", {
    notice: "Ootan sisestust!",
    titleInput: null,
    descriptionInput: null,
  });
};

//@desc page for adding professions associated with Estonian Films
//@route POST /ametid/add
//@access public
const ametidAddPost = async (req, res) => {
  const { titleInput, descriptionInput } = req.body;

  if (!titleInput) {
    return res.render("eestifilm_profession_add", {
      notice: "Ameti nimetus on kohustuslik!",
      titleInput,
      descriptionInput,
    });
  }

  try {
    const sqlReq = "INSERT INTO profession (title, description) VALUES (?, ?)";
    await (await conn).execute(sqlReq, [titleInput, descriptionInput || null]);
    res.render("eestifilm_profession_add", {
      notice: "Amet salvestati!",
      titleInput: null,
      descriptionInput: null,
    });
  } catch (err) {
    console.log("Viga andmebaasiga suhtlemisel: " + err);
    res.render("eestifilm_profession_add", {
      notice: "Tekkis viga, ametit ei salvestatud!",
      titleInput,
      descriptionInput,
    });
  }
};

const getRelationFormData = async () => {
  const [personList] = await (
    await conn
  ).execute(
    "SELECT id, first_name, last_name FROM person ORDER BY last_name, first_name",
  );
  const [movieList] = await (
    await conn
  ).execute("SELECT id, title FROM movie ORDER BY title");
  const [professionList] = await (
    await conn
  ).execute("SELECT id, title FROM profession ORDER BY title");

  return { personList, movieList, professionList };
};

const filmiinimeneseos = async (req, res) => {
  try {
    const sqlReq = `
      SELECT DISTINCT pim.character_name,
             p.first_name,
             p.last_name,
             m.title AS movie_title,
             pr.title AS profession_title
      FROM person_in_movie AS pim
      JOIN person AS p ON p.id = pim.person_id
      JOIN movie AS m ON m.id = pim.movie_id
      JOIN profession AS pr ON pr.id = pim.profession_id
      ORDER BY p.last_name, p.first_name, m.title`;
    const [characterList] = await (await conn).execute(sqlReq);
    res.render("filmiinimeneseos", { characterList });
  } catch (err) {
    console.log("Viga andmebaasist lugemisel: " + err);
    res.render("filmiinimeneseos", { characterList: [] });
  }
};

const filmiinimeneseosAdd = async (req, res) => {
  try {
    const formData = await getRelationFormData();
    res.render("filmiinimeneseos_add", { ...formData, notice: "" });
  } catch (err) {
    console.log("Viga seose vormi andmete lugemisel: " + err);
    res.render("filmiinimeneseos_add", {
      personList: [],
      movieList: [],
      professionList: [],
      notice: "Vajalike andmete lugemine ebaõnnestus.",
    });
  }
};

const filmiinimeneseosAddPost = async (req, res) => {
  const {
    characterNameInput,
    personNameInput,
    movieNameInput,
    professionNameInput,
  } = req.body;
  const personId = Number(personNameInput);
  const movieId = Number(movieNameInput);
  const professionId = Number(professionNameInput);
  const characterName = characterNameInput?.trim() || null;

  try {
    if (
      !Number.isInteger(personId) ||
      !Number.isInteger(movieId) ||
      !Number.isInteger(professionId)
    ) {
      throw new Error("Vigased seose andmed");
    }

    const [existingRelation] = await (
      await conn
    ).execute(
      `SELECT id
       FROM person_in_movie
       WHERE character_name <=> ?
         AND person_id = ?
         AND movie_id = ?
         AND profession_id = ?
       LIMIT 1`,
      [characterName, personId, movieId, professionId],
    );

    if (existingRelation.length > 0) {
      const formData = await getRelationFormData();
      return res.render("filmiinimeneseos_add", {
        ...formData,
        notice: "Täpselt sama seos on juba olemas.",
      });
    }

    await (
      await conn
    ).execute(
      `INSERT INTO person_in_movie
       (character_name, person_id, movie_id, profession_id)
       VALUES (?, ?, ?, ?)`,
      [characterName, personId, movieId, professionId],
    );

    res.redirect("/eestifilm/filmiinimeneseos");
  } catch (err) {
    console.log("Viga seose salvestamisel: " + err);
    try {
      const formData = await getRelationFormData();
      res.render("filmiinimeneseos_add", {
        ...formData,
        notice: "Seose salvestamine ebaõnnestus.",
      });
    } catch (formErr) {
      console.log("Viga seose vormi andmete lugemisel: " + formErr);
      res.status(500).send("Seose salvestamine ebaõnnestus.");
    }
  }
};

module.exports = {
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
};
