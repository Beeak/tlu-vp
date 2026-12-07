const express = require("express");
const session = require("express-session");
const MySQLStore = require("express-mysql-session")(session);

require("dotenv").config();

//moodul URL-i lahtiharutamiseks, et saaks POST osad ka katte
// const bodyparser = require("body-parser");

const checkLogin = require("./src/checkLogin");

//moodul andmebaasiga suhtlemiseks, promises osaga async programmeerimise jaoks
const dateET = require("./src/dateTimeET");
const folkWisdom = require("./src/folkWisdom");
const pool = require("./src/dbPool");

//eesti filmid marsruudid
const eestifilmRouter = require("./routes/eestifilmRoutes");

//regvisit marsruudid
const regvisitRouter = require("./routes/regvisitRoutes");

//galerii uploadimis marsruudid
const galleryUploadRouter = require("./routes/galleryRoutes");
const { getLatestPublicPhoto } = require("./controllers/galleryController");

const authRouter = require("./routes/authRoutes");

const PORT = 5021;
// kaivitan express.js functioni ning annan nimeks "app"
const app = express();

// votan kasutusele sessiiooni
// app.use(
//   session({
//     secret: process.env.SES_SECRET,
//     saveUninitialized: false,
//     resave: false,
//   }),
// );

const sessionStore = new MySQLStore({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});
app.use(
  session({
    secret: process.env.SES_SECRET,
    store: sessionStore,
    saveUninitialized: false,
    resave: false,
    cookie: {
      // 1 tund
      maxAge: 1000 * 60 * 60 * 1, // sessiooni kupsiste aegumisaeg
    },
  }),
);

//maarame veebilehtedele mallide renderdamise mootori
app.set("view engine", "ejs");

//maaran uhe paris kataloogi virtuaalses serveris kattesaadavaks
app.use(express.static("public"));

app.use(express.urlencoded({ extended: true })); //kui vormidest ainult tekst, siis false

//marsuudid
app.get("/", async (req, res) => {
  //   res.send("Express.js laks kaima ja serveerib meile veebi.");

  const dayNow = dateET.fullDay();
  const dateNow = dateET.fullDate();
  const timeNow = dateET.fullTime();

  try {
    const latestPhoto = await getLatestPublicPhoto();
    res.render("index", { dayNow, dateNow, timeNow, latestPhoto });
  } catch (err) {
    console.error("Viga uusima avaliku foto lugemisel:", err);
  }
});

//sisselogitud kasutajate avaleht
app.get("/home", checkLogin.isLogin, (req, res) => {
  const dayNow = dateET.fullDay();
  const dateNow = dateET.fullDate();
  const timeNow = dateET.fullTime();

  res.render("home", { dayNow, dateNow, timeNow });
});

//valjalogimine
app.get("/logout", (req, res) => {
  res.redirect("/");
});

app.get("/vanasona", async (req, res) => {
  try {
    wisdom = await folkWisdom.wisdom();

    res.render("vanasona", { wisdom });
  } catch (err) {
    res.render("vanasona", { wisdom: "Ei leidnud uhtegi vanasona" });
  }
});

app.get("/info", (req, res) => {
  res.render("info");
});

app.use("/regvisit", regvisitRouter);
app.use("/eestifilm", eestifilmRouter);
app.use("/gallery", galleryUploadRouter);
app.use(authRouter);

//Serveri sulgedes sulgeme ka andmebaasi pool'i
const closeDBPool = () => {
  console.log("Sulgen serveri");
  server.close(async () => {
    await pool.end();
    console.log("Andmebaasi ühendused on suletud");
    process.exit(0);
  });
};

process.on("SIGTERM", closeDBPool);
process.on("SIGINT", closeDBPool);

const server = app.listen(PORT, () => {
  console.log("Server käivitus pordil ", PORT);
});
