'use strict';

/**
 * An RRULE ("every second Tuesday", "every year on 3 May"): the subset calendars really use.
 * Supported: DAILY, WEEKLY, MONTHLY, YEARLY with INTERVAL, COUNT, UNTIL, BYDAY
 * (incl. "2MO", "-1FR"), BYMONTHDAY and BYMONTH. Anything else is shown once, at its start.
 */
class RecurrenceRule {
    constructor(freq, interval, count, until, byDay, byMonthDay, byMonth) {
        this.freq = freq;
        this.interval = interval;
        this.count = count;
        this.until = until;
        this.byDay = byDay;
        this.byMonthDay = byMonthDay;
        this.byMonth = byMonth;
    }

    static parse(text) {
        const parts = {};
        text.split(';').forEach((pair) => {
            const eq = pair.indexOf('=');
            if (eq > 0) {
                parts[pair.substring(0, eq).toUpperCase()] = pair.substring(eq + 1);
            }
        });
        return new RecurrenceRule(
            (parts.FREQ || '').toUpperCase(),
            Math.max(1, parseInt(parts.INTERVAL, 10) || 1),
            parseInt(parts.COUNT, 10) || 0,
            RecurrenceRule.parseUntil(parts.UNTIL),
            parts.BYDAY ? parts.BYDAY.split(',').map(RecurrenceRule.parseWeekday).filter(Boolean) : [],
            RecurrenceRule.numbers(parts.BYMONTHDAY),
            RecurrenceRule.numbers(parts.BYMONTH));
    }

    static parseUntil(text) {
        const until = text ? IcsDate.parse(text) : null;
        // A date-only UNTIL includes that whole day.
        return until && IcsDate.isDateOnly(text) ? new Date(DateText.addDays(until, 1).getTime() - 1) : until;
    }

    static numbers(text) {
        return text ? text.split(',').map((n) => parseInt(n, 10)).filter((n) => !isNaN(n) && n !== 0) : [];
    }

    static parseWeekday(text) {
        const match = /^([+-]?\d+)?(SU|MO|TU|WE|TH|FR|SA)$/.exec(text.trim().toUpperCase());
        if (!match) {
            return null;
        }
        return { ordinal: match[1] ? parseInt(match[1], 10) : 0, weekday: RecurrenceRule.WEEKDAYS.indexOf(match[2]) };
    }

    isSupported() {
        return RecurrenceRule.FREQUENCIES.indexOf(this.freq) !== -1;
    }

    /** Start times of the occurrences that begin in [from, to), for a series that begins at `first`. */
    starts(first, from, to) {
        const result = [];
        let emitted = 0;
        let period = this.count ? 0 : this.periodsBefore(first, from);
        for (let guard = 0; guard < RecurrenceRule.MAX_PERIODS; guard++, period++) {
            if (this.periodStart(first, period) >= to) {
                break;
            }
            const candidates = this.candidates(first, period);
            for (let i = 0; i < candidates.length; i++) {
                const date = candidates[i];
                if (date < first) {
                    continue;
                }
                if (this.until && date > this.until) {
                    return result;
                }
                emitted++;
                if (this.count && emitted > this.count) {
                    return result;
                }
                if (date >= from && date < to) {
                    result.push(date);
                }
            }
        }
        return result;
    }

    /** Whole periods that end before `from`: skipped without looking at them (only when COUNT does not need them). */
    periodsBefore(first, from) {
        const days = DateText.daysBetween(first, from);
        const months = (from.getFullYear() - first.getFullYear()) * 12 + from.getMonth() - first.getMonth();
        let periods = 0;
        switch (this.freq) {
            case 'DAILY': periods = Math.floor(days / this.interval); break;
            case 'WEEKLY': periods = Math.floor(days / (7 * this.interval)); break;
            case 'MONTHLY': periods = Math.floor(months / this.interval); break;
            case 'YEARLY': periods = Math.floor((from.getFullYear() - first.getFullYear()) / this.interval); break;
        }
        return Math.max(0, periods - 1);
    }

    periodStart(first, period) {
        const year = first.getFullYear();
        const month = first.getMonth();
        const step = period * this.interval;
        switch (this.freq) {
            case 'DAILY': return new Date(year, month, first.getDate() + step);
            case 'WEEKLY': return new Date(year, month, RecurrenceRule.mondayOf(first) + 7 * step);
            case 'MONTHLY': return new Date(year, month + step, 1);
            default: return new Date(year + step, 0, 1);
        }
    }

    candidates(first, period) {
        const year = first.getFullYear();
        const month = first.getMonth();
        const step = period * this.interval;
        switch (this.freq) {
            case 'DAILY':
                return [RecurrenceRule.at(year, month, first.getDate() + step, first)];
            case 'WEEKLY': {
                const monday = RecurrenceRule.mondayOf(first) + 7 * step;
                const weekdays = this.byDay.length ? this.byDay.map((day) => day.weekday) : [first.getDay()];
                return weekdays
                    .map((weekday) => RecurrenceRule.at(year, month, monday + (weekday + 6) % 7, first))
                    .sort(RecurrenceRule.byTime);
            }
            case 'MONTHLY': {
                const monthStart = new Date(year, month + step, 1);
                return this.daysOfMonth(monthStart.getFullYear(), monthStart.getMonth(), first);
            }
            default: {
                const months = this.byMonth.length ? this.byMonth.map((n) => n - 1) : [month];
                let dates = [];
                months.forEach((m) => {
                    dates = dates.concat(this.daysOfMonth(year + step, m, first));
                });
                return dates.sort(RecurrenceRule.byTime);
            }
        }
    }

    daysOfMonth(year, month, first) {
        const lastDay = new Date(year, month + 1, 0).getDate();
        let days;
        if (this.byDay.length) {
            days = [];
            this.byDay.forEach((day) => {
                days = days.concat(RecurrenceRule.weekdaysOfMonth(year, month, lastDay, day));
            });
        } else if (this.byMonthDay.length) {
            days = this.byMonthDay.map((n) => (n > 0 ? n : lastDay + n + 1));
        } else {
            days = [first.getDate()];   // e.g. no 31 February: that month is skipped, as the RFC says
        }
        return days
            .filter((n) => n >= 1 && n <= lastDay)
            .sort((a, b) => a - b)
            .map((n) => RecurrenceRule.at(year, month, n, first));
    }

    /** Every such weekday of the month, or only the nth one (negative counts from the end). */
    static weekdaysOfMonth(year, month, lastDay, day) {
        const firstWeekday = new Date(year, month, 1).getDay();
        const all = [];
        for (let n = 1 + (day.weekday - firstWeekday + 7) % 7; n <= lastDay; n += 7) {
            all.push(n);
        }
        if (day.ordinal === 0) {
            return all;
        }
        const pick = day.ordinal > 0 ? all[day.ordinal - 1] : all[all.length + day.ordinal];
        return pick ? [pick] : [];
    }

    static mondayOf(date) {
        return date.getDate() - (date.getDay() + 6) % 7;
    }

    static at(year, month, day, timeOf) {
        return new Date(year, month, day, timeOf.getHours(), timeOf.getMinutes(), timeOf.getSeconds());
    }

    static byTime(a, b) {
        return a - b;
    }
}

RecurrenceRule.WEEKDAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];   // index = Date.getDay()
RecurrenceRule.FREQUENCIES = ['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'];
RecurrenceRule.MAX_PERIODS = 5000;

/** One VEVENT: a single event, or the master of a repeating series. */
class CalendarEvent {
    constructor(fields) {
        this.uid = fields.uid;
        this.title = fields.title;
        this.description = fields.description;
        this.start = fields.start;
        this.end = fields.end;
        this.allDay = fields.allDay;
        this.rule = fields.rule;
        this.exdates = fields.exdates;            // start times (ms) the series skips
        this.recurrenceId = fields.recurrenceId;  // set when this event replaces one instance of a series
        this.cancelled = fields.cancelled;
    }

    isRepeating() {
        return this.rule !== null && this.rule.isSupported();
    }

    /** `replaced` holds "uid|time" of series instances that were moved, edited or cancelled separately. */
    occurrencesBetween(from, to, replaced) {
        if (!this.isRepeating()) {
            const single = new Occurrence(this, this.start);
            return single.overlaps(from, to) ? [single] : [];
        }
        const duration = this.end - this.start;
        return this.rule.starts(this.start, new Date(from.getTime() - duration), to)
            .filter((start) => this.exdates.indexOf(start.getTime()) === -1 && !replaced[this.uid + '|' + start.getTime()])
            .map((start) => new Occurrence(this, start))
            .filter((occurrence) => occurrence.overlaps(from, to));
    }
}

/** One concrete appearance of an event on the timeline. */
class Occurrence {
    constructor(event, start) {
        this.title = event.title;
        this.description = event.description;
        this.allDay = event.allDay;
        this.start = start;
        this.end = new Date(start.getTime() + (event.end - event.start));
    }

    overlaps(from, to) {
        return this.start < to && (this.end > from || this.start >= from);
    }

    isOngoing(now) {
        return this.start <= now && now < this.end;
    }
}

/** All events of one feed; answers "what happens between these two moments?". */
class Calendar {
    /** Single events that ended before `keepSince` are dropped at once, to save the TV's memory. */
    constructor(events, keepSince) {
        this.replaced = {};
        this.events = [];
        events.forEach((event) => {
            if (event.recurrenceId) {
                this.replaced[event.uid + '|' + event.recurrenceId.getTime()] = true;
            }
            if (!event.cancelled && (event.isRepeating() || event.end >= keepSince)) {
                this.events.push(event);
            }
        });
    }

    between(from, to) {
        const result = [];
        this.events.forEach((event) => {
            Array.prototype.push.apply(result, event.occurrencesBetween(from, to, this.replaced));
        });
        // Earliest first; on the same start, all-day items before timed ones.
        return result.sort((a, b) => (a.start - b.start) || (b.allDay - a.allDay));
    }
}
