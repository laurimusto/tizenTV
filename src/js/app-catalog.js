'use strict';

/** One launchable TV app, independent of the Tizen API. */
class AppEntry {
    constructor(id, name, iconUrl) {
        this.id = id;
        this.name = name;
        this.iconUrl = iconUrl;
    }
}

/**
 * The only class that talks to tizen.application: lists installed apps and launches them.
 * Which apps to list, and in what order, is the selection's decision (e.g. FavouriteApps).
 * Without a Tizen runtime (e.g. a desktop browser) it reports no apps instead of crashing.
 */
class AppCatalog {
    constructor(tizenApi, selection) {
        this.tizen = tizenApi;
        this.selection = selection;
    }

    loadApps(onLoaded) {
        if (!this.tizen) {
            onLoaded([]);
            return;
        }
        this.tizen.application.getAppsInfo(
            (infos) => onLoaded(this.selection.select(infos
                .map((info) => new AppEntry(info.id, info.name, AppCatalog.toUrl(info.iconPath))))),
            (error) => {
                console.error('Could not list apps: ' + error.message);
                onLoaded([]);
            });
    }

    launch(app) {
        if (!this.tizen) {
            return;
        }
        this.tizen.application.launch(app.id, null,
            (error) => console.error('Could not launch ' + app.id + ': ' + error.message));
    }

    static toUrl(path) {
        if (!path) {
            return '';
        }
        return path.charAt(0) === '/' ? 'file://' + path : path;
    }
}
