const express = require("express");
const fs = require("fs").promises;

//moodul URL-i lahtiharutamiseks, et saaks POST osad ka katte
// const bodyparser = require("body-parser");

//moodul andmebaasiga suhtlemiseks, promises osaga async programmeerimise jaoks
const mysql = require("mysql2/promise");

const dateET = require("./src/dateTimeET");
const folkWisdom = require("./src/folkWisdom");

//moodul .env faili lugemiseks, keskkonnamuutujate parisimiseks
require("dotenv").config();

const regTextRef = "public/txt/visits.txt";

const PORT = 5021;
// kaivitan express.js functioni ning annan nimeks "app"
const app = express();

//maarame veebilehtedele mallide renderdamise mootori
app.set("view engine", "ejs");

//maaran uhe paris kataloogi virtuaalses serveris kattesaadavaks
app.use(express.static("public"));

app.use(express.urlencoded({ extended: false }));

//loon andmebaasiuhenduse
const conn = mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

//marsuudid
app.get("/", (req, res) => {
  //   res.send("Express.js laks kaima ja serveerib meile veebi.");

  const dayNow = dateET.fullDay();
  const dateNow = dateET.fullDate();
  const timeNow = dateET.fullTime();

  res.render("index", { dayNow, dateNow, timeNow });
});

app.get("/vanasona", async (req, res) => {
  try {
    wisdom = await folkWisdom.wisdom();

    res.render("vanasona", { wisdom });
  } catch (err) {
    res.render("vanasona", { wisdom: "Ei leidnud uhtegi vanasona" });
  }
});

app.get("/regvisit", (req, res) => {
  res.render("regvisit");
});

app.get("/lastvisit", async (req, res) => {
  const visits = (await fs.readFile(regTextRef, "utf8")).split(";");
  const [name, date, time] = visits[visits.length - 2].split(",");

  res.render("lastvisit", {
    lastVisit: `Viimati registreeriti külastus ${date}, kell ${time} kui seda tegi ${name}`,
  });
});

app.get("/info", (req, res) => {
  res.render("info");
});

app.post("/regvisit", async (req, res) => {
  try {
    const dateNow = dateET.fullDate();
    const timeNow = dateET.fullTime();

    await fs.open(regTextRef, "a");
    await fs.appendFile(
      regTextRef,
      req.body.nameInput + "," + dateNow + "," + timeNow + "," + ";",
    );
    res.render("regvisit");
  } catch (err) {
    console.log(err);
    res.render("regvisit");
  }
});

app.get("/eestifilm", (req, res) => {
  res.render("eestifilm");
});

app.get("/eestifilm/filmid/add", (req, res) => {
  res.render("eestifilm_movie_add", {
    notice: "Ootan sisestust!",
    titleInput: null,
    releaseYearInput: null,
    durationInput: null,
    descriptionInput: null,
  });
});

app.post("/eestifilm/filmid/add", async (req, res) => {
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
    await (await conn).execute(sqlReq, [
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
});

app.get("/eestifilm/ametid/add", (req, res) => {
  res.render("eestifilm_profession_add", {
    notice: "Ootan sisestust!",
    titleInput: null,
    descriptionInput: null,
  });
});

app.post("/eestifilm/ametid/add", async (req, res) => {
  const { titleInput, descriptionInput } = req.body;

  if (!titleInput) {
    return res.render("eestifilm_profession_add", {
      notice: "Ameti nimetus on kohustuslik!",
      titleInput,
      descriptionInput,
    });
  }

  try {
    const sqlReq =
      "INSERT INTO profession (title, description) VALUES (?, ?)";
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
});

app.get("/eestifilm/inimesed", async (req, res) => {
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
});

app.get("/eestifilm/inimesed/add", (req, res) => {
  res.render("eestifilminimesed_add", {
    notice: "Ootan sisestust!",
    firstNameInput: null,
    lastNameInput: null,
    bornInput: null,
    deceasedInput: null,
  });
});

app.post("/eestifilm/inimesed/add", async (req, res) => {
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
    (await conn).execute(sqlReq, [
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
});

app.listen(PORT);
