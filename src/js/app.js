'use strict';

/** Composition root: builds the home screen's parts and routes remote-control keys to them. */
class App {
    constructor(doc, tizenApi) {
        this.doc = doc;
        this.tizen = tizenApi;
        this.clock = new Clock(doc.getElementById('clock-time'), doc.getElementById('clock-date'));
        this.slideshow = new PhotoSlideshow(
            [doc.getElementById('photo-a'), doc.getElementById('photo-b')], PHOTO_LIST, App.PHOTO_INTERVAL_MS);
        this.catalog = new AppCatalog(tizenApi, new FavouriteApps(App.FAVOURITES));
        this.drawer = new AppDrawer(doc.getElementById('drawer'), doc.getElementById('drawer-track'), this.catalog);
    }

    start() {
        this.clock.start();
        this.slideshow.start();
        this.catalog.loadApps((apps) => this.drawer.show(apps));
        this.doc.addEventListener('keydown', (event) => this.onKey(event));
    }

    onKey(event) {
        if (this.drawer.handleKey(event.keyCode)) {
            event.preventDefault();
        } else if (event.keyCode === App.KEY_RETURN && this.tizen) {
            this.tizen.application.getCurrentApplication().exit();
        }
    }
}

App.PHOTO_INTERVAL_MS = 30000;
App.KEY_RETURN = 10009;

// Drawer contents, left to right. Find more IDs with: sdb shell 0 vd_applist (app_tizen_id).
// The optional second argument replaces an app's own icon with a bundled one.
App.FAVOURITES = [
    new FavouriteApp('9Ur5IzDKqV.TizenYouTube', 'img/youtube.svg'),  // YouTube (ships a Tizen placeholder icon)
    new FavouriteApp('RN1MCdNq8t.Netflix'),                         // Netflix
    new FavouriteApp('IdbUNdngsW.Go3Eesti'),                        // Go3 Eesti
    new FavouriteApp('gXKSlduuGG.elisa'),                           // Elisa Elamus
    new FavouriteApp('kOTCOrJYmv.Jupiter')                          // Jupiter
];

window.addEventListener('load', () => {
    new App(document, window.tizen || null).start();
});
