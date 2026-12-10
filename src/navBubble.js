import { gsap } from 'gsap';

/*
 * Nav "bubble": one highlight pill behind the current page's nav link that warps between links.
 *
 * Moving to another page, the bubble first stretches toward the destination (its leading edge reaches the new
 * link while the trailing edge stays put, and it squashes vertically like a stretched droplet), then the trailing
 * edge snaps over with an elastic wobble. It lives in the shared <header>, outside the Barba container, so it
 * persists across page transitions. The current link also gets aria-current="page".
 */

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let nav = null;
let bubble = null;
let activeLink = null;

function links() {
    return [...nav.querySelectorAll('.nav-bar-item')];
}

// Match a URL path ("/", "/index.html", "/ExperiencePage.html", …) to its nav link
function linkForPath(path) {
    const file = (path || '/').split('/').pop() || 'index.html';
    return links().find((a) => (a.getAttribute('href') || '').split('/').pop() === file) ?? null;
}

function geometry(link) {
    return { x: link.offsetLeft, y: link.offsetTop, width: link.offsetWidth, height: link.offsetHeight };
}

function setActive(link) {
    links().forEach((a) => a.removeAttribute('aria-current'));
    if (link) link.setAttribute('aria-current', 'page');
    activeLink = link;
}

// Jump straight to a link (first load, resize, font swap)
function place(link) {
    if (!link) {
        gsap.set(bubble, { autoAlpha: 0 });
        return;
    }
    const g = geometry(link);
    gsap.set(bubble, { autoAlpha: 1, x: g.x, y: g.y, width: g.width, height: g.height, scaleY: 1 });
}

export function initNavBubble() {
    nav = document.querySelector('.navigation-bar');
    if (!nav) return;

    bubble = document.createElement('span');
    bubble.className = 'nav-bubble';
    bubble.setAttribute('aria-hidden', 'true');
    nav.prepend(bubble);

    const link = linkForPath(window.location.pathname);
    setActive(link);
    place(link);

    // Keep the bubble glued to its link when the layout changes (breakpoints, web fonts, zoom)
    const observer = new ResizeObserver(() => {
        if (!gsap.isTweening(bubble)) place(activeLink);
    });
    links().forEach((a) => observer.observe(a));
    observer.observe(nav);
}

// Warp the bubble to the link for `path`
export function moveNavBubbleTo(path) {
    if (!bubble) return;
    const target = linkForPath(path);
    if (!target || target === activeLink) return;

    const from = activeLink ? geometry(activeLink) : null;
    const to = geometry(target);
    setActive(target);
    gsap.killTweensOf(bubble);

    if (!from || prefersReducedMotion()) {
        gsap.to(bubble, { autoAlpha: 1, x: to.x, y: to.y, width: to.width, height: to.height, duration: from ? 0.2 : 0 });
        return;
    }

    const movingRight = to.x > from.x;
    // Stretched shape spanning from the old link's trailing edge to the new link's leading edge
    const stretched = movingRight
        ? { x: from.x, width: to.x + to.width - from.x }
        : { x: to.x, width: from.x + from.width - to.x };

    gsap.timeline()
        .to(bubble, { ...stretched, scaleY: 0.78, duration: 0.28, ease: 'power2.in' })
        .to(bubble, { x: to.x, width: to.width, duration: 0.75, ease: 'elastic.out(1, 0.6)' })
        .to(bubble, { scaleY: 1, duration: 0.6, ease: 'elastic.out(1.2, 0.35)' }, '<');
}
