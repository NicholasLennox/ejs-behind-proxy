# Moving microservices into EJS templates

This project takes an [existing microservice setup](https://github.com/NicholasLennox/microservices-data-boundaries) using purely APIs and JSON and moves it into the EJS templates.

This is to demonstrate what is required for the CA and will illustrate a teething issue when creating an application in this way.

The finished project shows these microservices ported into the EJS format with the fix for our teething issue.

## Setup the base project

For this section, only the planet-service will be detailed, you can repeat the steps for the ship service as they are the same.

Inside the planet-service folder, run the following commands one by one to install the EJS template and the required dependencies.

```bash
npx express-generator --view=ejs
npm i 
npm audit fix --force
npm i mysql2 sequelize dotenv
npm start
```

Add `.env` and add the following variable:

```
PORT=3001
```

Then, in `bin/www` load dotenv to change our port to our environment variable:

```js
// Add dotenv config
require('dotenv').config();
```

Now run the application with `npm start` and navigate to `http://localhost:3001` you should see the *Welcome to Express* page.

## Adding our persistence layer (sequelize)

Here we can just copy paste our models from the initial project.

Add `models` folder.

Add `models/index.js`: 

```js
const { Sequelize, DataTypes } = require('sequelize');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const sequelize = new Sequelize({
    username: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    dialect: process.env.DB_DIALECT,
    define: {
        underscored: process.env.DB_UNDERSCORED === 'true',
        timestamps: process.env.DB_TIMESTAMPS === 'true'
    }
});

// Create wrapper
const db = {};
db.sequelize = sequelize;

// Dynamically load models in
fs.readdirSync(__dirname)
    .filter(file => file.endsWith('.model.js')) // Only load models
    .forEach(file => {
        const model = require(path.join(__dirname, file))(sequelize, DataTypes);
        db[model.name] = model;
    });

Object.keys(db).forEach(modelName => {
    if (db[modelName].associate) {
        db[modelName].associate(db);
    }
});


module.exports = db;
```

Add `models/planet.model.js`:

```js
module.exports = (sequelize, DataTypes) => {
    const Planet = sequelize.define('Planet', {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true
        },
        name: {
            type: DataTypes.STRING(50),
            allowNull: false
        },
        climate: { 
            type: DataTypes.STRING(50), 
            allowNull: false 
        }
    });

    return Planet;
}
```

Update `.env` to include connection string details:

```
DB_USERNAME=root
DB_PASSWORD=admin
DB_HOST=localhost
DB_NAME=space
DB_DIALECT=mysql
DB_UNDERSCORED=true
DB_TIMESTAMPS=false
PORT=3001
```

**Note:** The database needs to be created first.

Add a `utils` folder for seeding.

Add `utils/db-init.js` for seeding:

```js
const db = require('../models');

async function initializeDb() {
    try {
        await db.sequelize.sync({ force: true });
        await insertData();
        console.log("Database initialized successfully.");
    } catch (error) {
        console.error("Database initialization failed:", error);
    }
}

async function insertData() {

    await db.Planet.bulkCreate([
        {
            name: 'Earth',
            climate: 'Temperate'
        },
        {
            name: 'Mars',
            climate: 'Cold & dry'
        },
        {
            name: 'Pluto :(',
            climate: 'Not applicable'
        }
    ])
}

module.exports = { initializeDb }
```

In `app.js` add:

```js
// Initialize db
const { initializeDb } = require('./utils/db-init');
initializeDb();
```

Run your application again to make sure the seeding works correctly. You should see logs in the console and data in the database.

## Routing and views

Instead of showing the data as JSON, we are going to use the EJS template to show it in a view.

First, remove the `routes/users.js` file, and in `app.js` remove the lines:

```js
var usersRouter = require('./routes/users');  
...
app.use('/users', usersRouter);
```

We do not need these, we only need the index route.

In `routes/index.js`:

```js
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

module.exports = router;
```

Then in `views/index.js`:

```html
<!DOCTYPE html>
<html>

<head>
  <title>Planets</title>
  <link rel='stylesheet' href='/stylesheets/style.css' />
</head>

<body>
  <h1>Planets</h1>
  <ul>
    <% planets.forEach(planet=> { %>
      <li>
        <span>Name: <%= planet.name %> </span>
        -
        <span>Climate: <%= planet.climate %></span>
      </li>
      <% }) %>
  </ul>
</body>

</html>
```

Restart the server and head to `http://localhost:3001`

Now we can see our planet data, the next step is to create a view with a form and then a route to *add* new planet data.

First, lets create `views/add.ejs`:

```html
<!DOCTYPE html>
<html>

<head>
  <title>Add Planet</title>
  <link rel="stylesheet" href="/stylesheets/style.css" />
</head>

<body>
  <h1>Add a New Planet</h1>

  <form action="/" method="POST">
    <div>
      <label for="name">Name:</label>
      <input type="text" id="name" name="name" required />
    </div>

    <div>
      <label for="climate">Climate:</label>
      <input type="text" id="climate" name="climate" required />
    </div>

    <div>
      <button type="submit">Add Planet</button>
    </div>
  </form>

  <p><a href="/">Back to list</a></p>
</body>

</html>
```

We then need to add the route to handle the POST request. In `routes/index.js` add:

```js
// Render the add planet view
router.get('/add', async function (req, res, next) {
  res.render('add');
});

// Handle the form submission
router.post('/', async (req, res) => {
  const { name, climate } = req.body;
  await db.Planet.create({ name, climate });
  res.redirect('/');
});
```

Now we should be able to go to `http://localhost:3001/add` and see our form.

To make navigation easier, we can add the following line to `views/index.ejs` under our list:

```js
<a href="/add">Add a new planet</a>
```

Now we have our planet service ported to an EJS template. 

## Putting it behind a gateway

Next to our `planet-service` folder, create a `gateway` folder and then install the following dependencies:

```bash
npm i express express-http-proxy dotenv
```

Then create a `server.js` and `.env` file.

`gateway/.env`:

```
PLANET_SERVICE_URL=http://localhost:3001
PORT=3000
```

`gateway/server.js`: 

```js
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
```

Now, run the gateway with `node server` and navigate to `http://localhost:3000/planets` and you'll see our view.

You'll notice it looks a little different, there is no CSS loaded, see the screenshot below:

![No CSS](./images/css-not-loading.png)

Whats happening here is that our views are importing the style sheet from `<link rel='stylesheet' href='/stylesheets/style.css' />` yet, our proxy is defined to have `/planets` in the URL, meaning, that the HTML page is not actually having that `<link>` proxied. To fix this, we have to add planets to the href, like this:

```html
<link rel='stylesheet' href='planets/stylesheets/style.css' />
```

Now, our proxy works:

![CSS working](./images/css-loading-proxy.png)

This feels like its all good. However, if we go to the standalone service, we see an issue:

![CSS service broken](./images/css-service-broken.png)

Why is this happening? Because we have hardcoded our source to include planets, but on the actual service, there is no planets folder. To understand this problem, we need to be reminded how the proxy works.

Remember, the proxy (our gateway) strips the `/planets` slug away when it forwards requests, so thats why our view still renders (`http://localhost:3000/planets` forwards to `http://localhost:3001`).

BUT, when the browser renders the HTML, and it gets to the line `<link rel='stylesheet' href='/stylesheets/style.css' />` it makes an async request to `<origin-url>/stylesheets/style.css` and in the case when we are rendering the `index.ejs` view through our proxy, that origin url is `http://localhost:3000`. 

So this means, the browser makes a request to `http://localhost:3000/stylesheets/style.css` which looks for a folder called `stylesheets` in our gateway application, it **does not** get forwarded (remember, the gateway is listening for `http://localhost:3000/planets` to forward). Since we dont have that folder and also we dont configure static content rendering in our gateway express app, so we dont get a 404, we get this other MIME error (the browser asked for CSS and it got the express HTML error page, so it blocks it - thats the MIME type mismatch).

So, back to our standalone planet service and our new hardcoded `<link rel='stylesheet' href='planets/stylesheets/style.css' />`.

This works with our proxy, since the browser makes a request to `http://localhost:3000/planets/stylesheets/style.css` which is forwarded to `http://localhost:3001/stylesheets/style.css` and our CSS file is loaded.

BUT, if we try render our services page directly by going to `http://localhost:3001` the browser makes a request to `http://localhost:3001/planets/stylesheets/style.css` which does not exist - and why we get a 404.

Before we move to ways to solve this, lets recap this process so its clear:

1. **Proxy setup**

   * Gateway (`localhost:3000`) forwards everything under `/planets` → Service (`localhost:3001`).
   * So `/planets` in the browser becomes `/` inside the service.

2. **Standalone service (port 3001)**

   * Views reference CSS as `<link href="/stylesheets/style.css">`.
   * Browser requests `http://localhost:3001/stylesheets/style.css`.
   * ✅ Works fine because service serves it directly.

3. **Through the proxy (port 3000)**

   * Browser loads `http://localhost:3000/planets`.
   * View still says `<link href="/stylesheets/style.css">`.
   * Browser requests `http://localhost:3000/stylesheets/style.css`.
   * ❌ Breaks because gateway only forwards `/planets/*`, not `/stylesheets/*`.
     → Browser gets HTML instead of CSS → MIME error.

4. **Quick fix: hardcode `/planets` into the href**

   * `<link href="/planets/stylesheets/style.css">`
   * ✅ Works via proxy (goes to gateway → forwarded to service).
   * ❌ Breaks standalone (browser asks `http://localhost:3001/planets/stylesheets/...`, which doesn’t exist).

Now let’s discuss the **solution**, and the **tradeoffs**, because nothing actually works well. If we **hardcode** the */planets* path, the proxy works but the standalone service **breaks**. This is technically fine if we *never* want to run the service without the proxy, but it creates a really *brittle* setup. 

What if the URL changes? Say the gateway decides to forward under a different slug based on some client request. Suddenly we have to go into the planet service and update every place we hardcoded /planets - not just the CSS link, but forms, actions, redirects, everything. That means the service is now *tightly coupled to the gateway's decision*, which is the opposite of what you want.

> A single change upstream cascades into multiple changes downstream.

So, what now? The more sustainable approach is to use an **environment variable** in the planet service. That variable tells the service what *prefix* to use when building *browser-facing links* like */stylesheets*, */add*, and */*. With *middleware* we can **inject** that variable into `res.locals` so the EJS templates always know the right base URL. If the service is running behind a proxy, we set the env var (e.g. `BASE_URL=/planets`). If it's running standalone, we just leave it out. 

> The service code doesn't change, only the environment does.

Why is this even a problem in the first place? Because websites and proxies don't always play nice. This isn’t necessarily an `express-http-proxy` bug - it's a general mismatch between how browsers request assets and how proxies strip or rewrite paths.

*The browser only knows what the HTML tells it*, and it will happily request `/stylesheets/style.css` from the **origin** (the gateway), even if that path isn't forwarded anywhere. Proxies can rewrite requests, but unless you're *very careful*, they'll introduce these **inconsistencies** between standalone and proxied setups.

And finally: proxy *does not equal* microservice. You can proxy for many reasons - caching, load balancing, authentication, or simply organizing routes. Microservices often *rely* on proxies or gateways, which is why this issue shows up in that context. 

In a typical microservice architecture, each service *focuses on returning data* (like JSON), and a **separate** client or set of clients is *responsible for presentation*. 

> That separation means you avoid the problems we've just seen with EJS templates, since the frontend is free to consume the backend APIs however it wants.

## Using environment variables to configure our paths

In our `planet-service`'s `.env` add the following variable:

```
BASE_PATH=/planets
```

We then want to add this as middleware to add this to each request cycle, so that we have it available in our views.

In `app.js`, we add the following middleware before our routes:

```js
// Set this before our routes, so its available by the time our routes are hit
app.use((req, res, next) => {
  res.locals.baseUrl = process.env.BASE_URL || '';
  next();
});
```

We then add the `baseUrl` to our views.

`views/index.ejs`: 

```html
<!DOCTYPE html>
<html>

<head>
  <title>Planets</title>
  <link rel='stylesheet' href='<%= baseUrl %>/stylesheets/style.css' />
</head>

<body>
  <h1>Planets</h1>
  <ul>
    <% planets.forEach(planet=> { %>
      <li>
        <span>Name: <%= planet.name %> </span>
        -
        <span>Climate: <%= planet.climate %></span>
      </li>
      <% }) %>
  </ul>
  <a href="<%= baseUrl %>/add">Add a new planet</a>
</body>

</html>
```

`views/add.ejs`: 

```html
<!DOCTYPE html>
<html>

<head>
  <title>Add Planet</title>
  <link rel="stylesheet" href="<%= baseUrl %>/stylesheets/style.css" />
</head>

<body>
  <h1>Add a New Planet</h1>

  <form action="<%= baseUrl %>/" method="POST">
    <div>
      <label for="name">Name:</label>
      <input type="text" id="name" name="name" required />
    </div>

    <div>
      <label for="climate">Climate:</label>
      <input type="text" id="climate" name="climate" required />
    </div>

    <div>
      <button type="submit">Add Planet</button>
    </div>
  </form>

  <p><a href="<%= baseUrl %>/">Back to list</a></p>
</body>

</html>
```

Finally, in our routes, we have one final issue. When we have completed the post, then we need to redirect:

```js
// routes/index.js
router.post('/', async (req, res) => {
  const { name, climate } = req.body;
  await db.Planet.create({ name, climate });
  res.redirect('/'); // This is the problem
});
```

`res.redirect('/')` uses the location of the window - so `localhost:3000`. This is is the same issue as what we saw in our HTML pages. So, our solution of baseUrl is valid here too:

```js
// Handle the form submission
router.post('/', async (req, res) => {
  const { name, climate } = req.body;
  await db.Planet.create({ name, climate });
  res.redirect(res.locals.baseUrl + '/');
});
```

Now we have setup our `planets-service` to handle being behind a gateway/proxy with the ability to easily switch the way the proxy works, if we forward `/planets` then we set `BASE_URL` to that, if its something else, we change the env. Simple as that. No code changes needed. Improving our flexibility greatly. 




