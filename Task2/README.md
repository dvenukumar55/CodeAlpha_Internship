# Restaurant Management System

Express backend for restaurant operations: menu, orders, tables, reservations, and inventory.

## Setup

```powershell
cd Task2
npm install
npm start
```

Open `http://127.0.0.1:3000` or use the APIs below.

## API Endpoints

- `GET /api/menu` — view menu items
- `GET /api/tables` — table list and availability
- `GET /api/inventory` — inventory stock levels
- `POST /api/reservations` — reserve a table
- `POST /api/orders` — place an order and update inventory
- `PUT /api/inventory/:id` — update inventory quantity
- `GET /api/reports/daily-sales` — daily sales summary
- `GET /api/reports/stock-alerts` — low-stock inventory alerts
