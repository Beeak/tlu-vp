const mysql = require("mysql2/promise");

const conn = mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

// Tagastab tänase kuupäeva
const getTodayDate = () => new Date().toLocaleDateString("en-CA");

// Pärib 3 parimat osalejat nende suurima sammude arvu järgi
const getTopThree = async (db) => {
  const [rows] = await db.execute(
    "SELECT osaleja_nr, MAX(sammud) AS max_sammud FROM steps GROUP BY osaleja_nr ORDER BY max_sammud DESC LIMIT 3"
  );
  return rows;
};

//@desc page for seeing all steps data
//@route GET /steps
//@access public
const stepsHome = async (req, res) => {
  try {
    const db = await conn;
    const [steps] = await db.execute("SELECT * FROM steps;");
    const topThree = await getTopThree(db);
    res.render("steps", { steps, topThree });
  } catch (err) {
    console.error("Viga sammude lugemisel:", err);
    res.status(500).send("Sammude laadimine ebaõnnestus.");
  }
};

//@desc page for displaying the add steps form
//@route GET /steps/add
//@access public
const stepsAdd = async (req, res) => {
  try {
    const db = await conn;
    const today = getTodayDate();
    const topThree = await getTopThree(db);

    res.render("steps_add", {
      today,
      contestant: null,
      contestantSteps: null,
      topThree,
    });
  } catch (err) {
    console.error("Viga vormi laadimisel:", err);
    res.status(500).send("Vormi laadimine ebaõnnestus.");
  }
};

//@desc save or update steps and show contestant history
//@route POST /steps/add
//@access public
const stepsAddPost = async (req, res) => {
  
  
  try {
    const db = await conn;
    const contestant = req.body.contestantInput;
    const steps = Number(req.body.stepsInput);
    const dateInput = req.body.dateInput || today;
    const today = getTodayDate();
    
    if (req.body.dateInput > today) {
      res.redirect("/steps/add");
      return res.status(404).send("Lisamise kuupäev ei saa olla tulevikus.");
    } 
    const [existing] = await db.execute(
      "SELECT id, sammud FROM steps WHERE osaleja_nr = ? AND sisestatud = ?",
      [contestant, dateInput]
    );

    if (existing.length > 0) {
      if (steps > existing[0].sammud) {
        await db.execute("UPDATE steps SET sammud = ? WHERE id = ?", [
          steps,
          existing[0].id,
        ]);
      }
    } else {
      await db.execute(
        "INSERT INTO steps (osaleja_nr, sammud, sisestatud) VALUES (?, ?, ?)",
        [contestant, steps, dateInput]
      );
    }

    const [contestantSteps] = await db.execute(
      "SELECT sisestatud, sammud FROM steps WHERE osaleja_nr = ? ORDER BY sisestatud DESC",
      [contestant]
    );

    const topThree = await getTopThree(db);

    res.render("steps_add", {
      today,
      contestant,
      contestantSteps,
      topThree,
    });
  } catch (err) {
    console.error("Viga sammude üleslaadimisel:", err);
    res.status(500).send("Sammude üleslaadimine ebaõnnestus.");
  }
};

module.exports = {
  stepsHome,
  stepsAdd,
  stepsAddPost,
};