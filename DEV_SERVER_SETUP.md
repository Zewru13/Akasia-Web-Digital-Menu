# AKASIA POS - Development Server Setup & Troubleshooting

## The Core Issue

You're getting the "Could not reach the API" error because:

1. **Both servers must be running** - Your frontend (React/Vite) on port 5173 AND Django backend on port 8000 need to be running simultaneously
2. **The frontend was trying direct connections** - The original setup attempted direct connections to `localhost:8000`, which fails if Django isn't running
3. **This persists on restarts** - When you restart only the frontend, the cached error remains until both servers are running

---

## ✅ The Fix (What I've Done)

### 1. Created `.env.development`

This file tells your frontend to use Vite's API proxy instead of direct connections to port 8000.

```
VITE_API_BASE_URL=/api
```

**This is the key fix!** All API calls now go through Vite's proxy, which is defined in `vite.config.js`:

```javascript
server: {
  proxy: {
    "/api": {
      target: "http://127.0.0.1:8000",
      changeOrigin: true,
    },
  },
}
```

### 2. Created startup scripts

- **Windows (Batch)**: `start-dev.bat` - Double-click to run both servers
- **PowerShell**: `start-dev.ps1` - Run with PowerShell to start both servers

---

## 🚀 Quick Start (Correct Way)

### Option 1: Using the startup scripts (Easiest)

**Windows Batch (start-dev.bat):**

```
Double-click start-dev.bat in your project root
```

This automatically opens both servers in separate terminal windows.

**PowerShell (start-dev.ps1):**

```powershell
Set-ExecutionPolicy -ExecutionPolicy Bypass -Scope Process
.\start-dev.ps1
```

### Option 2: Manual - Two Terminal Windows (Traditional)

**Terminal 1 - Start Django Backend:**

```bash
cd backend
python manage.py runserver 0.0.0.0:8000
```

You should see:

```
Starting development server at http://0.0.0.0:8000/
Quit the server with CTRL-BREAK.
```

**Terminal 2 - Start Vite Frontend:**

```bash
npm run dev
```

You should see:

```
  VITE v7.2.4  ready in 123 ms

  ➜  Local:   http://localhost:5173/
  ➜  press h to show help
```

---

## ✅ Verify It's Working

1. **Both servers running?** Check both terminals show no errors
2. **Open frontend**: http://localhost:5173
3. **Try to login** - If no "Could not reach the API" error, you're good!
4. **Check browser console** - Should show successful API requests (not errors)

---

## 🔧 Troubleshooting

### Still getting "Could not reach the API" error?

1. **Make sure Django is actually running**
   - Check Terminal 1 for "Starting development server..."
   - If you see errors, fix them first

2. **Clear browser cache**
   - Open DevTools (F12) → Application → Clear Storage → Clear All
   - Then refresh the page

3. **Check Django is on port 8000**

   ```bash
   python manage.py runserver 0.0.0.0:8000
   ```

   Should show: `Starting development server at http://0.0.0.0:8000/`

4. **Check Vite is on port 5173**
   - Terminal should show `Local: http://localhost:5173/`
   - If port 5173 is taken, Vite will use the next available port (5174, 5175, etc.)

5. **Restart everything**
   - Close both terminals completely
   - Run start-dev.bat/ps1 again or manually start both servers

### Port 5173 already in use?

Vite will automatically use the next available port (5174, 5175, etc.). Check your Vite terminal for the actual URL it's using.

### Port 8000 already in use?

```bash
# Find process using port 8000
netstat -ano | findstr :8000

# Kill it (replace PID with the process ID)
taskkill /PID <PID> /F

# Or use a different port
python manage.py runserver 0.0.0.0:8001
```

---

## 🔄 Why This Permanent Fix Works

**Before (Problem):**

- Frontend tried: `http://localhost:8000/api` directly
- If Django wasn't running → Error
- Error persisted even after starting Django (browser cached it)

**After (Fixed):**

- Frontend uses: `/api` (relative path)
- Vite proxy intercepts `/api` requests
- Vite forwards them to Django on port 8000
- Much more resilient and debuggable
- Works immediately when both servers are running

---

## 📝 Remember Going Forward

**Always start both servers before opening the app:**

1. Django backend (port 8000)
2. Vite frontend (port 5173)

Or use the startup scripts to do it automatically!

---

## Need More Help?

Check the logs in each terminal:

- **Frontend errors** → Look in Terminal 2 (Vite) and browser console
- **Backend errors** → Look in Terminal 1 (Django) and `backend/db.sqlite3` or logs
