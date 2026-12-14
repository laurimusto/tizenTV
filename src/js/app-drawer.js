'use strict';

/** A row of app buttons. Left/right moves the focus, OK opens the focused app. */
class AppDrawer {
    constructor(viewport, track, catalog) {
        this.viewport = viewport;
        this.track = track;
        this.catalog = catalog;
        this.apps = [];
        this.buttons = [];
        this.focusIndex = 0;
    }

    show(apps) {
        this.apps = apps;
        this.buttons = apps.map((app) => AppDrawer.createButton(app));

        // One DOM insert for all buttons instead of one reflow per button.
        const fragment = document.createDocumentFragment();
        this.buttons.forEach((button) => fragment.appendChild(button));
        this.track.appendChild(fragment);
        this.setFocus(0);
    }

    /** Returns true when the key was used, so the caller knows not to handle it too. */
    handleKey(keyCode) {
        switch (keyCode) {
            case AppDrawer.KEY_LEFT:
                this.setFocus(this.focusIndex - 1);
                return true;
            case AppDrawer.KEY_RIGHT:
                this.setFocus(this.focusIndex + 1);
                return true;
            case AppDrawer.KEY_ENTER:
                if (this.apps.length > 0) {
                    this.catalog.launch(this.apps[this.focusIndex]);
                }
                return true;
            default:
                return false;
        }
    }

    setFocus(index) {
        if (this.buttons.length === 0) {
            return;
        }
        const next = Math.max(0, Math.min(index, this.buttons.length - 1));
        this.buttons[this.focusIndex].classList.remove('focused');
        this.buttons[next].classList.add('focused');
        this.focusIndex = next;
        this.scrollToFocused();
    }

    /** Slides the track (GPU transform, no re-layout) so the focused button stays centred. */
    scrollToFocused() {
        const button = this.buttons[this.focusIndex];
        const maxOffset = Math.max(0, this.track.scrollWidth - this.viewport.clientWidth);
        const centred = button.offsetLeft + button.offsetWidth / 2 - this.viewport.clientWidth / 2;
        const offset = Math.max(0, Math.min(centred, maxOffset));
        this.track.style.transform = 'translateX(' + (-offset) + 'px)';
    }

    static createButton(app) {
        const button = document.createElement('div');
        button.className = 'app-button';

        const icon = document.createElement('img');
        icon.className = 'app-icon';
        icon.onerror = () => icon.parentNode.replaceChild(AppDrawer.createLetterIcon(app.name), icon);
        icon.src = app.iconUrl;

        const label = document.createElement('div');
        label.className = 'app-name';
        label.textContent = app.name;

        button.appendChild(app.iconUrl ? icon : AppDrawer.createLetterIcon(app.name));
        button.appendChild(label);
        return button;
    }

    static createLetterIcon(name) {
        const letter = document.createElement('div');
        letter.className = 'app-icon app-letter';
        letter.textContent = name.charAt(0).toUpperCase();
        return letter;
    }
}

AppDrawer.KEY_LEFT = 37;
AppDrawer.KEY_RIGHT = 39;
AppDrawer.KEY_ENTER = 13;
