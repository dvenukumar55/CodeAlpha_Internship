const express = require('express');
const bodyParser = require('body-parser');
const { Op } = require('sequelize');
const {
  sequelize,
  MenuItem,
  InventoryItem,
  Table,
  Reservation,
  Order,
} = require('./models');

const app = express();
app.use(bodyParser.json());

const PORT = process.env.PORT || 5000;

async function seedData() {
  const hasTables = await Table.count();
  if (hasTables) return;

  await Table.bulkCreate([
    { name: 'Table 1', capacity: 2 },
    { name: 'Table 2', capacity: 4 },
    { name: 'Table 3', capacity: 4 },
    { name: 'Table 4', capacity: 6 },
  ]);

  const inventory = await InventoryItem.bulkCreate([
    { name: 'Chicken', quantity: 20, unit: 'kg', reorderThreshold: 5 },
    { name: 'Beef', quantity: 15, unit: 'kg', reorderThreshold: 3 },
    { name: 'Lettuce', quantity: 50, unit: 'pcs', reorderThreshold: 10 },
    { name: 'Bun', quantity: 40, unit: 'pcs', reorderThreshold: 8 },
    { name: 'Tomato', quantity: 30, unit: 'pcs', reorderThreshold: 8 },
  ]);

  const [chicken, beef, lettuce, bun, tomato] = inventory;

  const menu = await MenuItem.bulkCreate([
    {
      name: 'Chicken Sandwich',
      description: 'Grilled chicken with salad inside a toasted bun.',
      price: 12.5,
      recipe: { [chicken.id]: 0.3, [lettuce.id]: 1, [bun.id]: 1, [tomato.id]: 1 },
    },
    {
      name: 'Beef Burger',
      description: 'Juicy beef patty with tomato and lettuce on a bun.',
      price: 14.0,
      recipe: { [beef.id]: 0.25, [lettuce.id]: 1, [bun.id]: 1, [tomato.id]: 1 },
    },
    {
      name: 'Salad Bowl',
      description: 'Fresh greens topped with veggies and vinaigrette.',
      price: 9.0,
      recipe: { [lettuce.id]: 3, [tomato.id]: 2 },
    },
  ]);

  await Promise.all(menu.map((item) => item.addInventoryItems(inventory)));
}

function parseDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

app.get('/api/menu', async (req, res) => {
  const menu = await MenuItem.findAll({ order: [['name', 'ASC']] });
  res.json(menu);
});

app.get('/api/tables', async (req, res) => {
  const tables = await Table.findAll({ include: Reservation });
  res.json(tables);
});

app.get('/api/inventory', async (req, res) => {
  const inventory = await InventoryItem.findAll({ order: [['name', 'ASC']] });
  res.json(inventory);
});

app.get('/api/reservations', async (req, res) => {
  const reservations = await Reservation.findAll({ order: [['reservedAt', 'ASC']] });
  res.json(reservations);
});

app.post('/api/reservations', async (req, res) => {
  const { customerName, tableId, guests, reservedAt } = req.body;
  if (!customerName || !tableId || !reservedAt || !guests) {
    return res.status(400).json({ error: 'customerName, tableId, guests, and reservedAt are required.' });
  }

  const date = parseDate(reservedAt);
  if (!date) {
    return res.status(400).json({ error: 'reservedAt must be a valid datetime string.' });
  }

  const table = await Table.findByPk(tableId);
  if (!table) {
    return res.status(404).json({ error: 'Table not found.' });
  }

  if (guests > table.capacity) {
    return res.status(400).json({ error: 'Table capacity is too small for the requested number of guests.' });
  }

  const conflict = await Reservation.findOne({
    where: {
      tableId,
      reservedAt: date,
      status: { [Op.ne]: 'cancelled' },
    },
  });

  if (conflict) {
    return res.status(400).json({ error: 'Table is already reserved at the requested time.' });
  }

  const reservation = await Reservation.create({ customerName, tableId, guests, reservedAt: date });
  return res.json(reservation);
});

app.post('/api/orders', async (req, res) => {
  const { tableId, items } = req.body;
  if (!tableId || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'tableId and items are required.' });
  }

  const table = await Table.findByPk(tableId);
  if (!table) {
    return res.status(404).json({ error: 'Table not found.' });
  }

  const menuItems = await MenuItem.findAll({ where: { id: items.map((item) => item.menuItemId) } });
  if (menuItems.length !== items.length) {
    return res.status(400).json({ error: 'One or more menu items are invalid.' });
  }

  const inventoryChanges = {};
  let total = 0;
  const orderItems = [];

  for (const requestItem of items) {
    const menuItem = menuItems.find((item) => item.id === requestItem.menuItemId);
    const quantity = Number(requestItem.quantity) || 0;
    if (quantity <= 0) {
      return res.status(400).json({ error: 'Each order item needs a positive quantity.' });
    }

    total += menuItem.price * quantity;
    orderItems.push({
      menuItemId: menuItem.id,
      name: menuItem.name,
      quantity,
      price: menuItem.price,
    });

    const recipe = menuItem.recipe || {};
    Object.entries(recipe).forEach(([inventoryId, neededPerUnit]) => {
      inventoryChanges[inventoryId] = (inventoryChanges[inventoryId] || 0) + neededPerUnit * quantity;
    });
  }

  const inventoryRecords = await InventoryItem.findAll({ where: { id: Object.keys(inventoryChanges) } });
  for (const inventoryRecord of inventoryRecords) {
    const required = inventoryChanges[inventoryRecord.id];
    if (inventoryRecord.quantity < required) {
      return res.status(400).json({
        error: `Insufficient inventory for ${inventoryRecord.name}. Required ${required}, available ${inventoryRecord.quantity}.`,
      });
    }
  }

  await Promise.all(
    inventoryRecords.map((inventoryRecord) => {
      const required = inventoryChanges[inventoryRecord.id];
      inventoryRecord.quantity -= required;
      return inventoryRecord.save();
    })
  );

  const order = await Order.create({ tableId, items: orderItems, total });
  return res.json(order);
});

app.put('/api/inventory/:id', async (req, res) => {
  const { id } = req.params;
  const { quantity } = req.body;
  const inventoryItem = await InventoryItem.findByPk(id);
  if (!inventoryItem) {
    return res.status(404).json({ error: 'Inventory item not found.' });
  }

  const amount = Number(quantity);
  if (Number.isNaN(amount)) {
    return res.status(400).json({ error: 'quantity must be a number.' });
  }

  inventoryItem.quantity = amount;
  await inventoryItem.save();
  return res.json(inventoryItem);
});

app.get('/api/reports/daily-sales', async (req, res) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const orders = await Order.findAll({
    where: {
      createdAt: {
        [Op.gte]: today,
      },
    },
  });

  const totalSales = orders.reduce((sum, order) => sum + Number(order.total), 0);
  const orderCount = orders.length;

  res.json({ date: today.toISOString().split('T')[0], orderCount, totalSales });
});

app.get('/api/reports/stock-alerts', async (req, res) => {
  const items = await InventoryItem.findAll({ where: { quantity: { [Op.lte]: sequelize.col('reorderThreshold') } } });
  res.json(items);
});

app.get('/', (req, res) => {
  res.json({ message: 'Restaurant Management API is running.' });
});

async function start() {
  await sequelize.sync();
  await seedData();
  app.listen(PORT, () => {
    console.log(`Restaurant Management API listening on http://127.0.0.1:${PORT}`);
  });
}

start().catch((error) => {
  console.error('Unable to start server:', error);
});
