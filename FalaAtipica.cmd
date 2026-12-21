@echo off
setlocal
pushd "%~dp0" || exit /b 1
call npm run ops
set "result=%errorlevel%"
popd
exit /b %result%
