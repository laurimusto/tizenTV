# tizenTV

Custom home screen web app for a Samsung UE55NU7172U (2018, Tizen 4.0).

## Build, sign and deploy (PowerShell)

```powershell
$tools = "$env:USERPROFILE\.tizen-extension-platform\server\sdktools\data\tools"
$tz    = "$tools\tizen-core\tz.exe"
$sdb   = "$tools\sdb.exe"
$tv    = "192.168.1.22:26101"

# 1. Connect
& $sdb connect $tv

# 2. Package and sign with the active Samsung certificate profile (tv-home)
New-Item -ItemType Directory -Force build | Out-Null
Compress-Archive -Path src\* -DestinationPath build\unsigned.zip -Force
Move-Item build\unsigned.zip build\unsigned.wgt -Force
& $tz pack -t wgt -s tv-home `
    -p "$env:USERPROFILE\.tizen-extension-platform\server\sdktools\sdk-data\profile\profiles.xml" `
    -b build\unsigned.wgt -o build\TvHome.wgt

# 3. Install and launch
& $tz install -p build\TvHome.wgt -e $tv
& $sdb -s $tv shell 0 execute TvHome0001.TvHome
```

## Tizen 4.0 quirk: install failed[118012]

TVs on Tizen 4.0 and older need the certificate's device profile on the TV before
they accept a package. Push it once, and again after a TV reset or firmware update:

```bash
MSYS_NO_PATHCONV=1 sdb -s 192.168.1.22:26101 push \
  "$HOME/SamsungCertificate/tv-home/device-profile.xml" \
  /home/owner/share/tmp/sdk_tools/device-profile.xml
```
