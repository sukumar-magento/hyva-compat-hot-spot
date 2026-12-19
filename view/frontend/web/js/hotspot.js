/**
 * Copyright © Mage2Expert. All rights reserved.
 *
 * Hyvä version of the Mage2Expert_HotSpot storefront scripts (hotspot.js, modal.js, gallery-hotspots.js)
 * without RequireJS / jQuery. Loaded as an ES module, so it runs once per page however many hotspots
 * the page has. Reads the same widget configuration and uses the same markup and CSS classes.
 */
const GAP = 12;
const EDGE = 10;
const READY = 'm2eHotspotReady';

/**
 * @param {Function} fn
 * @param {Number} wait
 * @return {Function}
 */
const debounce = (fn, wait) => {
    let timer;
    return (...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => fn(...args), wait);
    };
};

/**
 * Singleton modal: product Quickview (iframe) and CMS block content.
 * Dispatches "m2e-hotspot-modal-opened" / "m2e-hotspot-modal-closed" on window.
 */
const modal = {
    root: null,
    box: null,
    content: null,
    loader: null,
    options: {},
    lastFocus: null,
    type: null,

    init(options) {
        this.options = Object.assign({
            maxWidth: 1000,
            maxHeight: 90,
            preloader: 'default',
            preloaderImage: '',
            afterAddToCart: 'stay',
            cartUrl: '',
            vars: {},
            labels: {close: 'Close', loading: 'Loading...', quickview: 'Quick View'}
        }, this.options, options || {});
        if (this.root) {
            this.applyStyle();
            return;
        }
        this.root = document.createElement('div');
        this.root.className = 'm2e-hs-modal';
        this.root.setAttribute('role', 'dialog');
        this.root.setAttribute('aria-modal', 'true');
        this.root.setAttribute('aria-hidden', 'true');
        this.root.innerHTML = '<div class="m2e-hs-modal__overlay" data-role="m2e-hs-close"></div>'
            + '<div class="m2e-hs-modal__box" tabindex="-1">'
            + '<button type="button" class="m2e-hs-modal__close" data-role="m2e-hs-close"></button>'
            + '<div class="m2e-hs-modal__loader" role="status"></div>'
            + '<div class="m2e-hs-modal__content"></div></div>';
        this.box = this.root.querySelector('.m2e-hs-modal__box');
        this.loader = this.root.querySelector('.m2e-hs-modal__loader');
        this.content = this.root.querySelector('.m2e-hs-modal__content');
        const close = this.root.querySelector('.m2e-hs-modal__close');
        close.setAttribute('aria-label', this.options.labels.close);
        close.setAttribute('title', this.options.labels.close);
        document.body.appendChild(this.root);
        this.applyStyle();

        this.root.addEventListener('click', (event) => {
            if (event.target.closest('[data-role="m2e-hs-close"]')) {
                event.preventDefault();
                this.close();
            }
        });
        document.addEventListener('keydown', (event) => {
            if (!this.isOpen()) {
                return;
            }
            if (event.key === 'Escape') {
                this.close();
            } else if (event.key === 'Tab') {
                this.trapFocus(event);
            }
        });
        window.addEventListener('message', (event) => this.onMessage(event));
    },

    applyStyle() {
        const o = this.options;
        Object.entries(o.vars || {}).forEach(([name, value]) => this.root.style.setProperty(name, value));
        this.root.style.setProperty('--m2e-hs-modal-max-w', o.maxWidth + 'px');
        this.root.style.setProperty('--m2e-hs-modal-max-h', o.maxHeight + 'vh');
        this.loader.replaceChildren();
        this.loader.setAttribute('aria-label', o.labels.loading);
        this.loader.classList.remove('m2e-hs-modal__loader--default', 'm2e-hs-modal__loader--dots',
            'm2e-hs-modal__loader--none');
        if (o.preloader === 'custom' && o.preloaderImage) {
            const img = document.createElement('img');
            img.alt = '';
            img.src = o.preloaderImage;
            this.loader.appendChild(img);
        } else if (o.preloader === 'dots') {
            this.loader.classList.add('m2e-hs-modal__loader--dots');
            this.loader.innerHTML = '<span></span><span></span><span></span>';
        } else if (o.preloader === 'none') {
            this.loader.classList.add('m2e-hs-modal__loader--none');
        } else {
            this.loader.classList.add('m2e-hs-modal__loader--default');
            this.loader.innerHTML = '<span></span>';
        }
    },

    isOpen() {
        return !!this.root && this.root.classList.contains('is-open');
    },

    show(type, label) {
        this.lastFocus = document.activeElement;
        this.type = type;
        this.root.classList.remove('m2e-hs-modal--quickview', 'm2e-hs-modal--cms');
        this.root.classList.add('m2e-hs-modal--' + type, 'is-open');
        this.root.setAttribute('aria-hidden', 'false');
        this.root.setAttribute('aria-label', label || '');
        document.body.classList.add('m2e-hs-modal-open');
        this.box.focus();
        window.dispatchEvent(new CustomEvent('m2e-hotspot-modal-opened', {detail: {type}}));
    },

    openQuickview(url, label) {
        this.content.replaceChildren();
        this.loader.style.display = '';
        this.show('quickview', label || this.options.labels.quickview);
        const iframe = document.createElement('iframe');
        iframe.className = 'm2e-hs-modal__frame';
        iframe.dataset.role = 'm2e-hs-frame';
        iframe.title = label || this.options.labels.quickview;
        iframe.addEventListener('load', () => {
            this.loader.style.display = 'none';
            iframe.classList.add('is-loaded');
        });
        iframe.src = url;
        this.content.appendChild(iframe);
    },

    openHtml(html, label) {
        const inner = document.createElement('div');
        inner.className = 'm2e-hs-modal__cms';
        inner.innerHTML = html;
        this.content.replaceChildren(inner);
        this.loader.style.display = 'none';
        this.show('cms', label);
    },

    close() {
        if (!this.isOpen()) {
            return;
        }
        this.root.classList.remove('is-open');
        this.root.setAttribute('aria-hidden', 'true');
        this.content.replaceChildren();
        document.body.classList.remove('m2e-hs-modal-open');
        window.dispatchEvent(new CustomEvent('m2e-hotspot-modal-closed', {detail: {type: this.type}}));
        this.type = null;
        if (this.lastFocus && typeof this.lastFocus.focus === 'function') {
            this.lastFocus.focus();
        }
    },

    trapFocus(event) {
        const focusable = [...this.box.querySelectorAll(
            'button, [href], input, select, textarea, iframe, [tabindex]:not([tabindex="-1"])'
        )].filter((el) => el.offsetParent !== null);
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (!first) {
            return;
        }
        if (event.shiftKey && (document.activeElement === first || document.activeElement === this.box)) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    },

    /**
     * Messages from the Quickview iframe (same origin only).
     *
     * @param {MessageEvent} event
     */
    onMessage(event) {
        const data = event.data;
        const frame = this.content ? this.content.querySelector('[data-role="m2e-hs-frame"]') : null;
        if (event.origin !== window.location.origin || !data || data.m2eHotspot !== true || !frame
            || event.source !== frame.contentWindow) {
            return;
        }
        switch (data.type) {
            case 'height':
                frame.style.height = Math.max(200, parseInt(data.value, 10) || 0) + 'px';
                this.loader.style.display = 'none';
                break;
            case 'added':
                window.dispatchEvent(new CustomEvent('reload-customer-section-data'));
                window.dispatchEvent(new CustomEvent('m2e-hotspot-added-to-cart', {detail: data}));
                if (this.options.afterAddToCart === 'close') {
                    this.close();
                } else if (this.options.afterAddToCart === 'cart' && this.options.cartUrl) {
                    window.location.href = this.options.cartUrl;
                } else {
                    this.content.scrollTop = 0;
                }
                break;
            case 'navigate':
                if (data.url && /^https?:\/\//i.test(data.url)) {
                    window.location.href = data.url;
                }
                break;
            case 'close':
                this.close();
                break;
        }
    }
};

/**
 * One hotspot image (or gallery layer): tooltips (hover / click / touch), placement and click actions.
 */
class Hotspot {
    constructor(el) {
        let config = {};
        try {
            config = JSON.parse(el.dataset.m2eHotspot || '{}');
        } catch (e) {
            config = {};
        }
        this.el = el;
        this.options = Object.assign({trigger: 'hover', modal: {}, labels: {}, hideDelay: 250}, config);
        this.lastPointer = 'mouse';
        this.hideTimers = {};
        el.classList.add('m2e-hotspot--ready');
        modal.init(Object.assign({labels: this.options.labels}, this.options.modal));
        this.bind();
    }

    bind() {
        const el = this.el;
        const pointOf = (target) => target.closest('[data-role="hotspot-point"]');

        el.addEventListener('pointerdown', (event) => {
            if (event.target.closest('[data-role="hotspot-dot"]')) {
                this.lastPointer = event.pointerType || 'mouse';
            }
        });
        el.addEventListener('pointerover', (event) => {
            const point = pointOf(event.target);
            if (point && this.isMouse(event) && !point.contains(event.relatedTarget)) {
                this.lastPointer = 'mouse';
                if (this.options.trigger === 'hover') {
                    this.show(point);
                }
            }
        });
        el.addEventListener('pointerout', (event) => {
            const point = pointOf(event.target);
            if (point && this.isMouse(event) && this.options.trigger === 'hover'
                && !point.contains(event.relatedTarget)) {
                this.hideLater(point);
            }
        });
        el.addEventListener('click', (event) => {
            const quickview = event.target.closest('[data-role="hotspot-quickview"]');
            if (quickview) {
                event.preventDefault();
                this.openQuickview(pointOf(quickview));
                return;
            }
            const dot = event.target.closest('[data-role="hotspot-dot"]');
            if (dot) {
                event.preventDefault();
                this.onDotClick(pointOf(dot));
            }
        });
        el.addEventListener('focusin', (event) => {
            const point = pointOf(event.target);
            if (point && event.target.matches('[data-role="hotspot-dot"]') && this.lastPointer === 'keyboard') {
                this.show(point);
            }
        });
        el.addEventListener('focusout', (event) => {
            const point = pointOf(event.target);
            if (point && (!event.relatedTarget || !point.contains(event.relatedTarget))
                && this.lastPointer === 'keyboard') {
                this.hideLater(point);
            }
        });
        el.addEventListener('keydown', (event) => {
            const point = pointOf(event.target);
            if (point && event.key === 'Escape') {
                this.hide(point);
                point.querySelector('[data-role="hotspot-dot"]').focus();
            }
        });
        el.addEventListener('submit', (event) => {
            const form = event.target.closest('[data-role="tocart-form"]');
            if (form && window.hyva && form.elements.form_key) {
                form.elements.form_key.value = hyva.getFormKey();
            }
        });
        document.addEventListener('keydown', (event) => {
            if (event.key === 'Tab') {
                this.lastPointer = 'keyboard';
            }
        });
        const outside = (event) => {
            if (!el.contains(event.target) || !event.target.closest('[data-role="hotspot-point"]')) {
                this.hideAll();
            }
        };
        document.addEventListener('click', outside);
        document.addEventListener('touchstart', outside, {passive: true});
        const reposition = () => el.querySelectorAll('[data-role="hotspot-point"].is-open')
            .forEach((point) => this.position(point));
        window.addEventListener('resize', reposition);
        window.addEventListener('orientationchange', reposition);
    }

    isMouse(event) {
        return !event.pointerType || event.pointerType === 'mouse';
    }

    isTouch() {
        return this.lastPointer === 'touch' || this.lastPointer === 'pen';
    }

    /**
     * Dot click: show the tooltip first (click mode / touch), otherwise run the action.
     *
     * @param {HTMLElement} point
     */
    onDotClick(point) {
        const hasTip = !!point.querySelector('[data-role="hotspot-tooltip"]');
        const needsFirstTap = this.options.trigger === 'click' || this.isTouch();
        if (point.dataset.action === 'none') {
            if (hasTip) {
                this.toggle(point);
            }
            return;
        }
        if (hasTip && needsFirstTap && !point.classList.contains('is-open')) {
            this.show(point);
            return;
        }
        this.runAction(point);
    }

    runAction(point) {
        const action = point.dataset.action;
        let url;
        switch (action) {
            case 'quickview':
                this.openQuickview(point);
                break;
            case 'product_page':
                url = point.dataset.productUrl;
                if (url) {
                    window.location.href = url;
                }
                break;
            case 'cms_block': {
                const tpl = point.querySelector('template[data-role="hotspot-cms"]');
                if (tpl) {
                    this.hideAll();
                    modal.openHtml(tpl.innerHTML,
                        point.querySelector('[data-role="hotspot-dot"]').getAttribute('aria-label'));
                }
                break;
            }
            case 'url':
                url = point.dataset.url;
                if (url) {
                    if (String(point.dataset.newWindow) === '1') {
                        window.open(url, '_blank', 'noopener');
                    } else {
                        window.location.href = url;
                    }
                }
                break;
            default:
                this.toggle(point);
        }
    }

    openQuickview(point) {
        let url = point.dataset.quickviewUrl;
        if (!url) {
            url = point.dataset.productUrl;
            if (url) {
                window.location.href = url;
            }
            return;
        }
        this.hideAll();
        modal.openQuickview(url, point.querySelector('[data-role="hotspot-dot"]').getAttribute('aria-label'));
    }

    toggle(point) {
        if (point.classList.contains('is-open')) {
            this.hide(point);
        } else {
            this.show(point);
        }
    }

    show(point) {
        const tip = point.querySelector('[data-role="hotspot-tooltip"]');
        clearTimeout(this.hideTimers[point.dataset.pointId]);
        this.el.querySelectorAll('[data-role="hotspot-point"].is-open').forEach((other) => {
            if (other !== point) {
                this.hide(other);
            }
        });
        if (!tip) {
            return;
        }
        point.classList.add('is-open');
        point.querySelector('[data-role="hotspot-dot"]').setAttribute('aria-expanded', 'true');
        tip.setAttribute('aria-hidden', 'false');
        this.position(point);
        this.el.dispatchEvent(new CustomEvent('m2e-hotspot-tooltip-shown', {bubbles: true, detail: {point}}));
    }

    hideLater(point) {
        const id = point.dataset.pointId;
        clearTimeout(this.hideTimers[id]);
        this.hideTimers[id] = setTimeout(() => this.hide(point), this.options.hideDelay);
    }

    hide(point) {
        clearTimeout(this.hideTimers[point.dataset.pointId]);
        if (!point.classList.contains('is-open')) {
            return;
        }
        point.classList.remove('is-open');
        point.querySelector('[data-role="hotspot-dot"]').setAttribute('aria-expanded', 'false');
        const tip = point.querySelector('[data-role="hotspot-tooltip"]');
        if (tip) {
            tip.setAttribute('aria-hidden', 'true');
        }
    }

    hideAll() {
        this.el.querySelectorAll('[data-role="hotspot-point"].is-open').forEach((point) => this.hide(point));
    }

    /**
     * Place the tooltip on the side with room and keep it inside the viewport.
     *
     * @param {HTMLElement} point
     */
    position(point) {
        const tip = point.querySelector('[data-role="hotspot-tooltip"]');
        if (!tip) {
            return;
        }
        const pref = String(point.dataset.position || 'auto');
        const dot = point.getBoundingClientRect();
        const vw = document.documentElement.clientWidth;
        const vh = window.innerHeight;
        let shift = 0;

        point.classList.remove('m2e-hotspot__point--tip-top', 'm2e-hotspot__point--tip-bottom',
            'm2e-hotspot__point--tip-left', 'm2e-hotspot__point--tip-right');
        tip.style.setProperty('--shift', '0px');
        const w = tip.offsetWidth;
        const h = tip.offsetHeight;
        const space = {
            top: dot.top - GAP - EDGE,
            bottom: vh - dot.bottom - GAP - EDGE,
            left: dot.left - GAP - EDGE,
            right: vw - dot.right - GAP - EDGE
        };
        const fits = (s) => (s === 'top' || s === 'bottom' ? space[s] >= h : space[s] >= w);
        const order = pref === 'auto' ? ['top', 'bottom', 'right', 'left']
            : [pref, {top: 'bottom', bottom: 'top', left: 'right', right: 'left'}[pref], 'top', 'bottom'];
        let side = order.filter(fits)[0];
        if (!side) {
            side = space.bottom >= space.top ? 'bottom' : 'top';
        }
        point.classList.add('m2e-hotspot__point--tip-' + side);

        if (side === 'top' || side === 'bottom') {
            const start = dot.left + dot.width / 2 - w / 2;
            if (start < EDGE) {
                shift = EDGE - start;
            } else if (start + w > vw - EDGE) {
                shift = vw - EDGE - (start + w);
            }
        } else {
            const start = dot.top + dot.height / 2 - h / 2;
            if (start < EDGE) {
                shift = EDGE - start;
            } else if (start + h > vh - EDGE) {
                shift = Math.max(EDGE - start, vh - EDGE - (start + h));
            }
        }
        tip.style.setProperty('--shift', Math.round(shift) + 'px');
    }
}

/**
 * Gallery file key of an image URL or a stored file: "w/s/ws03.jpg" -> "w/s/ws03".
 * Cache paths and the extension are ignored, so resized and WebP copies match too.
 *
 * @param {String} value
 * @return {String}
 */
const fileKey = (value) => {
    let path = String(value || '').split(/[?#]/)[0];
    const pos = path.indexOf('/catalog/product/');
    if (pos > -1) {
        path = path.slice(pos + '/catalog/product/'.length).replace(/^cache\/[^/]+\//, '');
    }
    return path.replace(/^\/+/, '').replace(/\.[a-z0-9]+$/i, '').toLowerCase();
};

/**
 * Area of the original picture inside an image element: object-fit first, then the aspect ratio of the
 * original image the hotspots were placed on (resized gallery images keep a padded frame).
 *
 * @param {HTMLImageElement} img
 * @param {Number} ratio original width / height (0 when unknown)
 * @return {{left: Number, top: Number, width: Number, height: Number}}
 */
const contentRect = (img, ratio) => {
    const r = img.getBoundingClientRect();
    const fit = window.getComputedStyle(img).objectFit;
    const nw = img.naturalWidth;
    const nh = img.naturalHeight;
    let box = {left: r.left, top: r.top, width: r.width, height: r.height};
    if (nw && nh && (fit === 'contain' || fit === 'scale-down')) {
        let scale = Math.min(r.width / nw, r.height / nh);
        if (fit === 'scale-down') {
            scale = Math.min(1, scale);
        }
        const w = nw * scale;
        const h = nh * scale;
        box = {left: r.left + (r.width - w) / 2, top: r.top + (r.height - h) / 2, width: w, height: h};
    }
    if (ratio > 0) {
        const w = Math.min(box.width, box.height * ratio);
        const h = w / ratio;
        box = {left: box.left + (box.width - w) / 2, top: box.top + (box.height - h) / 2, width: w, height: h};
    }
    return box;
};

/**
 * Product page gallery hotspots: shows the layer of the active gallery image over the Hyvä gallery
 * (and its full screen lightbox) and keeps it aligned when the image changes or resizes.
 *
 * @param {HTMLElement} store
 */
const initGallery = (store) => {
    const gallery = document.getElementById('gallery') || store.closest('.product.media, [class*="media"]');
    const layers = {};
    store.querySelectorAll('[data-role="hotspot-gallery-layer"]').forEach((layer) => {
        layers[fileKey(layer.dataset.imageFile)] = layer;
    });
    if (!gallery || !Object.keys(layers).length) {
        return;
    }
    gallery.classList.add('m2e-hotspot-gallery-host');
    let current = null;
    let currentImg = null;

    const hideCurrent = () => {
        if (current) {
            if (current[READY]) {
                current[READY].hideAll();
            }
            current.classList.remove('is-visible');
            current = null;
            currentImg = null;
        }
    };
    const keyOf = (img) => {
        const holder = img.closest('[data-img-src]');
        return [fileKey(holder && holder.dataset.imgSrc), fileKey(img.currentSrc || img.src)];
    };
    const lightbox = () => {
        const dialog = gallery.querySelector('dialog[open]');
        const img = dialog && [...dialog.querySelectorAll('img')].find((i) => i.offsetParent !== null);
        return img ? {host: dialog, img} : null;
    };
    // Main gallery image: the largest visible image of the gallery, clipped by its scroll track.
    const activeImage = () => {
        let best = null;
        let bestArea = 0;
        gallery.querySelectorAll('img').forEach((img) => {
            if (img.closest('dialog') || img.offsetParent === null) {
                return;
            }
            const r = img.getBoundingClientRect();
            const track = img.closest('[data-track]');
            const t = track ? track.getBoundingClientRect() : r;
            const w = Math.min(r.right, t.right) - Math.max(r.left, t.left);
            const h = Math.min(r.bottom, t.bottom) - Math.max(r.top, t.top);
            const area = Math.max(0, w) * Math.max(0, h);
            if (area > bestArea) {
                best = img;
                bestArea = area;
            }
        });
        return best && bestArea > (best.getBoundingClientRect().width * best.getBoundingClientRect().height) * 0.6
            ? best : null;
    };

    const reposition = () => {
        if (!current || !currentImg) {
            return;
        }
        const host = current.parentElement;
        const ratio = parseFloat(current.dataset.imageWidth) / (parseFloat(current.dataset.imageHeight) || 1) || 0;
        const ir = contentRect(currentImg, ratio);
        const hr = host.getBoundingClientRect();
        if (ir.width < 10 || ir.height < 10) {
            current.classList.remove('is-visible');
            return;
        }
        Object.assign(current.style, {
            left: (ir.left - hr.left + host.scrollLeft) + 'px',
            top: (ir.top - hr.top + host.scrollTop) + 'px',
            width: ir.width + 'px',
            height: ir.height + 'px'
        });
        current.classList.add('is-visible');
    };

    const update = () => {
        const box = lightbox();
        const img = box ? box.img : activeImage();
        const keys = img ? keyOf(img) : [];
        const layer = layers[keys[0]] || layers[keys[1]] || null;
        if (!layer) {
            hideCurrent();
            return;
        }
        if (current && current !== layer) {
            hideCurrent();
        }
        const host = box ? box.host : gallery;
        if (layer.parentElement !== host) {
            host.appendChild(layer);
        }
        layer.classList.toggle('m2e-hotspot--fullscreen', !!box);
        current = layer;
        currentImg = img;
        if (img.complete) {
            reposition();
        }
        // Images can still be decoding: align again once they are painted.
        setTimeout(reposition, 120);
        setTimeout(reposition, 600);
    };
    const later = debounce(update, 150);

    // Hide while the slider moves (as on Fotorama), show again when it stops.
    gallery.addEventListener('scroll', (event) => {
        if (event.target.matches && event.target.matches('[data-track]') && current && !lightbox()) {
            current.classList.remove('is-visible');
        }
        later();
    }, true);
    gallery.addEventListener('load', (event) => {
        if (event.target.tagName === 'IMG') {
            later();
        }
    }, true);
    const own = (node) => node.nodeType === 1 && !!node.closest('.m2e-hotspot');
    new MutationObserver((mutations) => {
        // Ignore the layers' own changes (placement, tooltips, moving between gallery and lightbox).
        if (mutations.some((m) => !own(m.target)
            && ![...m.addedNodes, ...m.removedNodes].some((n) => n.nodeType === 1 && n.matches('.m2e-hotspot')))) {
            later();
        }
    }).observe(gallery, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ['src', 'open', 'style']
    });
    window.addEventListener('resize', debounce(reposition, 100));
    window.addEventListener('orientationchange', debounce(update, 100));
    update();
};

const init = (root) => {
    root.querySelectorAll('[data-m2e-hotspot]').forEach((el) => {
        if (!el[READY]) {
            el[READY] = new Hotspot(el);
        }
    });
    root.querySelectorAll('[data-role="hotspot-gallery"]').forEach((store) => {
        if (!store[READY]) {
            store[READY] = true;
            initGallery(store);
        }
    });
};

init(document);
// Hotspots added later (AJAX content, page builders).
new MutationObserver((mutations) => mutations.forEach((mutation) => mutation.addedNodes.forEach((node) => {
    if (node.nodeType === 1 && (node.matches('[data-m2e-hotspot], [data-role="hotspot-gallery"]')
        || node.querySelector('[data-m2e-hotspot], [data-role="hotspot-gallery"]'))) {
        init(node.parentElement || document);
    }
}))).observe(document.body, {childList: true, subtree: true});
