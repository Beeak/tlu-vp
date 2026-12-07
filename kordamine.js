const express = require("express");
const session = require("express-session");
const MySQLStore = require("express-mysql-session")(session);

require("dotenv").config();

const dateET = require("./src/dateTimeET");

const stepsRouter = require("./routes/stepRoutes");

const PORT = 5021;
// kaivitan express.js functioni ning annan nimeks "app"
const app = express();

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
app.get("/",  async (req, res) => {

  try {
    res.render("kordamine");
  } catch (err) {
    console.error("Viga", err);
  }
});

app.use("/steps", stepsRouter);

app.listen(PORT);
