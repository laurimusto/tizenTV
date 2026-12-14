'use strict';

/** "Coming up": the next events from your own calendar, grouped by day. */
class AgendaPanel extends Panel {
    constructor(element, days, maxRows) {
        super(element);
        this.days = days;
        this.maxRows = maxRows;
    }

    render(calendar, now) {
        const until = DateText.addDays(DateText.startOfDay(now), this.days);
        const rows = calendar.between(now, until).slice(0, this.maxRows).map((item) => ({
            day: DateText.dayLabel(item.start < now ? now : item.start, now),
            time: AgendaPanel.timeText(item, now),
            state: AgendaPanel.state(item, now),
            title: item.title
        }));
        this.update(rows, (element) => this.draw(element, rows));
    }

    draw(element, rows) {
        element.appendChild(Dom.el('div', 'panel-title', 'Coming up'));
        if (rows.length === 0) {
            element.appendChild(Dom.el('div', 'agenda-empty', 'Nothing planned for the next ' + this.days + ' days'));
            return;
        }
        let day = '';
        rows.forEach((row) => {
            if (row.day !== day) {
                day = row.day;
                element.appendChild(Dom.el('div', 'agenda-day', day));
            }
            const line = Dom.el('div', 'agenda-row ' + row.state);
            line.appendChild(Dom.el('span', 'agenda-time', row.time));
            line.appendChild(Dom.el('span', 'agenda-title', row.title));
            element.appendChild(line);
        });
    }

    static timeText(item, now) {
        if (item.allDay) {
            return 'All day';
        }
        return item.isOngoing(now) ? 'Now' : DateText.time(item.start);
    }

    /** "now" while it runs, "soon" within the hour: these are the ones that need doing. */
    static state(item, now) {
        if (item.allDay) {
            return '';
        }
        if (item.isOngoing(now)) {
            return 'now';
        }
        return item.start - now <= AgendaPanel.SOON_MS ? 'soon' : '';
    }
}

AgendaPanel.SOON_MS = 60 * 60 * 1000;

/** Today's holiday or flag day, and the next public holiday (day off). */
class HolidayPanel extends Panel {
    /** isDayOff tells public holidays apart from observances, which the feed also lists. */
    constructor(element, isDayOff, lookaheadDays) {
        super(element);
        this.isDayOff = isDayOff;
        this.lookaheadDays = lookaheadDays;
    }

    render(calendar, now) {
        const today = DateText.startOfDay(now);
        const tomorrow = DateText.addDays(today, 1);
        const todays = HolidayPanel.uniqueTitles(calendar.between(today, tomorrow));
        const next = calendar.between(tomorrow, DateText.addDays(today, this.lookaheadDays)).filter(this.isDayOff)[0];

        const lines = [];
        if (todays.length > 0) {
            lines.push({ state: 'today', text: 'Today: ' + todays.join(' · ') });
        }
        if (next) {
            lines.push({ state: '', text: 'Next holiday: ' + next.title + ' · ' + HolidayPanel.when(next.start, now) });
        }
        if (lines.length === 0) {
            this.hide();
            return;
        }
        this.update(lines, (element) => lines.forEach((line) =>
            element.appendChild(Dom.el('div', 'holiday-line ' + line.state, line.text))));
    }

    static when(date, now) {
        const days = DateText.daysBetween(now, date);
        return days === 1 ? 'tomorrow' : DateText.shortDate(date) + ' (in ' + days + ' days)';
    }

    static uniqueTitles(items) {
        const titles = [];
        items.forEach((item) => {
            if (titles.indexOf(item.title) === -1) {
                titles.push(item.title);
            }
        });
        return titles;
    }
}
