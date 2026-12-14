'use strict';

/**
 * Cross-fades through photos using two stacked layers: the hidden layer gets the
 * next photo, then the layers swap opacity. Opacity fades are cheap on the TV's GPU.
 */
class PhotoSlideshow {
    constructor(layers, photoUrls, intervalMs) {
        this.layers = layers;
        this.photoUrls = PhotoSlideshow.shuffle(photoUrls);
        this.intervalMs = intervalMs;
        this.index = -1;
        this.frontLayer = 0;
        this.timerId = null;
    }

    start() {
        if (this.photoUrls.length > 0) {
            this.showNext();
        }
        // No photos: the CSS gradient behind the layers stays visible.
    }

    stop() {
        clearTimeout(this.timerId);
        this.timerId = null;
    }

    showNext() {
        this.index = (this.index + 1) % this.photoUrls.length;
        const url = this.photoUrls[this.index];

        // Decode the photo off-screen first, so the fade never shows a half-loaded image.
        const preloader = new Image();
        preloader.onload = () => this.reveal(url);
        preloader.onerror = () => this.scheduleNext();
        preloader.src = url;
    }

    reveal(url) {
        const backLayer = 1 - this.frontLayer;
        this.layers[backLayer].style.backgroundImage = 'url("' + url + '")';
        this.layers[backLayer].classList.add('visible');
        this.layers[this.frontLayer].classList.remove('visible');
        this.frontLayer = backLayer;
        this.scheduleNext();
    }

    scheduleNext() {
        if (this.photoUrls.length > 1) {
            this.timerId = setTimeout(() => this.showNext(), this.intervalMs);
        }
    }

    static shuffle(items) {
        const copy = items.slice();
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const temp = copy[i];
            copy[i] = copy[j];
            copy[j] = temp;
        }
        return copy;
    }
}
