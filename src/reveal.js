import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/*
 * Content reveals, used on every page.
 *
 * - [data-reveal] blocks already on screen rise in together (staggered) after a page transition.
 * - Blocks further down rise in as they are scrolled into view (ScrollTrigger, once).
 * - Inside a revealed block, bullet points and [data-reveal-item] elements slide in one by one, and
 *   [data-count] numbers count up.
 *
 * Call killReveals() before swapping pages so old ScrollTriggers don't fire against hidden content.
 */

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ------------------------------------------------------------------------------------------ */
/* Count-up numbers: <span data-count="9.66" data-decimals="2">9.66</span>
 * (optional data-prefix / data-suffix are added around the number). The final value is in the HTML, so the
 * page is correct without JS; this animates from 0 up to it. */

function formatNumber(value, decimals) {
    return value.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

function countUp(el, delay = 0) {
    const target = parseFloat(el.dataset.count);
    if (Number.isNaN(target)) return;
    const decimals = parseInt(el.dataset.decimals || '0', 10);
    const prefix = el.dataset.prefix || '';
    const suffix = el.dataset.suffix || '';
    const counter = { value: 0 };

    gsap.to(counter, {
        value: target,
        duration: 1.6,
        delay,
        ease: 'power2.out',
        onUpdate: () => {
            el.textContent = `${prefix}${formatNumber(counter.value, decimals)}${suffix}`;
        },
    });
}

/* ------------------------------------------------------------------------------------------ */
/* Block reveal */

function animateBlock(block, delay = 0) {
    gsap.fromTo(block,
        { autoAlpha: 0, y: 40, scale: 0.98 },
        { autoAlpha: 1, y: 0, scale: 1, duration: 0.8, ease: 'power3.out', delay, clearProps: 'transform,opacity,visibility' });

    // Bullet points and stat tiles follow the block in, one by one
    const items = block.querySelectorAll('.bullet-list li, .stat-tile, .timeline-item, .tag, .skill-domain, [data-reveal-item]');
    if (items.length) {
        gsap.fromTo(items,
            { autoAlpha: 0, x: -12 },
            { autoAlpha: 1, x: 0, duration: 0.5, ease: 'power2.out', stagger: 0.04, delay: delay + 0.25, clearProps: 'transform,opacity,visibility' });
    }

    block.querySelectorAll('[data-count]').forEach((el) => countUp(el, delay + 0.3));
}

export function revealContent(container, delay = 0) {
    const blocks = [...container.querySelectorAll('[data-reveal]')];
    if (!blocks.length) return;

    if (prefersReducedMotion()) {
        gsap.fromTo(blocks, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, delay, clearProps: 'opacity,visibility' });
        return;
    }

    const fold = window.innerHeight * 0.9;
    const onScreen = blocks.filter((b) => b.getBoundingClientRect().top < fold);
    const below = blocks.filter((b) => b.getBoundingClientRect().top >= fold);

    // Visible now: staggered entrance
    onScreen.forEach((block, i) => animateBlock(block, delay + i * 0.1));

    // Further down: hide now, reveal when scrolled into view
    below.forEach((block) => {
        gsap.set(block, { autoAlpha: 0 });
        ScrollTrigger.create({
            trigger: block,
            start: 'top 88%',
            once: true,
            onEnter: () => animateBlock(block),
        });
    });
}

export function killReveals() {
    ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
}

// Lazy images and the Lottie animation can change page height after load; keep trigger positions accurate
window.addEventListener('load', () => ScrollTrigger.refresh());
