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
 * Without a Tizen runtime (e.g. a desktop browser) it reports no apps instead of crashing.
 */
class AppCatalog {
    constructor(tizenApi) {
        this.tizen = tizenApi;
    }

    loadApps(onLoaded) {
        if (!this.tizen) {
            onLoaded([]);
            return;
        }
        const ownId = this.tizen.application.getCurrentApplication().appInfo.id;
        this.tizen.application.getAppsInfo(
            (infos) => onLoaded(infos
                .filter((info) => info.show && info.id !== ownId)
                .map((info) => new AppEntry(info.id, info.name, AppCatalog.toUrl(info.iconPath)))
                .sort((a, b) => a.name.localeCompare(b.name))),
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
