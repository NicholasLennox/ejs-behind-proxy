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