# AKASIA POS - Troubleshooting Guide

## Problem: Login and Menu Loading Errors (500 Errors)

### Root Cause

The Django backend server was **not running**. The frontend React app cannot connect to the API without the backend server running on port 8000.

### Solution

You need to run **BOTH** the backend and frontend servers simultaneously:

#### 1. Start the Backend Server (Django)

Open a terminal and run:

```bash
cd backend
python manage.py runserver 8000
```

**Keep this terminal window open!** The server must stay running.

#### 2. Start the Frontend Server (React/Vite)

Open a **separate** terminal and run:

```bash
npm run dev
```

Or use the provided batch file:

```bash
start-dev.bat
```

### Default User Credentials

The database has been seeded with the following test users:

| Employee ID | Password   | Role    |
| ----------- | ---------- | ------- |
| ADM001      | admin123   | Admin   |
| CSH001      | cashier123 | Cashier |
| CSH002      | cashier123 | Cashier |
| KIT001      | kitchen123 | Kitchen |

### Verification Steps

1. **Check Backend is Running:**
   - Open browser to: http://localhost:8000/api/kiosk/menu/
   - You should see JSON data with categories and menu items

2. **Check Frontend is Running:**
   - Open browser to: http://localhost:5173
   - You should see the AKASIA home page

3. **Test Login:**
   - Go to http://localhost:5173/login
   - Use Employee ID: `ADM001` and Password: `admin123`
   - Should successfully log in and redirect to home

### Common Issues

**Issue:** "Request failed (500)" or "Could not reach the API"

- **Solution:** Make sure the Django backend server is running on port 8000

**Issue:** "Failed to connect to localhost port 8000"

- **Solution:** Start the backend server: `cd backend && python manage.py runserver 8000`

**Issue:** Frontend shows blank page

- **Solution:** Make sure the frontend dev server is running: `npm run dev`

**Issue:** CORS errors

- **Solution:** The backend is already configured for CORS. Make sure you're accessing the frontend through the Vite dev server (port 5173), not opening index.html directly.

### Database Information

- **Database:** SQLite (backend/db.sqlite3)
- **Users:** 6 staff members
- **Menu Items:** 96 dishes across 4 categories
- **Migrations:** All applied

### Quick Start Command

For convenience, you can start both servers at once using:

**Windows:**

```bash
start-dev.bat
```

**PowerShell:**

```powershell
.\start-dev.ps1
```

Or manually in two separate terminals:

**Terminal 1 (Backend):**

```bash
cd backend
python manage.py runserver 8000
```

**Terminal 2 (Frontend):**

```bash
npm run dev
```

### API Endpoints

All API endpoints are available at `http://localhost:8000/api/`

- **Kiosk (Public):**
  - GET `/api/kiosk/menu/` - Get menu items
  - POST `/api/kiosk/orders/` - Create order
- **Authentication:**
  - POST `/api/auth/login/` - Staff login
  - GET `/api/auth/me/` - Get current user
- **Orders (Authenticated):**
  - GET `/api/orders/pending_payment/` - Pending orders
  - GET `/api/orders/kitchen_queue/` - Kitchen queue
- **Admin (Admin only):**
  - GET `/api/admin/stats/` - Dashboard stats
  - GET `/api/admin/staff/` - Staff management
  - GET `/api/admin/menu-items/` - Menu management

### Need More Help?

1. Check the Django server terminal for error messages
2. Check the browser console (F12) for frontend errors
3. Verify both servers are running simultaneously
4. Make sure you're using the correct credentials from the table above
