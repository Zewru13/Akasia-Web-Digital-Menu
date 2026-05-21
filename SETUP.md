# AKASIA Restaurant POS System - Setup Guide

## Prerequisites

- **Python 3.10+** - [Download](https://www.python.org/downloads/)
- **Node.js 18+** - [Download](https://nodejs.org/)
- **Git** (optional, for version control)

## Quick Start

### 1. Backend Setup

```bash
# Navigate to backend directory
cd backend

# Create and activate virtual environment
python -m venv venv

# On Windows:
venv\Scripts\activate

# On macOS/Linux:
source venv/bin/activate

# Install Python dependencies
pip install -r requirements.txt

# Apply database migrations
python manage.py migrate

# Seed database with initial data
python manage.py seed_akasia

# Create superuser (optional, for Django admin)
python manage.py createsuperuser
```

**Default seeded staff accounts:**

- Admin: `ADM001` / `admin123`
- Cashier 1: `CSH001` / `cashier123`
- Cashier 2: `CSH002` / `cashier123`
- Kitchen: `KIT001` / `kitchen123`

### 2. Frontend Setup

```bash
# Navigate to frontend directory (from root)
cd ..  # if still in backend

# Install Node dependencies
npm install

# Start development server (runs on http://localhost:5173)
npm run dev

# Build for production
npm run build
```

### 3. Run Both Servers

**Terminal 1 - Backend (Django)**

```bash
cd backend
source venv/bin/activate  # or venv\Scripts\activate on Windows
python manage.py runserver
```

Server runs on: `http://127.0.0.1:8000`

**Terminal 2 - Frontend (Vite)**

```bash
npm run dev
```

Frontend runs on: `http://localhost:5173`

## Environment Configuration

### Backend (Django)

Create `backend/.env` file (optional for development):

```
DEBUG=True
SECRET_KEY=your-secret-key-here
ALLOWED_HOSTS=localhost,127.0.0.1
DATABASE_URL=sqlite:///db.sqlite3
```

> **⚠️ Production Note:** Change `DEBUG=False` and use a strong `SECRET_KEY` in production.

### Frontend (Vite)

Create `.env.local` or `.env` file in root:

```
VITE_API_BASE_URL=http://127.0.0.1:8000/api
```

> The Vite dev server proxies `/api` to the Django backend automatically.

## System Flow & User Roles

### 👥 Customer (Kiosk - No Login)

1. **Splash Screen** → Tap to enter
2. **Menu Page** → Browse categories, add to cart
3. **Cart** → Review, modify quantities, add notes
4. **Receipt** → Get QR code & reference number
5. **Payment** → Pay cashier (cash only)
6. **Feedback** → Optional rating & comment (after payment)

### 🏪 Cashier

1. **Login** with employee ID + password
2. **Desk** → View pending payment orders
3. **Lookup** → Scan QR or type reference number
4. **Verify/Edit** → Modify order items before payment
5. **Mark Paid** → Order goes to kitchen queue

### 👨‍🍳 Kitchen Staff

1. **Login** with employee ID + password
2. **Queue** → View all orders to prepare
3. **Status Flow**:
   - **Queued** → Mark "Preparing"
   - **Preparing** → Mark "Ready to serve"
   - **Ready** → Mark "Completed" (removed from dashboard)

### 👨‍💼 Administrator

1. **Login** with admin credentials
2. **Dashboard** → View on-duty staff, cashier sales, orders today
3. **Staff Management** → Create new cashier/kitchen accounts
4. **Menu Management** → Add categories, add menu items, toggle availability
5. **Orders View** → Track all orders, payment status, kitchen status

## Database Structure

### Core Models

- **User** - Staff authentication (Admin, Cashier, Kitchen roles)
- **Category** - Menu categories (Combo Meal, Best Seller, Drinks, etc.)
- **MenuItem** - Individual dishes with price, availability
- **Order** - Customer orders with payment/kitchen tracking
- **OrderItem** - Line items in an order
- **OrderFeedback** - Customer ratings & comments
- **StaffDailyPresence** - Track staff attendance per day

## Key Features

✅ **Kiosk System**

- Splash screen with 3-second transition
- Full menu with categories
- Shopping cart with notes
- QR code receipt with reference number
- Customer feedback system

✅ **Cashier Operations**

- Live queue of pending payment orders
- Order lookup by reference/QR
- Edit order items before payment
- Record cash payments
- Auto-track cashier sales

✅ **Kitchen Display**

- Real-time order queue
- Status workflow (Queued → Preparing → Ready → Completed)
- Auto-removal of completed orders

✅ **Admin Dashboard**

- On-duty staff tracking
- Daily sales by cashier
- Menu management (CRUD)
- Category management
- Order tracking

## Troubleshooting

### Backend Issues

**Port 8000 already in use:**

```bash
python manage.py runserver 8001
```

**Database locked:**

```bash
rm db.sqlite3
python manage.py migrate
python manage.py seed_akasia
```

**Missing dependencies:**

```bash
pip install --upgrade -r requirements.txt
```

### Frontend Issues

**Port 5173 already in use:**

```bash
npm run dev -- --port 5174
```

**Module not found errors:**

```bash
rm -rf node_modules package-lock.json
npm install
```

## API Endpoints Summary

### Kiosk (Public)

- `GET /api/kiosk/menu/` - Get categories and menu items
- `POST /api/kiosk/orders/` - Create order
- `GET /api/kiosk/orders/{ref}/` - Get receipt
- `POST /api/kiosk/orders/{ref}/feedback/` - Submit feedback

### Staff (Authenticated)

- `POST /api/auth/login/` - Login
- `GET /api/auth/me/` - Get current user
- `GET /api/orders/pending_payment/` - Pending orders (Cashier)
- `GET /api/orders/lookup/{ref}/` - Lookup order
- `PATCH /api/orders/{id}/items/` - Update order items
- `POST /api/orders/{id}/mark_paid/` - Mark as paid
- `GET /api/orders/kitchen_queue/` - Kitchen orders
- `POST /api/orders/{id}/kitchen_{status}/` - Update kitchen status

### Admin (Admin Only)

- `GET /api/admin/stats/` - Dashboard stats
- `GET /api/admin/all-orders/` - All orders
- `GET/POST/PATCH/DELETE /api/admin/categories/` - Manage categories
- `GET/POST/PATCH/DELETE /api/admin/menu-items/` - Manage menu items
- `POST /api/auth/register-staff/` - Create staff account

## Notes for Production

1. **Change Secret Key**: Update `SECRET_KEY` in `config/settings.py`
2. **Database**: Consider PostgreSQL instead of SQLite
3. **Static Files**: Run `python manage.py collectstatic`
4. **ALLOWED_HOSTS**: Update with production domain
5. **CORS Origins**: Update `CORS_ALLOWED_ORIGINS` for production URLs
6. **SSL/HTTPS**: Enable in production
7. **Environment Variables**: Use `.env` with `python-dotenv`

## Support

For issues or questions, check:

- API responses in browser developer tools (Network tab)
- Backend logs in terminal
- Django admin at `http://127.0.0.1:8000/admin`
