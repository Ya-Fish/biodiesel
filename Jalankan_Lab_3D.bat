@echo off
title BioDiesel Lab 3D Server
echo Menjalankan BioDiesel Lab 3D pada http://localhost:8766/ ...
start "" http://localhost:8766/
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0server.ps1" -Port 8766
pause
