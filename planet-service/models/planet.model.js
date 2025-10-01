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