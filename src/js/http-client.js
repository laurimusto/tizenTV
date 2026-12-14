'use strict';

/** The only class that goes to the network. Callback style: Chromium 56 has fetch, but no AbortController for timeouts. */
class HttpClient {
    constructor(timeoutMs) {
        this.timeoutMs = timeoutMs;
    }

    getText(url, onSuccess, onError) {
        const request = new XMLHttpRequest();
        request.open('GET', url);
        request.timeout = this.timeoutMs;
        request.onload = () => {
            if (request.status >= 200 && request.status < 300) {
                onSuccess(request.responseText);
            } else {
                onError(new Error('HTTP ' + request.status));
            }
        };
        request.onerror = () => onError(new Error('network error'));
        request.ontimeout = () => onError(new Error('timed out'));
        request.send();
    }

    getJson(url, onSuccess, onError) {
        this.getText(url, (text) => {
            let data;
            try {
                data = JSON.parse(text);
            } catch (error) {
                onError(error);
                return;
            }
            onSuccess(data);
        }, onError);
    }
}
