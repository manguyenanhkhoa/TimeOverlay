@echo off
echo Dang khoi dong... Mo trinh duyet tai http://localhost:5080
start "" http://localhost:5080
dotnet run --project "%~dp0TimemarkOverlay.csproj"
