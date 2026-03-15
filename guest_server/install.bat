@echo off
set INSTALL_DIR=C:\Program Files\WinBoat
set EXE_PATH=%INSTALL_DIR%\winboat_guest_server.exe
set TIME_SYNC_SCRIPT_PATH=%INSTALL_DIR%\scripts\time-sync.bat
set NSSM_PATH=%INSTALL_DIR%\nssm.exe
set OEM_DIR=C:\OEM

:: Registry tweaks
reg import "%OEM_DIR%\RDPApps.reg"

:: Create install directory if it doesn't exist
if not exist "%INSTALL_DIR%" mkdir "%INSTALL_DIR%"

:: Copy files from OEM to install directory
xcopy "%OEM_DIR%\*" "%INSTALL_DIR%\" /Y /E

:: Install the service with NSSM
"%NSSM_PATH%" install WinBoatGuestServer "%EXE_PATH%"
"%NSSM_PATH%" set WinBoatGuestServer Start SERVICE_AUTO_START
"%NSSM_PATH%" set WinBoatGuestServer AppDirectory "%INSTALL_DIR%"
"%NSSM_PATH%" set WinBoatGuestServer Description "WinBoat Guest Server API on port 7148"
"%NSSM_PATH%" set WinBoatGuestServer ObjectName "NT AUTHORITY\SYSTEM"

:: Auto-restart on crash (5 second delay, no throttle)
"%NSSM_PATH%" set WinBoatGuestServer AppExit Default Restart
"%NSSM_PATH%" set WinBoatGuestServer AppRestartDelay 5000

:: Logging with rotation (rotate at 1MB, keep old logs)
"%NSSM_PATH%" set WinBoatGuestServer AppStdout "%INSTALL_DIR%\guest_server.log"
"%NSSM_PATH%" set WinBoatGuestServer AppStderr "%INSTALL_DIR%\guest_server.log"
"%NSSM_PATH%" set WinBoatGuestServer AppRotateFiles 1
"%NSSM_PATH%" set WinBoatGuestServer AppRotateOnline 1
"%NSSM_PATH%" set WinBoatGuestServer AppRotateBytes 1048576

:: Add firewall rule for port 7148
netsh advfirewall firewall add rule name="Allow WinBoat API 7148" dir=in action=allow protocol=TCP localport=7148

:: Start the service
"%NSSM_PATH%" start WinBoatGuestServer

:: Startup Tasks
schtasks /create /tn "TimeSyncTask" /sc ONSTART /RL HIGHEST /tr "\"%TIME_SYNC_SCRIPT_PATH%\"" /RU SYSTEM