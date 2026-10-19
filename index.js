const express = require("express");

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

//moodul .env faili lugemiseks, keskkonnamuutujate parisimiseks
require("dotenv").config();

const PORT = 5021;
// kaivitan express.js functioni ning annan nimeks "app"
const app = express();

//maarame veebilehtedele mallide renderdamise mootori
app.set("view engine", "ejs");

//maaran uhe paris kataloogi virtuaalses serveris kattesaadavaks
app.use(express.static("public"));

app.use(express.urlencoded({ extended: true })); //kui vormidest ainult tekst, siis false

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

app.get("/info", (req, res) => {
  res.render("info");
});

app.use("/regvisit", regvisitRouter);
app.use("/eestifilm", eestifilmRouter);
app.use("/gallery", galleryUploadRouter);

app.listen(PORT);
