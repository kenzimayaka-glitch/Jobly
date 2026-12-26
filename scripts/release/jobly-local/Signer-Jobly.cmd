@echo off
setlocal EnableExtensions DisableDelayedExpansion
set "JAVA_TOOL_OPTIONS="
set "_JAVA_OPTIONS="
set "JDK_JAVA_OPTIONS="
set "CLASSPATH="
set "JAVA_BIN="
if defined JAVA_HOME if exist "%JAVA_HOME%\bin\java.exe" set "JAVA_BIN=%JAVA_HOME%\bin\java.exe"
if not defined JAVA_BIN if exist "%ProgramFiles%\Android\Android Studio\jbr\bin\java.exe" set "JAVA_BIN=%ProgramFiles%\Android\Android Studio\jbr\bin\java.exe"
if not defined JAVA_BIN for %%J in (java.exe) do set "JAVA_BIN=%%~$PATH:J"
if not defined JAVA_BIN goto missingjava
if not exist "%~dp0JoblySign.class" goto incomplete
if not exist "%~dp0apksig.jar" goto incomplete
if not exist "%~dp0Jobly-unsigned.apk" goto incomplete
"%JAVA_BIN%" -cp "%~dp0.;%~dp0apksig.jar" JoblySign
if errorlevel 1 goto failed
pause
exit /b 0
:missingjava
echo Java introuvable. Installez un JDK 17 ou plus recent et configurez JAVA_HOME ou PATH.
goto failure
:incomplete
echo Dossier incomplet. Extrayez tous les fichiers du ZIP dans le meme dossier.
goto failure
:failed
echo En cas d'erreur de version Java, utilisez un JDK 17 ou plus recent.
:failure
pause
exit /b 1
