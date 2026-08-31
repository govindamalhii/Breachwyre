const { Sequelize } = require('sequelize');

const sequelize = new Sequelize('shieldsource', 'root', '', {
    host: 'localhost',
    dialect: 'mysql',
    logging: false 
});

module.exports = sequelize;
