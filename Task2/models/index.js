const { Sequelize } = require('sequelize');
const path = require('path');

const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: path.join(__dirname, '..', 'restaurant.db'),
  logging: false,
});

const MenuItem = require('./menuItem')(sequelize);
const InventoryItem = require('./inventoryItem')(sequelize);
const Table = require('./table')(sequelize);
const Reservation = require('./reservation')(sequelize);
const Order = require('./order')(sequelize);

MenuItem.belongsToMany(InventoryItem, { through: 'MenuItemInventory' });
InventoryItem.belongsToMany(MenuItem, { through: 'MenuItemInventory' });
Order.belongsTo(Table, { foreignKey: 'tableId' });
Table.hasMany(Order, { foreignKey: 'tableId' });
Reservation.belongsTo(Table, { foreignKey: 'tableId' });
Table.hasMany(Reservation, { foreignKey: 'tableId' });

module.exports = {
  sequelize,
  MenuItem,
  InventoryItem,
  Table,
  Reservation,
  Order,
};
