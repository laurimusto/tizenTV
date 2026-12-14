'use strict';

/** Date values in iCalendar files. */
class IcsDate {
    static isDateOnly(value) {
        return /^\d{8}$/.test(value);
    }

    /**
     * 20241224 (all-day), 20241224T100000Z (UTC) or 20241224T100000 (local).
     * Local times with a TZID are read in the TV's own time zone, which is right for a home calendar.
     */
    static parse(value) {
        const match = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/.exec((value || '').trim());
        if (!match) {
            return null;
        }
        const year = +match[1];
        const month = +match[2] - 1;
        const day = +match[3];
        if (match[4] === undefined) {
            return new Date(year, month, day);
        }
        if (match[7]) {
            return new Date(Date.UTC(year, month, day, +match[4], +match[5], +match[6]));
        }
        return new Date(year, month, day, +match[4], +match[5], +match[6]);
    }

    /** P1D, PT1H30M, P2W ... in milliseconds. */
    static durationMs(value) {
        const match = /^([+-])?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(value || '');
        if (!match) {
            return 0;
        }
        const seconds = ((+(match[2] || 0) * 7 + +(match[3] || 0)) * 24 * 3600)
            + +(match[4] || 0) * 3600 + +(match[5] || 0) * 60 + +(match[6] || 0);
        return (match[1] === '-' ? -1 : 1) * seconds * 1000;
    }
}

/** Reads the .ics text that Google Calendar, Outlook and iCloud publish into CalendarEvents. */
class IcsParser {
    parse(text) {
        const lines = text.replace(/\r?\n[ \t]/g, '').split(/\r?\n/);   // undo line folding first
        const events = [];
        let fields = null;
        let depth = 0;   // inside a VALARM or similar block of the current event
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            if (line === 'BEGIN:VEVENT') {
                fields = { exdates: [] };
                depth = 0;
            } else if (fields === null) {
                continue;
            } else if (line === 'END:VEVENT') {
                const event = IcsParser.toEvent(fields);
                if (event) {
                    events.push(event);
                }
                fields = null;
            } else if (line.indexOf('BEGIN:') === 0) {
                depth++;
            } else if (line.indexOf('END:') === 0) {
                depth--;
            } else if (depth === 0) {
                IcsParser.readProperty(line, fields);
            }
        }
        return events;
    }

    static readProperty(line, fields) {
        const colon = line.indexOf(':');
        if (colon < 0) {
            return;
        }
        const name = line.substring(0, colon).split(';')[0].toUpperCase();
        const value = line.substring(colon + 1);
        switch (name) {
            case 'UID': fields.uid = value; break;
            case 'SUMMARY': fields.title = IcsParser.unescape(value); break;
            case 'DESCRIPTION': fields.description = IcsParser.unescape(value); break;
            case 'DTSTART': fields.start = value; break;
            case 'DTEND': fields.end = value; break;
            case 'DURATION': fields.duration = value; break;
            case 'RRULE': fields.rule = value; break;
            case 'EXDATE': Array.prototype.push.apply(fields.exdates, value.split(',')); break;
            case 'RECURRENCE-ID': fields.recurrenceId = value; break;
            case 'STATUS': fields.status = value.toUpperCase(); break;
        }
    }

    static toEvent(fields) {
        const start = IcsDate.parse(fields.start);
        if (!start) {
            return null;
        }
        const allDay = IcsDate.isDateOnly(fields.start.trim());
        let end = fields.end ? IcsDate.parse(fields.end) : null;
        if (!end) {
            end = fields.duration ? new Date(start.getTime() + IcsDate.durationMs(fields.duration))
                : allDay ? DateText.addDays(start, 1) : start;
        }
        return new CalendarEvent({
            uid: fields.uid || '',
            title: fields.title || '(no title)',
            description: fields.description || '',
            start: start,
            end: end,
            allDay: allDay,
            rule: fields.rule ? RecurrenceRule.parse(fields.rule) : null,
            exdates: fields.exdates.map((value) => IcsDate.parse(value)).filter(Boolean).map((date) => date.getTime()),
            recurrenceId: fields.recurrenceId ? IcsDate.parse(fields.recurrenceId) : null,
            cancelled: fields.status === 'CANCELLED'
        });
    }

    static unescape(text) {
        return text.replace(/\\([\\;,nN])/g, (match, char) => (char === 'n' || char === 'N' ? ' ' : char));
    }
}

/** Downloads a calendar feed and turns it into a Calendar. */
class CalendarSource {
    constructor(http, url, parser) {
        this.http = http;
        this.url = url;
        this.parser = parser;
    }

    load(onLoaded, onError) {
        this.http.getText(this.url, (text) => {
            let calendar;
            try {
                calendar = new Calendar(this.parser.parse(text), new Date(Date.now() - DateText.DAY_MS));
            } catch (error) {
                onError(error);
                return;
            }
            onLoaded(calendar);
        }, onError);
    }
}
