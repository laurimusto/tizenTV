'use strict';

/** Composition root: builds the home screen's parts and routes remote-control keys to them. */
class App {
    constructor(doc, tizenApi) {
        this.doc = doc;
        this.tizen = tizenApi;
        this.clock = new Clock(doc.getElementById('clock-time'), doc.getElementById('clock-date'));
        this.slideshow = new PhotoSlideshow(
            [doc.getElementById('photo-a'), doc.getElementById('photo-b')], PHOTO_LIST, App.PHOTO_INTERVAL_MS);
        this.catalog = new AppCatalog(tizenApi, new FavouriteApps(App.FAVOURITE_APP_IDS));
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
App.FAVOURITE_APP_IDS = [
    '9Ur5IzDKqV.TizenYouTube',  // YouTube
    'RN1MCdNq8t.Netflix',       // Netflix
    'IdbUNdngsW.Go3Eesti',      // Go3 Eesti
    'gXKSlduuGG.elisa',         // Elisa Elamus
    'kOTCOrJYmv.Jupiter'        // Jupiter
];

window.addEventListener('load', () => {
    new App(document, window.tizen || null).start();
});
