# tizenTV

Custom home screen web app for a Samsung UE55NU7172U (2018, Tizen 4.0):
a clock, a travel-photo slideshow and a row of app buttons.

## Photos

Put travel photos (JPG or PNG) in `photos/`. The build center-crops each one to
1920x1080 so the TV never decodes more than it shows. `photos/` is not committed.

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
