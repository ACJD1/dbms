Payment Tracker Backend (MySQL + Express)

Setup

1. Install Node 18+ and MySQL 8+
2. Create a .env in backend/ with:

```
PORT=4000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=yourpassword
DB_NAME=payment_tracker
JWT_SECRET=change-me
```

3. Install deps and create DB

```
cd backend
npm i
npm run db:setup
npm run dev
```

Endpoints
- GET /health
- POST /api/auth/signup
- POST /api/auth/login
- GET /api/categories
- GET /api/bills?userId=1
- POST /api/bills

SQL Topics Implemented
- DDL: tables, constraints, indexes
- DML: inserts and updates; seed data
- Nested queries
- ORDER BY
- GROUP BY with HAVING
- Views: v_user_bills, v_monthly_spend
- Triggers: balance update and assertion-like non-negative balance
- Extra (5%+): stored procedure sp_top_categories, indexes

Presentation guidance (upto Views): ERD → DDL → DML → Queries → Views.



