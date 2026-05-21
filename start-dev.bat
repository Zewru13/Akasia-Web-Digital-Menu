@echo off
REM Start both Django and Vite dev servers for AKASIA POS

echo Starting AKASIA POS Development Servers...
echo.
echo This will start:
echo   1. Django backend on http://localhost:8000
echo   2. Vite frontend on http://localhost:5173
echo.

REM Open two new terminal windows
start cmd /k "cd backend && python manage.py runserver 0.0.0.0:8000"
timeout /t 2 /nobreak
start cmd /k "cd . && npm run dev"

echo.
echo Both servers are starting...
echo Frontend: http://localhost:5173
echo Backend: http://localhost:8000
echo.
pause
