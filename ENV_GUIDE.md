# Environment Configuration Guide

## Backend Environment Variables

Create `backend/.env` file in the backend directory:

```env
# Django Settings
DEBUG=True
SECRET_KEY=dev-change-in-production-akasia-pos-2026

# Database
DATABASE_ENGINE=django.db.backends.sqlite3
DATABASE_NAME=db.sqlite3

# Allowed Hosts (comma-separated)
ALLOWED_HOSTS=127.0.0.1,localhost

# CORS Settings
CORS_ALLOWED_ORIGINS=http://127.0.0.1:5173,http://localhost:5173

# JWT Settings (in seconds)
ACCESS_TOKEN_LIFETIME=43200
REFRESH_TOKEN_LIFETIME=604800

# Time Zone (Asia/Manila for Philippines)
TIME_ZONE=Asia/Manila
```

### Using Environment Variables in Django

To use `.env` file, install `python-dotenv`:

```bash
pip install python-dotenv
```

Update `backend/config/settings.py`:

```python
import os
from dotenv import load_dotenv

load_dotenv()

DEBUG = os.getenv('DEBUG', 'True') == 'True'
SECRET_KEY = os.getenv('SECRET_KEY', 'dev-key')
ALLOWED_HOSTS = os.getenv('ALLOWED_HOSTS', 'localhost,127.0.0.1').split(',')
TIME_ZONE = os.getenv('TIME_ZONE', 'Asia/Manila')

# Database
DATABASES = {
    'default': {
        'ENGINE': os.getenv('DATABASE_ENGINE', 'django.db.backends.sqlite3'),
        'NAME': os.getenv('DATABASE_NAME', 'db.sqlite3'),
    }
}

# CORS
CORS_ALLOWED_ORIGINS = os.getenv('CORS_ALLOWED_ORIGINS', '').split(',')
```

## Frontend Environment Variables

Create `.env.local` in root directory:

```env
# API Configuration
VITE_API_BASE_URL=http://127.0.0.1:8000/api

# Development
VITE_DEBUG=true
```

Access in frontend:

```javascript
const API_BASE = import.meta.env.VITE_API_BASE_URL;
```

## Development vs Production

### Development

**Backend (.env)**

```env
DEBUG=True
SECRET_KEY=dev-key-change-in-production
ALLOWED_HOSTS=127.0.0.1,localhost
CORS_ALLOWED_ORIGINS=http://127.0.0.1:5173,http://localhost:5173
```

**Frontend (.env.local)**

```env
VITE_API_BASE_URL=http://127.0.0.1:8000/api
```

### Production

**Backend (.env)**

```env
DEBUG=False
SECRET_KEY=your-very-long-secret-key-here-minimum-50-characters
ALLOWED_HOSTS=akasia-restaurant.com,www.akasia-restaurant.com
CORS_ALLOWED_ORIGINS=https://akasia-restaurant.com,https://www.akasia-restaurant.com
DATABASE_ENGINE=django.db.backends.postgresql
DATABASE_NAME=akasia_db
DATABASE_USER=postgres
DATABASE_PASSWORD=strong-password
DATABASE_HOST=localhost
DATABASE_PORT=5432
```

**Frontend (.env.production)**

```env
VITE_API_BASE_URL=https://akasia-restaurant.com/api
```

## Database Configuration

### SQLite (Development - Default)

```env
DATABASE_ENGINE=django.db.backends.sqlite3
DATABASE_NAME=db.sqlite3
```

### PostgreSQL (Production Recommended)

1. Install PostgreSQL and psycopg2:

```bash
pip install psycopg2-binary
```

2. Environment variables:

```env
DATABASE_ENGINE=django.db.backends.postgresql
DATABASE_NAME=akasia_db
DATABASE_USER=postgres
DATABASE_PASSWORD=your-secure-password
DATABASE_HOST=localhost
DATABASE_PORT=5432
```

3. Update Django settings:

```python
DATABASES = {
    'default': {
        'ENGINE': os.getenv('DATABASE_ENGINE'),
        'NAME': os.getenv('DATABASE_NAME'),
        'USER': os.getenv('DATABASE_USER'),
        'PASSWORD': os.getenv('DATABASE_PASSWORD'),
        'HOST': os.getenv('DATABASE_HOST'),
        'PORT': os.getenv('DATABASE_PORT'),
    }
}
```

## Important Security Notes

⚠️ **Never commit `.env` files to version control!**

1. Add to `.gitignore`:

```
.env
.env.local
.env*.local
```

2. Provide `.env.example` template instead:

```env
DEBUG=
SECRET_KEY=
ALLOWED_HOSTS=
CORS_ALLOWED_ORIGINS=
DATABASE_ENGINE=
DATABASE_NAME=
```

3. In production, use secure environment configuration:
   - Docker secrets
   - Cloud provider secret managers (AWS Secrets Manager, Azure Key Vault)
   - Environment variables set in deployment platform
   - Never use `.env` files in production

## Quick Reference

| Variable               | Default        | Dev Value             | Prod Notes                      |
| ---------------------- | -------------- | --------------------- | ------------------------------- |
| `DEBUG`                | True           | True                  | Must be False                   |
| `SECRET_KEY`           | dev-key        | dev-key               | Generate 50+ char random string |
| `ALLOWED_HOSTS`        | localhost      | localhost,127.0.0.1   | Set to your domain              |
| `CORS_ALLOWED_ORIGINS` | localhost:5173 | http://localhost:5173 | Set to your frontend domain     |
| `TIME_ZONE`            | Asia/Manila    | Asia/Manila           | Adjust for region               |
| `DATABASE_ENGINE`      | sqlite3        | sqlite3               | Use postgresql in prod          |
