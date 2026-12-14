'use strict';

/** Hello-world entry point: proves the build, sign and deploy toolchain works. */
class App {
    constructor(root) {
        this.root = root;
        this.KEY_RETURN = 10009;
    }

    start() {
        this.root.textContent = 'Hello, TV';
        document.addEventListener('keydown', (event) => this.onKey(event));
    }

    onKey(event) {
        if (event.keyCode === this.KEY_RETURN) {
            tizen.application.getCurrentApplication().exit();
        }
    }
}

window.addEventListener('load', () => {
    new App(document.getElementById('app')).start();
});
