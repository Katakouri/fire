@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>nul
if %errorlevel%==0 goto use_py
where python >nul 2>nul
if %errorlevel%==0 goto use_python
echo Python 3 was not found.
echo Install Python 3 from https://www.python.org/downloads/ and enable "Add Python to PATH".
pause
exit /b 1
:use_py
start "" cmd /c "timeout /t 2 /nobreak >nul & start http://127.0.0.1:8080"
py -3 -m http.server 8080
goto end
:use_python
start "" cmd /c "timeout /t 2 /nobreak >nul & start http://127.0.0.1:8080"
python -m http.server 8080
:end
pause
