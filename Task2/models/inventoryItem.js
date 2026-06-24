const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  return sequelize.define('InventoryItem', {
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
    quantity: {
      type: DataTypes.FLOAT,
      allowNull: false,
      defaultValue: 0,
    },
    unit: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'unit',
    },
    reorderThreshold: {
      type: DataTypes.FLOAT,
      allowNull: false,
      defaultValue: 5,
    },
  });
};
