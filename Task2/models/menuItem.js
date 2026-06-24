const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  return sequelize.define('MenuItem', {
    name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    price: {
      type: DataTypes.FLOAT,
      allowNull: false,
      defaultValue: 0,
    },
    recipe: {
      type: DataTypes.JSON,
      allowNull: false,
      defaultValue: {},
      comment: 'Inventory usage by inventoryItem id',
    },
  });
};
