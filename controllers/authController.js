const mysql = require("mysql2/promise");
const validator = require("validator");
const argon = require("argon2");

const conn = mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

//@desc page for creating user account
//@route GET /signup
//@access public
const signupPage = (req, res) => {
  res.render("signup", { notice: "Ootan andmeid" });
};

//@desc save a new user account
//@route POST /signup
//@access public
const signupPagePost = async (req, res) => {
  const firstName = validator.escape(req.body.firstNameInput.trim());
  const lastName = validator.escape(req.body.lastNameInput.trim());
  const birthDate = req.body.birthDateInput;
  const gender = req.body.genderInput;
  const email = req.body.emailInput.trim();
  const password = req.body.passwordInput;
  const confirmPassword = req.body.confirmPasswordInput;

  //kontrollime, kas koik on olemas
  if (
    !firstName ||
    !lastName ||
    !birthDate ||
    !gender ||
    !email ||
    !password ||
    !confirmPassword
  ) {
    return res.render("signup", { notice: "Andmeid on puudu!" });
  }

  //kas on e-mail korrektne
  if (!validator.isEmail(email)) {
    return res.render("signup", { notice: "Meiliaadress pole korrektne!" });
  }

  if (!validator.isDate(birthDate) || !validator.isBefore(birthDate)) {
    return res.render("signup", { notice: "Sünnikuupäev pole korrektne!" });
  }

  //kas parool on piisavalt tugev
  const passwordOptions = {
    minLength: 8,
    minLowercase: 1,
    minUppercase: 1,
    minNumbers: 1,
    minSymbols: 0,
  };

  if (!validator.isStrongPassword(password, passwordOptions)) {
    return res.render("signup", { notice: "Salasõna pole piisavalt tugev!" });
  }

  //kas kaks parooli on samasugused
  if (password !== confirmPassword) {
    return res.render("signup", { notice: "Sisestatud salasõnad ei kattu!" });
  }

  try {
    let sqlReq = "SELECT id FROM users WHERE email = ?";
    const [users] = await (await conn).execute(sqlReq, [email]);
    if (users.length > 0) {
      return res.render("signup", {
        notice: "Selline kasutaja on juba olemas!",
      });
    }

    //kui pole olemas siis salvestame
    sqlReq =
      "INSERT INTO users (firstname, lastname, birthdate, gender, email, password) VALUES (?, ?, ?, ?, ?, ?)";

    //krüpteerime parooli

    const pwdHash = await argon.hash(password);
    await (
      await conn
    ).execute(sqlReq, [firstName, lastName, birthDate, gender, email, pwdHash]);

    res.render("signup", { notice: "Kasutajakonto loodi" });
  } catch (err) {
    console.error("Kasutajakonto loomine ebaõnnestus:", err);
    res
      .status(500)
      .render("signup", { notice: "Kasutajakonto loomine ebaõnnestus." });
  }
};

//@desc save a new user account
//@route GET /signin
//@access public

const signinPage = (req, res) => {
  res.render("signin", { notice: "Ootan konto andmeid" });
};

const signinPagePost = async (req, res) => {
  const email = req.body.emailInput?.trim();

  //kontrollime, kas koik on olemas
  if (!email || !req.body.passwordInput) {
    return res.render("signin", { notice: "Andmeid on puudu!" });
  }

  try {
    let sqlReq = "SELECT id, password FROM users WHERE email = ?";
    const [users] = await (await conn).execute(sqlReq, [email]);
    if (users.length === 0) {
      return res.render("signin", {
        notice: "Sisestatud kasutajatunnus voi parool oli vale",
      });
    }

    //kui on olemas kas parool klapib
    const match = await argon.verify(users[0].password, req.body.passwordInput);

    if (match) {
      // console.log("Oled sisse logitud kasutajana:" + users[0].id);
      //kaivitame sessiiooni ja loome sessiooni muutujad
      req.session.userId = users[0].id;
      return res.redirect("/home");
    } else {
      return res.render("signin", {
        notice: "Sisestatud kasutajatunnus voi parool oli vale",
      });
    }
  } catch (err) {
    console.error("Sisselogimine ebaõnnestus:", err);
    res.status(500).render("signin", { notice: "Sisselogimine ebaonnestus." });
  }
};

module.exports = {
  signupPage,
  signupPagePost,
  signinPage,
  signinPagePost,
};
