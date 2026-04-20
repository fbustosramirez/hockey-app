@echo off
cd /d "C:\Users\fbust\OneDrive\Desktop\Hockey VScode\frontend"
echo Cleaning cache...
rmdir /s /q node_modules\.vite 2>nul
echo Reinstalling dependencies...
npm install --legacy-peer-deps
echo Done! Now run:
echo   npm run dev
pause
