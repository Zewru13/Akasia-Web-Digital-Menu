# AKASIA POS - Deployment Guide

## Production Deployment Checklist

- [ ] Update `SECRET_KEY` to a random 50+ character string
- [ ] Set `DEBUG=False` in production
- [ ] Configure `ALLOWED_HOSTS` with production domain
- [ ] Update `CORS_ALLOWED_ORIGINS` with production frontend domain
- [ ] Switch to PostgreSQL database
- [ ] Set up SSL/HTTPS certificate
- [ ] Configure static files collection
- [ ] Setup environment variables securely
- [ ] Run database migrations on production
- [ ] Create production admin user
- [ ] Setup logging and monitoring
- [ ] Configure backup strategy

## Deployment Options

### Option 1: Linux Server (Recommended)

#### Prerequisites

- Ubuntu 20.04+ server
- Python 3.10+
- PostgreSQL 12+
- Nginx
- Gunicorn (Python WSGI server)

#### Step 1: Server Setup

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install dependencies
sudo apt install -y python3.10 python3.10-venv python3-pip postgresql postgresql-contrib nginx git

# Create application user
sudo useradd -m -s /bin/bash akasia
sudo su - akasia
```

#### Step 2: Clone and Setup Application

```bash
# Clone repository (or transfer files)
git clone <your-repo-url> akasia-pos
cd akasia-pos

# Create virtual environment
python3.10 -m venv venv
source venv/bin/activate

# Install Python packages
pip install --upgrade pip
pip install -r backend/requirements.txt
pip install gunicorn python-dotenv
```

#### Step 3: Configure Environment

```bash
cd backend
cat > .env << 'EOF'
DEBUG=False
SECRET_KEY=$(python3 -c 'from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())')
ALLOWED_HOSTS=akasia-pos.com,www.akasia-pos.com
CORS_ALLOWED_ORIGINS=https://akasia-pos.com,https://www.akasia-pos.com
DATABASE_ENGINE=django.db.backends.postgresql
DATABASE_NAME=akasia_db
DATABASE_USER=akasia
DATABASE_PASSWORD=strong-password-here
DATABASE_HOST=localhost
DATABASE_PORT=5432
TIME_ZONE=Asia/Manila
EOF
```

#### Step 4: PostgreSQL Setup

```bash
# Connect as postgres user
sudo -u postgres psql

# In PostgreSQL:
CREATE DATABASE akasia_db;
CREATE USER akasia WITH PASSWORD 'strong-password-here';
ALTER ROLE akasia SET client_encoding TO 'utf8';
ALTER ROLE akasia SET default_transaction_isolation TO 'read committed';
ALTER ROLE akasia SET default_transaction_deferrable TO on;
ALTER ROLE akasia SET timezone TO 'Asia/Manila';
GRANT ALL PRIVILEGES ON DATABASE akasia_db TO akasia;
\q
```

#### Step 5: Django Setup

```bash
cd /home/akasia/akasia-pos/backend
source ../venv/bin/activate

# Run migrations
python manage.py migrate

# Collect static files
python manage.py collectstatic --noinput

# Create superuser
python manage.py createsuperuser

# Seed data
python manage.py seed_akasia
```

#### Step 6: Gunicorn Configuration

Create `/etc/systemd/system/akasia.service`:

```ini
[Unit]
Description=AKASIA POS Gunicorn Application
After=network.target

[Service]
User=akasia
Group=www-data
WorkingDirectory=/home/akasia/akasia-pos/backend
Environment="PATH=/home/akasia/akasia-pos/venv/bin"
ExecStart=/home/akasia/akasia-pos/venv/bin/gunicorn \
    --workers 4 \
    --worker-class sync \
    --bind unix:/run/akasia.sock \
    --timeout 120 \
    config.wsgi:application

Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
```

Enable and start:

```bash
sudo systemctl enable akasia
sudo systemctl start akasia
sudo systemctl status akasia
```

#### Step 7: Nginx Configuration

Create `/etc/nginx/sites-available/akasia`:

```nginx
upstream akasia_app {
    server unix:/run/akasia.sock fail_timeout=0;
}

server {
    listen 80;
    server_name akasia-pos.com www.akasia-pos.com;
    client_max_body_size 10M;

    # Redirect to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name akasia-pos.com www.akasia-pos.com;

    # SSL Certificates (from Let's Encrypt)
    ssl_certificate /etc/letsencrypt/live/akasia-pos.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/akasia-pos.com/privkey.pem;

    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    client_max_body_size 10M;
    root /home/akasia/akasia-pos;

    # Static files
    location /static/ {
        alias /home/akasia/akasia-pos/backend/staticfiles/;
        expires 30d;
    }

    # Media files
    location /media/ {
        alias /home/akasia/akasia-pos/backend/media/;
        expires 7d;
    }

    # API and Admin
    location /api/ {
        proxy_pass http://akasia_app;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location /admin/ {
        proxy_pass http://akasia_app;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Frontend (React SPA)
    location / {
        try_files $uri /index.html;
        alias /home/akasia/akasia-pos/dist/;
    }
}
```

Enable and test:

```bash
sudo ln -s /etc/nginx/sites-available/akasia /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

#### Step 8: SSL Certificate (Let's Encrypt)

```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot certonly --nginx -d akasia-pos.com -d www.akasia-pos.com

# Auto-renewal
sudo systemctl enable certbot.timer
```

### Option 2: Docker Deployment

Create `Dockerfile` in root:

```dockerfile
FROM python:3.10-slim

WORKDIR /app

# Install dependencies
RUN apt-get update && apt-get install -y \
    postgresql-client \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements and install
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt gunicorn

# Copy application
COPY backend /app/backend
COPY frontend /app/frontend

WORKDIR /app/backend

# Collect static files
RUN python manage.py collectstatic --noinput

# Expose port
EXPOSE 8000

# Run gunicorn
CMD ["gunicorn", "--bind", "0.0.0.0:8000", "--workers", "4", "config.wsgi:application"]
```

Create `docker-compose.yml`:

```yaml
version: "3.8"

services:
  db:
    image: postgres:14
    environment:
      POSTGRES_DB: akasia_db
      POSTGRES_USER: akasia
      POSTGRES_PASSWORD: strong-password
    volumes:
      - postgres_data:/var/lib/postgresql/data

  web:
    build: .
    ports:
      - "8000:8000"
    environment:
      DEBUG: "False"
      DATABASE_ENGINE: django.db.backends.postgresql
      DATABASE_NAME: akasia_db
      DATABASE_USER: akasia
      DATABASE_PASSWORD: strong-password
      DATABASE_HOST: db
      DATABASE_PORT: 5432
    depends_on:
      - db
    volumes:
      - ./static:/app/staticfiles

volumes:
  postgres_data:
```

Run with Docker:

```bash
docker-compose up -d
```

### Option 3: Platform as a Service (PaaS)

#### Heroku

1. Create `Procfile`:

```
web: gunicorn config.wsgi
release: python manage.py migrate
```

2. Create `runtime.txt`:

```
python-3.10.13
```

3. Deploy:

```bash
heroku create akasia-pos
heroku addons:create heroku-postgresql:hobby-dev
git push heroku main
heroku run python manage.py migrate
heroku run python manage.py seed_akasia
```

#### PythonAnywhere

1. Upload files to PythonAnywhere
2. Set up virtual environment
3. Configure WSGI file
4. Set environment variables in settings
5. Reload web app

## Post-Deployment

### Database Backup

```bash
# PostgreSQL backup
pg_dump -U akasia -h localhost akasia_db > backup_$(date +%Y%m%d).sql

# Restore
psql -U akasia -h localhost akasia_db < backup_file.sql
```

### Monitoring

Install monitoring tools:

```bash
pip install django-extensions django-debug-toolbar sentry-sdk
```

Configure error tracking with Sentry:

```python
import sentry_sdk
sentry_sdk.init(
    dsn="https://...@sentry.io/...",
    traces_sample_rate=0.1,
    environment="production"
)
```

### Logging

Configure logging in `config/settings.py`:

```python
LOGGING = {
    'version': 1,
    'disable_existing_loggers': False,
    'handlers': {
        'file': {
            'level': 'ERROR',
            'class': 'logging.FileHandler',
            'filename': os.path.join(BASE_DIR, 'logs', 'django.log'),
        },
    },
    'root': {
        'handlers': ['file'],
        'level': 'INFO',
    },
}
```

## Troubleshooting

### Gunicorn won't start

```bash
# Check service status
sudo journalctl -u akasia -n 50

# Test gunicorn manually
source venv/bin/activate
cd backend
gunicorn --bind 127.0.0.1:8000 config.wsgi:application
```

### Nginx 502 Bad Gateway

```bash
# Check if Gunicorn is running
sudo systemctl status akasia

# Check socket permissions
ls -la /run/akasia.sock
```

### Database connection errors

```bash
# Test database connection
psql -U akasia -h localhost akasia_db

# Check database logs
sudo -u postgres psql -d akasia_db -c "SELECT * FROM pg_stat_activity;"
```

## Production Checklist

- [ ] SSL/HTTPS configured
- [ ] Database backups automated
- [ ] Error tracking configured (Sentry)
- [ ] Logging setup
- [ ] Monitoring setup
- [ ] Admin password changed
- [ ] All secrets in environment variables
- [ ] CSRF protection enabled
- [ ] Rate limiting configured
- [ ] Cache configured
- [ ] CDN for static files (optional)
- [ ] Regular security updates scheduled
