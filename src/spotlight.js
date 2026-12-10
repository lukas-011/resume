/*
 * Cursor spotlight for .panel cards: while the mouse is over a card, a soft orange glow follows the pointer
 * (drawn by .panel::before in site.css from the --spot-x / --spot-y custom properties set here).
 * Delegated on document, so it keeps working after Barba swaps the page content.
 */

export function initSpotlight() {
    if (!window.matchMedia('(hover: hover)').matches) return; // touch devices: no cursor to follow

    document.addEventListener('pointermove', (event) => {
        const panel = event.target.closest?.('.panel');
        if (!panel) return;
        const rect = panel.getBoundingClientRect();
        panel.style.setProperty('--spot-x', `${event.clientX - rect.left}px`);
        panel.style.setProperty('--spot-y', `${event.clientY - rect.top}px`);
    }, { passive: true });
}
