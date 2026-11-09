const express = require("express");
require("dotenv").config();

//moodul URL-i lahtiharutamiseks, et saaks POST osad ka katte
// const bodyparser = require("body-parser");

//moodul andmebaasiga suhtlemiseks, promises osaga async programmeerimise jaoks
const dateET = require("./src/dateTimeET");
const folkWisdom = require("./src/folkWisdom");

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
app.get("/home", (req, res) => {
  res.render("home");
});

//sisselogitud kasutajate avaleht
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
app.use("/signup", authRouter);
app.use("/signin", authRouter);
app.use("/logout", authRouter);

app.listen(PORT);
