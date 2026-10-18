const fs = require("fs").promises;
const dateET = require("../src/dateTimeET");
const regTextRef = "public/txt/visits.txt";

//@desc page for seeing registered visits
//@route GET /regvisit
//@access public
const regvisit = async (req, res) => {
  const visits = (await fs.readFile(regTextRef, "utf8")).split(";");
  const [name, date, time] = visits[visits.length - 2].split(",");

  res.render("regvisit", {
    lastVisit: `Viimati registreeriti külastus ${date}, kell ${time} kui seda tegi ${name}`,
  });
};

//@desc page for adding registered visits
//@route GET /regvisit/add
//@access public
const regvisitAdd = (req, res) => {
  res.render("regvisit_add", { notice: "" });
};

//@desc save a registered visit
//@route POST /regvisit/add
//@access public
const regvisitAddPost = async (req, res) => {
  try {
    const dateNow = dateET.fullDate();
    const timeNow = dateET.fullTime();

    await fs.open(regTextRef, "a");
    await fs.appendFile(
      regTextRef,
      req.body.nameInput + "," + dateNow + "," + timeNow + "," + ";",
    );
    res.render("regvisit_add", { notice: "Külastus salvestati." });
  } catch (err) {
    console.log("Külastuse salvestamine ebaõnnestus:", err);
    res.render("regvisit_add", {
      notice: "Külastuse salvestamine ebaõnnestus.",
    });
  }
};

module.exports = {
  regvisit,
  regvisitAdd,
  regvisitAddPost,
};
