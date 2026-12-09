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
if not exist node_modules (
  echo  Ilk calistirma: paketler yukleniyor. Birkac dakika surebilir, pencereyi kapatma...
  echo.
  call npm install
  if errorlevel 1 (
    echo.
    echo  Paketler yuklenemedi. Bu pencerenin fotografini cekip gonder.
    pause
    exit /b 1
  )
)
echo.
echo  Birazdan bir QR kod cikacak. iPhone Kamera uygulamasiyla okut.
echo  Bilgisayar ve telefon farkli aglarda da olabilir (tunel modu).
echo  Kapatmak icin bu pencereyi kapatman yeterli.
echo.
call npx expo start --tunnel
pause
