# Start both Django and Vite dev servers for AKASIA POS
# Run this script from the project root directory

Write-Host "Starting AKASIA POS Development Servers..." -ForegroundColor Green
Write-Host ""
Write-Host "This will start:" -ForegroundColor Yellow
Write-Host "  1. Django backend on http://localhost:8000" -ForegroundColor Yellow
Write-Host "  2. Vite frontend on http://localhost:5173" -ForegroundColor Yellow
Write-Host ""

# Check if both servers are needed
$startBackend = Read-Host "Start Django backend? (y/n) [default: y]"
if ($startBackend -ne "n") {
    Write-Host "Starting Django..." -ForegroundColor Cyan
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd backend; python manage.py runserver 0.0.0.0:8000"
    Start-Sleep -Seconds 2
}

$startFrontend = Read-Host "Start Vite frontend? (y/n) [default: y]"
if ($startFrontend -ne "n") {
    Write-Host "Starting Vite..." -ForegroundColor Cyan
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd ..; npm run dev"
}

Write-Host ""
Write-Host "Servers are starting..." -ForegroundColor Green
Write-Host "Frontend: http://localhost:5173" -ForegroundColor Cyan
Write-Host "Backend:  http://localhost:8000" -ForegroundColor Cyan
Write-Host ""
