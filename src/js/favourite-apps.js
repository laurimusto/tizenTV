'use strict';

/**
 * One drawer slot. iconUrl is optional: set it when the app's own icon is
 * unusable (YouTube ships the generic Tizen pinwheel), and a bundled one is shown instead.
 */
class FavouriteApp {
    constructor(id, iconUrl) {
        this.id = id;
        this.iconUrl = iconUrl || '';
    }

    decorate(entry) {
        return this.iconUrl ? new AppEntry(entry.id, entry.name, this.iconUrl) : entry;
    }
}

/**
 * Decides which installed apps appear in the drawer, and in what order:
 * exactly the favourites, in the order they are listed. Apps that are not
 * installed are skipped, so the list can be edited without breaking anything.
 */
class FavouriteApps {
    constructor(favourites) {
        this.favourites = favourites;
    }

    select(entries) {
        return entries
            .filter((entry) => this.rank(entry.id) !== -1)
            .sort((a, b) => this.rank(a.id) - this.rank(b.id))
            .map((entry) => this.favourites[this.rank(entry.id)].decorate(entry));
    }

    rank(appId) {
        for (let i = 0; i < this.favourites.length; i++) {
            if (this.favourites[i].id === appId) {
                return i;
            }
        }
        return -1;
    }
}
