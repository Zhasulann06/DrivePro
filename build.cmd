@echo off
cd /d "%~dp0"
call node_modules\.bin\esbuild.cmd ui.jsx --bundle --minify --outfile=public/app.js
