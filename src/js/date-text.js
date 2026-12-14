'use strict';

/** Date arithmetic and wording shared by the widgets. All in the TV's local time. */
class DateText {
    static pad(number) {
        return (number < 10 ? '0' : '') + number;
    }

    static time(date) {
        return DateText.pad(date.getHours()) + ':' + DateText.pad(date.getMinutes());
    }

    static startOfDay(date) {
        return new Date(date.getFullYear(), date.getMonth(), date.getDate());
    }

    /** Calendar-day arithmetic: keeps the time of day across daylight-saving changes. */
    static addDays(date, days) {
        return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days,
            date.getHours(), date.getMinutes(), date.getSeconds());
    }

    static daysBetween(from, to) {
        return Math.round((DateText.startOfDay(to) - DateText.startOfDay(from)) / DateText.DAY_MS);
    }

    static dayLabel(date, now) {
        const days = DateText.daysBetween(now, date);
        if (days === 0) {
            return 'Today';
        }
        if (days === 1) {
            return 'Tomorrow';
        }
        return date.toLocaleDateString(DateText.LOCALE, { weekday: 'long', day: 'numeric', month: 'long' });
    }

    static shortDate(date) {
        return date.toLocaleDateString(DateText.LOCALE, { weekday: 'short', day: 'numeric', month: 'short' });
    }
}

DateText.DAY_MS = 24 * 60 * 60 * 1000;
DateText.LOCALE = 'en-GB';   // the widgets' words are English, so their dates are too (the TV itself is set to Estonian)
