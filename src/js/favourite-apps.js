'use strict';

/**
 * Decides which installed apps appear in the drawer, and in what order:
 * exactly the favourites, in the order they are listed. Apps that are not
 * installed are skipped, so the list can be edited without breaking anything.
 */
class FavouriteApps {
    constructor(orderedIds) {
        this.orderedIds = orderedIds;
    }

    select(entries) {
        return entries
            .filter((entry) => this.rank(entry.id) !== -1)
            .sort((a, b) => this.rank(a.id) - this.rank(b.id));
    }

    rank(appId) {
        return this.orderedIds.indexOf(appId);
    }
}
