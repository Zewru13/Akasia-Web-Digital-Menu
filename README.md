# ??? AKASIA Restaurant POS System

A comprehensive, modern Point-of-Sale (POS) system designed for Filipino restaurants. Built with **React/Vite** frontend and **Django REST Framework** backend.

## ?? Quick Start

### Development Setup
\\\ash
# Backend
cd backend && python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
python manage.py migrate && python manage.py seed_akasia

# Frontend (new terminal)
npm install && npm run dev
\\\

**Access:** http://localhost:5173 | **API:** http://127.0.0.1:8000

**Test Accounts:**
- Admin: ADM001 / admin123
- Cashier: CSH001 / cashier123
- Kitchen: KIT001 / kitchen123

## ?? Documentation
- [Setup Guide](./SETUP.md) - Full installation & configuration
- [Environment Variables](./ENV_GUIDE.md) - Environment setup
- [Deployment Guide](./DEPLOYMENT.md) - Production deployment

## ??? Features
? Kiosk system with 3-second splash screen
? Cashier operations (order verification, payment)
? Kitchen display system (real-time queue)
? Admin dashboard (staff & menu management)
? QR-code receipts
? Customer feedback system
? Role-based access control

## ?? Tech Stack
- **Backend:** Django 5.0+, Django REST Framework, JWT
- **Frontend:** React 19, Vite 7, Tailwind CSS, Zustand
- **Database:** SQLite (dev) / PostgreSQL (prod)

## ?? Security
? JWT authentication
? Role-based access control (RBAC)
? CSRF protection
? CORS configuration
? Secure password hashing

## ?? Seeded Data
- 5 menu categories (60 Filipino dishes)
- 4 staff accounts (Admin, 2 Cashiers, Kitchen)
- Ready to use demo data

## ?? Troubleshooting
- Backend port conflict: \python manage.py runserver 8001\
- Database reset: \m db.sqlite3 && python manage.py migrate && python manage.py seed_akasia\
- Frontend modules: \m -rf node_modules && npm install\

See [SETUP.md](./SETUP.md) for detailed troubleshooting.

---
**AKASIA Restaurant POS** - Built for Filipino restaurants. ????
