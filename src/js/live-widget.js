'use strict';

/**
 * Keeps one panel fed from one source: downloads every `refreshMs` (sooner after a failure)
 * and redraws every `renderMs`, so "in 10 minutes" or "Now" stay true between downloads.
 * A source has load(onLoaded, onError); a panel has render(data, now).
 */
class LiveWidget {
    constructor(source, panel, refreshMs, renderMs) {
        this.source = source;
        this.panel = panel;
        this.refreshMs = refreshMs;
        this.renderMs = renderMs;
        this.data = null;
        this.loadedAt = 0;
        this.loading = false;
        this.fetchTimer = 0;
    }

    start() {
        this.fetch();
        setInterval(() => this.render(), this.renderMs);
    }

    /** The home screen is visible again: timers were frozen while another app was in front. */
    wake() {
        if (Date.now() - this.loadedAt >= this.refreshMs) {
            this.fetch();
        } else {
            this.render();
        }
    }

    fetch() {
        if (this.loading) {
            return;
        }
        this.loading = true;
        clearTimeout(this.fetchTimer);
        this.source.load((data) => {
            this.loading = false;
            this.data = data;
            this.loadedAt = Date.now();
            this.render();
            this.schedule(this.refreshMs);
        }, (error) => {
            this.loading = false;
            console.warn('Widget update failed: ' + error.message);
            this.schedule(LiveWidget.RETRY_MS);
        });
    }

    schedule(delayMs) {
        clearTimeout(this.fetchTimer);
        this.fetchTimer = setTimeout(() => this.fetch(), delayMs);
    }

    render() {
        if (this.data) {
            this.panel.render(this.data, new Date());
        }
    }
}

LiveWidget.RETRY_MS = 2 * 60 * 1000;
