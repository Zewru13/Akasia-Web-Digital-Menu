# AKASIA POS System - Testing & Verification Guide

## System Readiness Checklist

### ✅ Backend

- [x] Django models created
- [x] API endpoints implemented
- [x] Authentication configured
- [x] CORS enabled
- [x] Database migrations applied
- [x] Initial data seeded (categories, menu items, staff)

### ✅ Frontend

- [x] React components implemented
- [x] All pages complete (Kiosk, Cashier, Kitchen, Admin)
- [x] State management (Zustand) configured
- [x] API client configured
- [x] Responsive UI with Tailwind CSS
- [x] Routing configured

### ✅ Configuration

- [x] Django settings configured
- [x] Vite dev server proxy configured
- [x] CORS allow list configured
- [x] JWT authentication configured
- [x] Time zone set to Asia/Manila

## Test Scenarios

### 1. Kiosk Customer Flow (No Login)

**Steps:**

1. Visit http://localhost:5173
2. See "AKASIA RESTAURANT" splash screen
3. Wait 3 seconds or tap to enter menu
4. View menu categories (Combo Meal, Best Seller, Drinks, Desserts, Appetizer)
5. Click on category to see items
6. Click item to add to cart with quantity
7. Go to cart, verify items and price
8. Proceed to checkout
9. View receipt with reference code and QR code
10. Pay at cashier
11. Optional: Submit feedback

**Expected Results:**

- ✅ Splash shows for 3 seconds
- ✅ Menu items load with prices
- ✅ Cart calculations correct (subtotal, total)
- ✅ Reference code generated (4 alphanumeric)
- ✅ QR code displays for reference

### 2. Cashier Desk Login & Operations

**Preconditions:**

- Backend running
- Database seeded
- Customer order created (from Kiosk flow above)

**Steps:**

1. Visit http://localhost:5173/login
2. Enter Employee ID: `CSH001`
3. Enter Password: `cashier123`
4. Click Login
5. Should redirect to home page
6. Click "Cashier" button or navigate to /cashier
7. See queue of pending payment orders
8. Click order or scan/type reference code in input
9. Order loads with items and customer note
10. Modify quantity or add items if needed
11. Click "Save changes" (optional)
12. Click "Mark paid (cash)"
13. Verify order status changes to "Paid"

**Expected Results:**

- ✅ Login successful with JWT token stored
- ✅ Pending orders display in queue
- ✅ Order lookup works by reference code
- ✅ Order items editable before payment
- ✅ Mark paid action successful
- ✅ Order disappears from pending queue

### 3. Kitchen Staff Display & Operations

**Preconditions:**

- Cashier marked order as paid (from scenario 2)

**Steps:**

1. Visit http://localhost:5173/login
2. Enter Employee ID: `KIT001`
3. Enter Password: `kitchen123`
4. Click Login
5. Navigate to Kitchen Board (/kitchen)
6. See paid orders in queue with status "Queued"
7. Click "Mark preparing" button
8. Order status changes to "Preparing"
9. Click "Mark ready to serve" button
10. Order status changes to "Ready"
11. Click "Mark completed" button
12. Order disappears from kitchen dashboard

**Expected Results:**

- ✅ Kitchen queue displays paid orders
- ✅ Status workflow buttons appear
- ✅ Status transitions work correctly
- ✅ Completed orders removed from dashboard

### 4. Admin Dashboard Access

**Steps:**

1. Visit http://localhost:5173/login
2. Enter Employee ID: `ADM001`
3. Enter Password: `admin123`
4. Click Login
5. Navigate to Admin Panel (/admin)
6. Verify dashboard displays:
   - Today's date
   - On-duty staff list
   - Cashier sales by employee
7. Verify menu management section
8. See category and menu item forms
9. See menu items with toggle availability
10. See recent orders table

**Expected Results:**

- ✅ Admin access granted
- ✅ Dashboard stats display correctly
- ✅ All sections visible and functional
- ✅ Can create staff accounts
- ✅ Can manage categories
- ✅ Can manage menu items

### 5. End-to-End Order Lifecycle

**Complete flow:**

1. **Create Order (Kiosk)**
   - Customer creates order through kiosk
   - Gets receipt with QR code and reference
   - **Expected:** Order in database with `payment_status="pending"`

2. **Process Payment (Cashier)**
   - Cashier looks up order by reference
   - Verifies/edits items
   - Marks as paid
   - **Expected:** Order `payment_status="paid"` and `kitchen_stage="queued"`

3. **Prepare & Serve (Kitchen)**
   - Order appears in kitchen queue
   - Mark preparing → `kitchen_stage="preparing"`
   - Mark ready → `kitchen_stage="ready"`
   - Mark completed → `kitchen_stage="completed"`
   - **Expected:** Order removed from kitchen queue

4. **Track Order (Admin)**
   - Admin dashboard shows:
     - Order in recent orders list
     - Payment status: "Paid"
     - Kitchen status: "Completed"
   - **Expected:** Correct status visible in admin table

## API Testing

### Using cURL or Postman

#### 1. Login (Get JWT Token)

```bash
curl -X POST http://127.0.0.1:8000/api/auth/login/ \
  -H "Content-Type: application/json" \
  -d '{"employee_id":"CSH001","password":"cashier123"}'
```

**Response:**

```json
{
  "access": "eyJ0eXAiOiJKV1QiLC...",
  "refresh": "eyJ0eXAiOiJKV1QiLC..."
}
```

#### 2. Get Current User

```bash
curl -X GET http://127.0.0.1:8000/api/auth/me/ \
  -H "Authorization: Bearer <access_token>"
```

#### 3. Get Kiosk Menu

```bash
curl -X GET "http://127.0.0.1:8000/api/kiosk/menu/"
```

**Response:**

```json
{
  "success": true,
  "categories": [...],
  "items": [
    {
      "id": 1,
      "name": "Tapsilog Combo",
      "price": "189.00",
      "category_slug": "combo-meal",
      ...
    }
  ]
}
```

#### 4. Create Kiosk Order

```bash
curl -X POST http://127.0.0.1:8000/api/kiosk/orders/ \
  -H "Content-Type: application/json" \
  -d '{
    "customer_note": "No spicy",
    "items": [
      {"menu_item": 1, "quantity": 2, "line_note": "extra garlic"}
    ]
  }'
```

#### 5. Get Pending Payment Orders

```bash
curl -X GET http://127.0.0.1:8000/api/orders/pending_payment/ \
  -H "Authorization: Bearer <access_token>"
```

#### 6. Mark Order Paid

```bash
curl -X POST http://127.0.0.1:8000/api/orders/1/mark_paid/ \
  -H "Authorization: Bearer <access_token>"
```

## Performance Testing

### Load Testing (using Apache Bench)

```bash
# Test menu endpoint (100 requests, 10 concurrent)
ab -n 100 -c 10 http://127.0.0.1:8000/api/kiosk/menu/

# Expected: Response time < 200ms for kiosk endpoints
# Expected: Response time < 500ms for authenticated endpoints
```

### Database Query Optimization

Monitor Django ORM queries:

```python
# In settings.py (development only)
LOGGING = {
    'version': 1,
    'handlers': {
        'console': {'class': 'logging.StreamHandler'},
    },
    'loggers': {
        'django.db.backends': {
            'handlers': ['console'],
            'level': 'DEBUG',
        },
    },
}
```

Check terminal for query counts and optimization opportunities.

## Security Testing

### Authentication & Authorization

1. **Test invalid credentials**
   - Login with wrong password → Should fail
   - Login with non-existent employee → Should fail

2. **Test role-based access**
   - Cashier access to Kitchen endpoint → Should deny
   - Kitchen access to Admin stats → Should deny
   - Admin access to all endpoints → Should allow

3. **Test JWT expiration**
   - Get token, wait for access_token_lifetime (12 hours)
   - Token should become invalid
   - Use refresh token to get new access token

### CORS Validation

```bash
# Test CORS headers
curl -i -H "Origin: http://localhost:5173" \
  http://127.0.0.1:8000/api/kiosk/menu/

# Expected: Access-Control-Allow-Origin: http://localhost:5173
```

## Common Issues & Solutions

### Issue: "Module not found" errors

**Solution:**

```bash
rm -rf node_modules package-lock.json
npm install
```

### Issue: "Port 5173 already in use"

**Solution:**

```bash
npm run dev -- --port 5174
```

### Issue: "Port 8000 already in use"

**Solution:**

```bash
python manage.py runserver 8001
```

### Issue: CORS errors in browser console

**Solution:**

- Verify frontend URL in Django `CORS_ALLOWED_ORIGINS`
- Ensure both servers are running
- Check API_BASE_URL in frontend code

### Issue: JWT token expired

**Solution:**

- Use refresh token to get new access token
- Or login again for new token

### Issue: Database locked

**Solution:**

```bash
# Remove database and reseed
rm backend/db.sqlite3
cd backend && python manage.py migrate
python manage.py seed_akasia
```

## Verification Checklist

Before deploying to production, verify:

- [ ] All API endpoints respond correctly
- [ ] Authentication and authorization working
- [ ] Database queries optimized
- [ ] Static files configured
- [ ] CORS properly restricted (not wildcard)
- [ ] Debug mode disabled in production
- [ ] Secret key is strong and unique
- [ ] Error handling displays user-friendly messages
- [ ] Logging configured for debugging
- [ ] Backup strategy in place
- [ ] SSL/HTTPS configured
- [ ] Database backups automated

## Next Steps

1. **For Development:**
   - Run the development servers
   - Test all user flows manually
   - Verify API responses

2. **For Testing:**
   - Write automated tests
   - Test edge cases
   - Load testing

3. **For Production:**
   - Follow [DEPLOYMENT.md](./DEPLOYMENT.md)
   - Configure environment variables
   - Setup monitoring and logging
   - Plan backup strategy
