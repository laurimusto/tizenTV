'use strict';

/** Tiny DOM helpers. Text always goes through textContent, so feed data can never inject HTML. */
class Dom {
    static el(tag, className, text) {
        const node = document.createElement(tag);
        if (className) {
            node.className = className;
        }
        if (text !== undefined) {
            node.textContent = text;
        }
        return node;
    }

    static image(className, src) {
        const node = Dom.el('img', className);
        node.src = src;
        return node;
    }

    static clear(node) {
        while (node.firstChild) {
            node.removeChild(node.firstChild);
        }
    }
}

/**
 * Base class for the screen's widgets. A subclass turns its data into a small view model
 * and draws it; the element is only rebuilt when that view model changed, so the
 * once-a-minute refreshes cost no layout work on the TV's slow CPU.
 */
class Panel {
    constructor(element) {
        this.element = element;
        this.signature = null;
    }

    /** Subclasses override: draw `data` as of `now`. */
    render(data, now) {
        throw new Error('render() not implemented');
    }

    update(viewModel, draw) {
        const signature = JSON.stringify(viewModel);
        if (signature === this.signature) {
            return;
        }
        this.signature = signature;
        Dom.clear(this.element);
        draw(this.element, viewModel);
        this.element.classList.remove('hidden');
    }

    hide() {
        this.signature = null;
        this.element.classList.add('hidden');
    }
}
