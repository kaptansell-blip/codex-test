@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Aski
echo.
echo  Aski baslatiliyor...
echo.
echo "%~dp0" | find /i "OneDrive" >nul
if not errorlevel 1 (
  echo  UYARI: Proje OneDrive klasorunde. Uygulama burada calismaz.
  echo  ZIP dosyasini C:\Projeler gibi OneDrive disinda bir klasore cikarip oradan calistir.
  pause
  exit /b 1
)
where node >nul 2>nul
if errorlevel 1 (
  echo  Node.js bulunamadi. https://nodejs.org adresinden LTS surumunu kurup bilgisayari yeniden baslat.
  pause
  exit /b 1
)
echo  Paketler kontrol ediliyor. Ilk seferde birkac dakika surebilir, pencereyi kapatma...
call npm install --no-fund --no-audit
if errorlevel 1 (
  echo.
  echo  Paketler yuklenemedi. Bu pencerenin fotografini cekip gonder.
  pause
  exit /b 1
)
findstr /b "FASHN_API_KEY=" .env.local >nul 2>nul
if not errorlevel 1 goto anahtar_tamam
echo.
echo  Gercek manken icin FASHN API anahtari gerekiyor.
echo  Anahtari kopyala, bu pencereye sag tikla (yapistirir) ve Enter'a bas.
echo  Simdilik istemiyorsan sadece Enter'a bas.
set "FASHN_KEY="
set /p "FASHN_KEY=  Anahtar: "
if "%FASHN_KEY%"=="" goto anahtar_tamam
>>.env.local echo FASHN_API_KEY=%FASHN_KEY%
echo  Anahtar bu bilgisayara kaydedildi (.env.local). Kimseyle paylasma.
:anahtar_tamam
findstr /b "ANTHROPIC_API_KEY=" .env.local >nul 2>nul
if not errorlevel 1 goto tanima_tamam
if exist .tanima-soruldu goto tanima_tamam
echo.
echo  (Istege bagli) Kiyafet turunu fotograftan otomatik tanimak icin Claude API anahtari.
echo  console.anthropic.com - API Keys bolumunden alinir. Renk tahmini anahtarsiz da calisir.
echo  Istemiyorsan sadece Enter'a bas; bir daha sorulmaz.
set "CLAUDE_KEY="
set /p "CLAUDE_KEY=  Claude anahtari: "
if "%CLAUDE_KEY%"=="" (
  >.tanima-soruldu echo sorma
  goto tanima_tamam
)
>>.env.local echo ANTHROPIC_API_KEY=%CLAUDE_KEY%
echo  Claude anahtari bu bilgisayara kaydedildi (.env.local). Kimseyle paylasma.
:tanima_tamam
echo.
echo  Birazdan bir QR kod cikacak. iPhone Kamera uygulamasiyla okut.
echo  Bilgisayar ve telefon farkli aglarda da olabilir (tunel modu).
echo  Kapatmak icin bu pencereyi kapatman yeterli.
echo.
call npx expo start --tunnel
pause
