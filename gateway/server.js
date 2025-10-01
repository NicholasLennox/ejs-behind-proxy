const express = require('express');
const proxy = require('express-http-proxy');
const app = express()
require('dotenv').config()

const PORT = process.env.PORT || 4000;
const PLANET_SERVICE_URL = process.env.PLANET_SERVICE_URL;

// Proxy /planets to planet-service
app.use('/planets', proxy(PLANET_SERVICE_URL));

app.listen(PORT, () => {
  console.log(`Gateway listening on ${PORT}`);
});