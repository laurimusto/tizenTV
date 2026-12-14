'use strict';

/** Digital clock (HH:MM:SS) with the date underneath. Knows nothing about layout. */
class Clock {
    constructor(timeElement, dateElement) {
        this.timeElement = timeElement;
        this.dateElement = dateElement;
        this.lastDateText = '';
        this.timerId = null;
    }

    start() {
        this.tick();
    }

    stop() {
        clearTimeout(this.timerId);
        this.timerId = null;
    }

    tick() {
        const now = new Date();
        this.render(now);
        // Wake up right at the next full second, so the seconds never skip or lag.
        this.timerId = setTimeout(() => this.tick(), 1000 - now.getMilliseconds());
    }

    render(now) {
        this.timeElement.textContent =
            Clock.pad(now.getHours()) + ':' + Clock.pad(now.getMinutes()) + ':' + Clock.pad(now.getSeconds());

        // The date changes once a day: only touch the DOM when it does.
        const dateText = now.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
        if (dateText !== this.lastDateText) {
            this.dateElement.textContent = dateText;
            this.lastDateText = dateText;
        }
    }

    static pad(value) {
        return value < 10 ? '0' + value : String(value);
    }
}
