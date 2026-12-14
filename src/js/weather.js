'use strict';

/** WMO weather codes (as used by Open-Meteo) to a label and a bundled icon. */
class WeatherCode {
    static describe(code, isDay) {
        const entry = WeatherCode.TABLE[code] || ['', 'cloudy', 'cloudy'];
        return { label: entry[0], icon: 'img/weather/' + (isDay ? entry[1] : entry[2]) + '.svg' };
    }
}

// code: [label, day icon, night icon]
WeatherCode.TABLE = {
    0: ['Clear', 'clear-day', 'clear-night'],
    1: ['Mostly clear', 'partly-day', 'partly-night'],
    2: ['Partly cloudy', 'partly-day', 'partly-night'],
    3: ['Cloudy', 'cloudy', 'cloudy'],
    45: ['Fog', 'fog', 'fog'],
    48: ['Freezing fog', 'fog', 'fog'],
    51: ['Light drizzle', 'rain', 'rain'],
    53: ['Drizzle', 'rain', 'rain'],
    55: ['Heavy drizzle', 'rain', 'rain'],
    56: ['Freezing drizzle', 'rain', 'rain'],
    57: ['Freezing drizzle', 'rain', 'rain'],
    61: ['Light rain', 'rain', 'rain'],
    63: ['Rain', 'rain', 'rain'],
    65: ['Heavy rain', 'rain', 'rain'],
    66: ['Freezing rain', 'rain', 'rain'],
    67: ['Freezing rain', 'rain', 'rain'],
    71: ['Light snow', 'snow', 'snow'],
    73: ['Snow', 'snow', 'snow'],
    75: ['Heavy snow', 'snow', 'snow'],
    77: ['Snow grains', 'snow', 'snow'],
    80: ['Light showers', 'rain', 'rain'],
    81: ['Showers', 'rain', 'rain'],
    82: ['Heavy showers', 'rain', 'rain'],
    85: ['Snow showers', 'snow', 'snow'],
    86: ['Heavy snow showers', 'snow', 'snow'],
    95: ['Thunderstorm', 'thunder', 'thunder'],
    96: ['Thunderstorm, hail', 'thunder', 'thunder'],
    99: ['Thunderstorm, hail', 'thunder', 'thunder']
};

class WeatherReading {
    constructor(time, temperature, code, isDay) {
        this.time = time;
        this.temperature = temperature;
        this.code = code;
        this.isDay = isDay;
    }
}

/** Current conditions plus the next hours. */
class Forecast {
    constructor(current, hours) {
        this.current = current;
        this.hours = hours;
    }

    static fromOpenMeteo(data) {
        const now = data.current;
        const hourly = data.hourly;
        return new Forecast(
            new WeatherReading(Forecast.parseLocal(now.time), now.temperature_2m, now.weather_code, now.is_day === 1),
            hourly.time.map((time, i) => new WeatherReading(
                Forecast.parseLocal(time), hourly.temperature_2m[i], hourly.weather_code[i], hourly.is_day[i] === 1)));
    }

    /** "2026-12-14T20:00" in the location's time zone, which is also the TV's. */
    static parseLocal(text) {
        const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(text);
        return match ? new Date(+match[1], +match[2] - 1, +match[3], +match[4], +match[5]) : new Date(NaN);
    }

    /** `count` readings after `now`, `step` hours apart. */
    upcoming(now, count, step) {
        return this.hours
            .filter((reading) => reading.time > now)
            .filter((reading, i) => i % step === step - 1)
            .slice(0, count);
    }
}

/** Open-Meteo: free, no account or API key. */
class WeatherSource {
    constructor(http, location) {
        this.http = http;
        this.location = location;
    }

    load(onLoaded, onError) {
        this.http.getJson(this.url(), (data) => {
            let forecast;
            try {
                forecast = Forecast.fromOpenMeteo(data);
            } catch (error) {
                onError(error);
                return;
            }
            onLoaded(forecast);
        }, onError);
    }

    url() {
        const fields = 'temperature_2m,weather_code,is_day';
        return 'https://api.open-meteo.com/v1/forecast'
            + '?latitude=' + this.location.latitude
            + '&longitude=' + this.location.longitude
            + '&current=' + fields + '&hourly=' + fields
            + '&forecast_hours=' + WeatherSource.HOURS + '&timezone=auto';
    }
}

WeatherSource.HOURS = 16;

/** Top-right corner: icon and temperature now, then a strip of the coming hours. */
class WeatherPanel extends Panel {
    constructor(element, placeName) {
        super(element);
        this.placeName = placeName;
    }

    render(forecast, now) {
        const current = WeatherCode.describe(forecast.current.code, forecast.current.isDay);
        const view = {
            icon: current.icon,
            temperature: WeatherPanel.degrees(forecast.current.temperature),
            label: (current.label ? current.label + ' · ' : '') + this.placeName,
            hours: forecast.upcoming(now, WeatherPanel.HOUR_COUNT, WeatherPanel.HOUR_STEP).map((reading) => ({
                time: DateText.time(reading.time),
                icon: WeatherCode.describe(reading.code, reading.isDay).icon,
                temperature: WeatherPanel.degrees(reading.temperature)
            }))
        };
        this.update(view, (element) => WeatherPanel.draw(element, view));
    }

    static draw(element, view) {
        const top = Dom.el('div', 'weather-now');
        top.appendChild(Dom.image('weather-icon-large', view.icon));
        top.appendChild(Dom.el('div', 'weather-temp', view.temperature));
        element.appendChild(top);
        element.appendChild(Dom.el('div', 'weather-label', view.label));

        const strip = Dom.el('div', 'weather-hours');
        view.hours.forEach((hour) => {
            const cell = Dom.el('div', 'weather-hour');
            cell.appendChild(Dom.el('div', 'weather-hour-time', hour.time));
            cell.appendChild(Dom.image('weather-icon-small', hour.icon));
            cell.appendChild(Dom.el('div', 'weather-hour-temp', hour.temperature));
            strip.appendChild(cell);
        });
        element.appendChild(strip);
    }

    static degrees(value) {
        const rounded = Math.round(value);
        return (rounded === 0 ? 0 : rounded) + '°';   // never "-0°"
    }
}

WeatherPanel.HOUR_COUNT = 6;
WeatherPanel.HOUR_STEP = 2;
