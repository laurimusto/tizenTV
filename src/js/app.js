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
        this.remoteKeys = new RemoteKeys(tizenApi);
        this.widgets = this.createWidgets(new HttpClient(App.HTTP_TIMEOUT_MS), new IcsParser());
    }

    createWidgets(http, parser) {
        const widgets = [
            new LiveWidget(new WeatherSource(http, App.WEATHER_LOCATION),
                new WeatherPanel(this.doc.getElementById('weather'), App.WEATHER_LOCATION.name),
                App.WEATHER_REFRESH_MS, App.MINUTE_MS),
            new LiveWidget(new CalendarSource(http, App.HOLIDAY_CALENDAR_URL, parser),
                new HolidayPanel(this.doc.getElementById('holidays'), App.isDayOff, App.HOLIDAY_LOOKAHEAD_DAYS),
                App.HOLIDAY_REFRESH_MS, App.MINUTE_MS)
        ];
        // Your own calendar appears once calendar.url exists and the app is rebuilt.
        if (CALENDAR_URL) {
            widgets.push(new LiveWidget(new CalendarSource(http, CALENDAR_URL, parser),
                new AgendaPanel(this.doc.getElementById('agenda'), App.AGENDA_DAYS, App.AGENDA_ROWS),
                App.AGENDA_REFRESH_MS, App.AGENDA_RENDER_MS));
        }
        return widgets;
    }

    start() {
        this.clock.start();
        this.slideshow.start();
        this.catalog.loadApps((apps) => this.drawer.show(apps));
        this.remoteKeys.register(App.NUMBER_KEYS);
        this.widgets.forEach((widget) => widget.start());
        this.doc.addEventListener('keydown', (event) => this.onKey(event));
        // Back from Netflix etc.: catch up on anything that went stale while we were hidden.
        this.doc.addEventListener('visibilitychange', () => {
            if (!this.doc.hidden) {
                this.widgets.forEach((widget) => widget.wake());
            }
        });
    }

    /** The holiday feed marks days off as "Public holiday"; flag days and the like are "Observance". */
    static isDayOff(item) {
        return item.description.indexOf('Public holiday') === 0;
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
App.NUMBER_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

App.MINUTE_MS = 60 * 1000;
App.HTTP_TIMEOUT_MS = 20 * 1000;

App.WEATHER_LOCATION = { name: 'Tallinn', latitude: 59.437, longitude: 24.7536 };
App.WEATHER_REFRESH_MS = 30 * App.MINUTE_MS;

// Google's public Estonian holiday calendar (English names; "et.ee" gives Estonian ones).
App.HOLIDAY_CALENDAR_URL =
    'https://calendar.google.com/calendar/ical/en.ee%23holiday%40group.v.calendar.google.com/public/basic.ics';
App.HOLIDAY_REFRESH_MS = 12 * 60 * App.MINUTE_MS;
App.HOLIDAY_LOOKAHEAD_DAYS = 120;

App.AGENDA_DAYS = 14;
App.AGENDA_ROWS = 7;
App.AGENDA_REFRESH_MS = 15 * App.MINUTE_MS;
App.AGENDA_RENDER_MS = 30 * 1000;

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
