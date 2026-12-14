# tizenTV

Custom home screen web app for a Samsung UE55NU7172U (2018, Tizen 4.0):
a clock, a travel-photo slideshow and a row of app buttons.

## Photos

Put travel photos (JPG or PNG) in `photos/`. The build center-crops each one to
1920x1080 so the TV never decodes more than it shows. `photos/` is not committed.

## Widgets

- **Weather** (top right): Open-Meteo, no account needed. Location is `App.WEATHER_LOCATION` in `src/js/app.js`.
- **Holidays** (under the date): Google's public Estonian holiday calendar.
- **Agenda** (left): your own calendar for the next 14 days. Put its private iCal address
  (Google Calendar → Settings → your calendar → "Secret address in iCal format") on one
  line in `calendar.url` in the project root. The file is git-ignored; the build copies the
  address into the package only. Without it the agenda stays hidden.
- **Number keys**: 1–9 on the remote open the app with that number in the drawer.

## Build and deploy (Git Bash)

```bash
./build.sh            # build and sign build/TvHome.wgt
./build.sh -Deploy    # ...then install and launch it on the TV
```

This needs the Samsung certificate profile `tv-home` (made with the VS Code Tizen
extension's Certificate Manager) and the TV in Developer Mode at `192.168.1.22`.

## Tizen 4.0 quirk: install failed[118012]

TVs on Tizen 4.0 and older reject packages until the certificate's device profile
is on the TV. `build.sh -Deploy` pushes it before every install, so a TV reset or
firmware update can't break deploys.
