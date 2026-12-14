'use strict';

/**
 * Decides which installed apps belong in the drawer: "normal" apps such as Netflix
 * or Spotify, not system screens such as network settings.
 *
 * Apps installed from the Samsung store have Tizen IDs like "RN1MCdNq8t.Netflix"
 * (a 10-character package ID, a dot and a name); system apps use "org.tizen.*" or
 * "com.samsung.*". The extra and excluded lists handle the exceptions.
 */
class AppFilter {
    constructor(extraIds, excludedIds) {
        this.extraIds = extraIds;
        this.excludedIds = excludedIds;
    }

    accepts(appId, isVisible) {
        if (!isVisible || this.excludedIds.indexOf(appId) !== -1) {
            return false;
        }
        return this.extraIds.indexOf(appId) !== -1 || AppFilter.STORE_APP_ID.test(appId);
    }
}

AppFilter.STORE_APP_ID = /^[A-Za-z0-9]{10}\.[A-Za-z0-9_]+$/;
