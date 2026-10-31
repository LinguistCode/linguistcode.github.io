/** components/annex-rail.js
 * -------------------------------------------------------------
 * Rail de navigation entre les pages d'annexes : insère
 * partials/annex-rail.html à la place de #sidebar-placeholder, marque
 * la page active et trace la ligne de progression.
 * Sur téléphone (moins de 768 px), le rail est masqué : un bouton
 * « Annexes » ouvre à la place un panneau qui monte du bas de l'écran,
 * construit à partir des mêmes liens (une seule liste à tenir à jour).
 * -------------------------------------------------------------
 */

import { fetchFragment } from "../core/fragments.js";
import { escapeHtml } from "../core/text.js";

const COMPONENT_PATH = "partials/annex-rail.html";

// textes du panneau mobile
const SHEET_TEXT = {
    button: "Annexes",
    title: "Thèse et annexes",
    close: "Fermer",
    annex: letter => `Annexe ${letter}`
};

function currentFileName() {
    return window.location.pathname.split("/").pop();
}

function positionLines() {
    const track = document.querySelector(".appendix-rail .rail-track");
    const dots = Array.from(document.querySelectorAll(".appendix-rail .rail-dot"));
    const lineBg = document.querySelector(".appendix-rail .rail-line-bg");
    const lineProgress = document.querySelector(".appendix-rail .rail-line-progress");
    if (!track || !lineBg || !lineProgress || dots.length < 2) return;

    const trackTop = track.getBoundingClientRect().top;
    const centerOf = (el) => {
        const r = el.getBoundingClientRect();
        return r.top + r.height / 2 - trackTop;
    };

    const firstCenter = centerOf(dots[0]);
    const lastCenter = centerOf(dots[dots.length - 1]);

    lineBg.style.top = `${firstCenter}px`;
    lineBg.style.height = `${lastCenter - firstCenter}px`;
    lineProgress.style.top = `${firstCenter}px`;

    const activeDot = document.querySelector(".appendix-rail .rail-item.is-active .rail-dot");
    if (activeDot) {
        const activeCenter = centerOf(activeDot);
        requestAnimationFrame(() => {
            lineProgress.style.height = `${activeCenter - firstCenter}px`;
        });
    }
}

function activateCurrentItem() {
    const current = currentFileName();
    const items = Array.from(document.querySelectorAll(".appendix-rail .rail-item"));
    const activeIndex = items.findIndex(el => el.dataset.page === current);

    items.forEach((el, i) => {
        const isActive = i === activeIndex;
        el.classList.toggle("is-active", isActive);
        if (isActive) {
            el.setAttribute("aria-current", "page");
        } else {
            el.removeAttribute("aria-current");
        }
    });

    positionLines();
    // recalcule une fois les polices chargées (leur métrique peut légèrement
    // changer la hauteur des lignes de texte, donc le centre des points)
    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(positionLines);
    }
}

// ---------- panneau mobile ----------
// Bouton, voile et panneau sont ajoutés à la fin du body. La CSS ne les affiche que sous 768 px.
function buildSheet() {
    const items = Array.from(document.querySelectorAll(".appendix-rail .rail-item"));
    if (!items.length) return;

    const links = items.map(item => {
        const icon = item.querySelector(".rail-icon")?.textContent.trim() || "";
        const label = item.querySelector(".rail-label")?.textContent.trim() || "";
        const letter = item.dataset.annex ? `${SHEET_TEXT.annex(item.dataset.annex)} · ` : "";
        const active = item.classList.contains("is-active");
        return `<li><a class="annex-sheet-link${active ? " is-active" : ""}" href="${item.getAttribute("href")}"${active ? ' aria-current="page"' : ""}>` +
            `<span class="material-symbols-outlined annex-sheet-icon" aria-hidden="true">${escapeHtml(icon)}</span>` +
            `<span class="annex-sheet-text"><span class="annex-sheet-label">${escapeHtml(label)}</span>` +
            `<span class="annex-sheet-desc">${escapeHtml(letter + (item.dataset.desc || ""))}</span></span></a></li>`;
    }).join("");

    const wrap = document.createElement("div");
    wrap.className = "annex-sheet-root";
    wrap.innerHTML =
        `<button type="button" class="annex-sheet-toggle" aria-expanded="false" aria-controls="annex-sheet">` +
        `<span class="material-symbols-outlined" aria-hidden="true">apps</span>${SHEET_TEXT.button}</button>` +
        `<div class="annex-sheet-overlay"></div>` +
        `<div class="annex-sheet" id="annex-sheet" role="dialog" aria-modal="true" aria-labelledby="annex-sheet-title">` +
        `<div class="annex-sheet-head"><p class="annex-sheet-title" id="annex-sheet-title">${SHEET_TEXT.title}</p>` +
        `<button type="button" class="annex-sheet-close" aria-label="${SHEET_TEXT.close}">` +
        `<span class="material-symbols-outlined" aria-hidden="true">close</span></button></div>` +
        `<nav aria-label="${SHEET_TEXT.title}"><ol class="annex-sheet-list">${links}</ol></nav></div>`;
    document.body.appendChild(wrap);

    const toggle = wrap.querySelector(".annex-sheet-toggle");
    const sheet = wrap.querySelector(".annex-sheet");
    const focusables = () => Array.from(sheet.querySelectorAll("a, button"));

    const setOpen = open => {
        wrap.classList.toggle("is-open", open);
        toggle.setAttribute("aria-expanded", String(open));
        document.body.classList.toggle("overflow-hidden", open);   // la page ne défile pas sous le panneau
        if (open) {
            (sheet.querySelector(".annex-sheet-link.is-active") || focusables()[0]).focus();
        } else {
            toggle.focus();
        }
    };

    toggle.addEventListener("click", () => setOpen(true));
    wrap.querySelector(".annex-sheet-close").addEventListener("click", () => setOpen(false));
    wrap.querySelector(".annex-sheet-overlay").addEventListener("click", () => setOpen(false));
    document.addEventListener("keydown", e => {
        if (!wrap.classList.contains("is-open")) return;
        if (e.key === "Escape") {
            setOpen(false);
        } else if (e.key === "Tab") {
            // le focus reste dans le panneau tant qu'il est ouvert
            const list = focusables();
            const first = list[0], last = list[list.length - 1];
            if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
    });
}

async function init() {
    const placeholder = document.getElementById("sidebar-placeholder");
    if (!placeholder) {
        console.warn("[app-sidebar] #sidebar-placeholder introuvable dans la page.");
        return;
    }

    try {
        placeholder.outerHTML = await fetchFragment(COMPONENT_PATH);
    } catch (err) {
        console.error("[app-sidebar] Impossible de charger le composant :", err);
        return;
    }

    activateCurrentItem();
    buildSheet();

    // la ligne est mesurée sur la mise en page : on la recalcule quand la fenêtre
    // change de taille (le rail est masqué sous 768 px et réapparaît au-delà)
    let pending = false;
    window.addEventListener("resize", () => {
        if (pending) return;
        pending = true;
        requestAnimationFrame(() => {
            pending = false;
            positionLines();
        });
    });
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
} else {
    init();
}
