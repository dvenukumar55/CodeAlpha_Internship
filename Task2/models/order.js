const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  return sequelize.define('Order', {
    items: {
      type: DataTypes.JSON,
      allowNull: false,
      defaultValue: [],
      comment: 'List of { menuItemId, name, quantity, price }',
    },
    total: {
      type: DataTypes.FLOAT,
      allowNull: false,
      defaultValue: 0,
    },
    status: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'placed',
    },
  });
};
