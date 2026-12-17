@echo off
cd /d "%~dp0"
set WRANGLER_SEND_METRICS=false
set WRANGLER_HIDE_BANNER=true
set LOCAL_WRANGLER=C:\Users\LOONUX\Downloads\sb-store (3)\sb-store\node_modules\.bin\wrangler.cmd
if exist "%LOCAL_WRANGLER%" (
  call "%LOCAL_WRANGLER%" deploy
) else (
  call npx --yes wrangler@4 deploy
)
echo.
pause
