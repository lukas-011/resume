import barba from '@barba/core';
import { gsap } from 'gsap';
import { initNavBubble, moveNavBubbleTo } from './navBubble.js';
import { revealContent, killReveals } from './reveal.js';
import { initSpotlight } from './spotlight.js';

/*
 * Page transitions (Barba + GSAP)
 *
 * 1. Cover:  layered panels (orange, slate, navy) sweep up from the bottom, one after another.
 * 2. Title:  the destination page's name rises in letter by letter while an orange line draws underneath.
 * 3. Swap:   while covered, Barba swaps <main>, the page stylesheet is swapped (and awaited, so there is no
 *            flash of unstyled content) and the scroll position resets.
 * 4. Reveal: the panels peel away upward in reverse order, then the new page's [data-reveal] blocks rise in
 *            (on-screen ones immediately, the rest as they are scrolled into view; see reveal.js).
 *
 * The overlay is created here and appended to <body>, outside the Barba container, so it survives page swaps.
 * It sits below the sticky header, so the nav (and its bubble, see navBubble.js) stays visible throughout.
 * Visitors who prefer reduced motion get a short cross-fade instead.
 */

const stylesheets = {
    'hero-page': '/css/HomepageStyle.css',
    'experience-page': '/css/ExperienceStyle.css',
    'solutions-page': '/css/SolutionsStyle.css',
    'contact-page': '/css/ContactStyle.css',
};

// Title shown on the cover, keyed by the destination URL's file name
const pageTitles = {
    '': 'Home',
    'index.html': 'Home',
    'ExperiencePage.html': 'Experience',
    'SolutionsPage.html': 'Solutions',
    'ContactPage.html': 'Contact',
};

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ------------------------------------------------------------------------------------------ */
/* Overlay */

function createOverlay() {
    const overlay = document.createElement('div');
    overlay.className = 'page-transition';
    overlay.setAttribute('aria-hidden', 'true');
    overlay.innerHTML = `
        <div class="page-transition__panel page-transition__panel--primary"></div>
        <div class="page-transition__panel page-transition__panel--slate"></div>
        <div class="page-transition__panel page-transition__panel--deep"></div>
        <div class="page-transition__panel page-transition__panel--navy">
            <div class="page-transition__label">
                <span class="page-transition__eyebrow">Lukas McCain</span>
                <span class="page-transition__title"></span>
                <span class="page-transition__line"></span>
            </div>
        </div>`;
    document.body.appendChild(overlay);

    return {
        root: overlay,
        panels: overlay.querySelectorAll('.page-transition__panel'),
        eyebrow: overlay.querySelector('.page-transition__eyebrow'),
        title: overlay.querySelector('.page-transition__title'),
        line: overlay.querySelector('.page-transition__line'),
    };
}

const overlay = createOverlay();
initNavBubble();
initSpotlight();

// Split the title into per-letter spans (each inside a clipping wrapper) so letters can rise individually
function setTitle(text) {
    overlay.title.setAttribute('aria-label', text);
    overlay.title.innerHTML = [...text]
        .map((ch) => `<span class="page-transition__char"><span>${ch === ' ' ? '&nbsp;' : ch}</span></span>`)
        .join('');
    return overlay.title.querySelectorAll('.page-transition__char > span');
}

function titleForUrl(url) {
    const file = (url?.path ?? '').split('/').pop();
    return pageTitles[file] ?? '';
}

/* ------------------------------------------------------------------------------------------ */
/* Animations */

function cover(titleText) {
    const chars = setTitle(titleText);
    const { root, panels, eyebrow, line } = overlay;

    if (prefersReducedMotion()) {
        gsap.set(panels, { y: 0, yPercent: 0 });
        gsap.set([eyebrow, chars, line], { clearProps: 'all' });
        return gsap.fromTo(root, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 });
    }

    return gsap.timeline()
        .set(root, { autoAlpha: 1 })
        .set(panels, { y: 0, yPercent: 100 })
        .set(chars, { yPercent: 110 })
        .set(eyebrow, { autoAlpha: 0, y: 10 })
        .set(line, { scaleX: 0, transformOrigin: 'left center' })
        // Layered sweep: each colour chases the previous one up the screen
        .to(panels, { yPercent: 0, duration: 0.65, ease: 'power4.inOut', stagger: 0.07 })
        // Title card, starting while the last panel is still settling
        .to(eyebrow, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power2.out' }, '-=0.35')
        .to(chars, { yPercent: 0, duration: 0.45, ease: 'power3.out', stagger: 0.025 }, '<0.05')
        .to(line, { scaleX: 1, duration: 0.5, ease: 'power2.inOut' }, '<0.1');
}

function uncover() {
    const { root, panels, eyebrow, line } = overlay;
    const chars = overlay.title.querySelectorAll('.page-transition__char > span');

    if (prefersReducedMotion()) {
        return gsap.to(root, { autoAlpha: 0, duration: 0.25 });
    }

    return gsap.timeline()
        // Title exits upward, line retracts to the right
        .to(chars, { yPercent: -110, duration: 0.3, ease: 'power3.in', stagger: 0.015 })
        .to(eyebrow, { autoAlpha: 0, y: -10, duration: 0.25, ease: 'power2.in' }, '<')
        .to(line, { scaleX: 0, transformOrigin: 'right center', duration: 0.3, ease: 'power2.in' }, '<')
        // Peel the panels away upward, top layer first, revealing each colour beneath
        .to([...panels].reverse(), { yPercent: -100, duration: 0.65, ease: 'power4.inOut', stagger: 0.07 }, '-=0.2')
        .set(root, { autoAlpha: 0 });
}

/* ------------------------------------------------------------------------------------------ */
/* Stylesheet swap */

// Swap the page-specific stylesheet and resolve once it has loaded (or after a safety timeout)
function swapStylesheet(namespace) {
    const link = document.getElementById('page-stylesheet');
    const href = stylesheets[namespace];

    if (!link || !href) {
        console.error('Stylesheet or namespace missing');
        return Promise.resolve();
    }
    if (link.getAttribute('href') === href) return Promise.resolve();

    return new Promise((resolve) => {
        const done = () => {
            clearTimeout(timer);
            resolve();
        };
        const timer = setTimeout(done, 1500);
        link.addEventListener('load', done, { once: true });
        link.addEventListener('error', done, { once: true });
        link.setAttribute('href', href);
    });
}

/* ------------------------------------------------------------------------------------------ */
/* Barba */

barba.init({
    preventRunning: true, // ignore extra clicks while a transition is in progress
    transitions: [
        {
            name: 'layered-cover',

            // First page load: no cover, just bring the content in
            once({ next }) {
                revealContent(next.container, 0.1);
            },

            async leave({ next }) {
                moveNavBubbleTo(next.url.path); // runs alongside the cover
                overlay.root.classList.add('is-active');
                await cover(titleForUrl(next.url));
            },

            async beforeEnter({ current, next }) {
                // Still covered here. Barba (async mode) only removes the old container after the whole
                // transition, so hide it now or it would sit above the new page during the reveal.
                current.container.style.display = 'none';
                killReveals();
                // Swap styles and reset scroll before anything is visible
                await swapStylesheet(next.namespace);
                window.scrollTo({ top: 0, behavior: 'instant' });
            },

            async enter({ next }) {
                // Start the content rise slightly before the panels finish clearing
                revealContent(next.container, 0.35);
                await uncover();
                overlay.root.classList.remove('is-active');
            },
        },
    ],
});
