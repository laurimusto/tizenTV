'use strict';

/**
 * By default the TV keeps keys like 0-9 for itself (channel change). Registering them
 * sends them to this app instead, as normal keydown events.
 */
class RemoteKeys {
    constructor(tizenApi) {
        this.input = tizenApi && tizenApi.tvinputdevice ? tizenApi.tvinputdevice : null;
    }

    register(keyNames) {
        if (!this.input) {
            return;
        }
        try {
            this.input.registerKeyBatch(keyNames, null, () => this.registerOneByOne(keyNames));
        } catch (error) {
            this.registerOneByOne(keyNames);
        }
    }

    registerOneByOne(keyNames) {
        keyNames.forEach((name) => {
            try {
                this.input.registerKey(name);
            } catch (error) {
                console.warn('Cannot use key ' + name + ': ' + error.message);
            }
        });
    }
}
