var express = require('express');
var router = express.Router();

// We will not make services for this demo - keeping it relatively simple
const db = require('../models');

// Remember to make the funciton async, since we need to await sequelize
router.get('/', async function (req, res, next) {
  // Fetch all planet data from the database
  const planets = await db.Planet.findAll();

  // Log for debugging (convert to JSON to just get the data)
  console.log(planets.map(planet => planet.toJSON()));

  // Send the planet data to be rendered by the view
  res.render('index', { planets: planets });
});

// Render the add planet view
router.get('/add', async function (req, res, next) {
  res.render('add');
});

// Handle the form submission
router.post('/', async (req, res) => {
  const { name, climate } = req.body;
  await db.Planet.create({ name, climate });
  res.redirect(res.locals.baseUrl + '/');
});

module.exports = router;
