@echo off
rem 1v1: game server + the game, reachable from other devices on your network
cd /d "%~dp0"
if not exist node_modules call npm install
start "duel server" cmd /k npm run server
npm run dev -- --host --open "/menu.html"
