/** pages/thesis-appendix.js
 * -------------------------------------------------------------
 * Page d'accueil « Thèse et annexes » (thesis-appendix.html) :
 * plan de la thèse tiré de src/thesis-summary.json, et compteurs
 * des pastilles (bibliographie, glossaire).
 * -------------------------------------------------------------
 */

import "../core/layout.js";
import "../components/annex-rail.js";
// Le module de markup partagé : je n'ai besoin que de ses helpers texte (pas de load(), aucun lien à résoudre ici).
import * as M from "../core/thesis-markup.js";

// Même source que app-summary.html : si je change un titre de chapitre dans le JSON, il change ici aussi.
const SUMMARY_JSON_PATH = "./src/thesis-summary.json";
// Mêmes couleurs de partie que sur app-summary.html (classes part-accent-N de css/components/part-accents.css),
// pour garder les repères d'une page à l'autre.
const PART_ACCENT_COUNT = 5;
const accentClass = partNo => `part-accent-${((partNo - 1) % PART_ACCENT_COUNT) + 1}`;

function toRoman(n) {
    const map = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
    let out = "";
    map.forEach(([v, s]) => { while (n >= v) { out += s; n -= v; } });
    return out;
}

// fetch + JSON ; une erreur HTTP (404) compte comme un échec, au lieu d'un JSON illisible
async function fetchJson(path) {
    const res = await fetch(path);
    if (!res.ok) throw new Error(`HTTP ${res.status} (${path})`);
    return res.json();
}

// Une ligne de chapitre : numéro, titre, flèche. Le résumé en une phrase passe en tooltip (attribut title).
// L'ancre DOIT suivre la même règle que annotate() dans pages/summary.js :
// id explicite du JSON, sinon chapitre-N, sinon slug du titre (intro, conclusion).
function chapterItem(ch, no, accent) {
    const id = ch.id || (no ? `chapitre-${no}` : M.slugify(ch.title));
    const tip = M.escapeHtml(M.stripMarkup(ch.summary || ""));
    return `<li class="toc-chapter ${accent}">` +
        `<a href="app-summary.html#${encodeURIComponent(id)}" title="${tip}">` +
        `<span class="toc-chapter-no">${no || ""}</span>` +
        `<span class="toc-chapter-title">${M.renderPlain(ch.title)}</span>` +
        `<span class="material-symbols-outlined" aria-hidden="true">arrow_forward</span>` +
        `</a></li>`;
}

async function buildTocPreview() {
    const list = document.getElementById("toc-preview");
    let data;
    try {
        data = await fetchJson(SUMMARY_JSON_PATH);
    } catch (err) {
        // JSON indisponible : je retire juste la liste, le bouton vers le sommaire reste là
        console.warn("[landing] plan indisponible :", err);
        list.remove();
        return;
    }

    let partNo = 0;
    let chapterNo = 0;   // compteur global, comme sur app-summary.html
    let html = "";
    (data.parts || []).forEach(p => {
        if (p.type === "chapter") {
            // intro / conclusion : une ligne seule, sans numéro
            const numbered = p.numbered !== false;
            if (numbered) chapterNo++;
            html += `<li class="toc-loose"><ol class="toc-chapters">${chapterItem(p, numbered ? chapterNo : null, accentClass(1))}</ol></li>`;
            return;
        }
        partNo++;
        const accent = accentClass(partNo);
        const chapters = (p.children || []).map(ch => {
            const numbered = ch.numbered !== false;
            if (numbered) chapterNo++;
            return chapterItem(ch, numbered ? chapterNo : null, accent);
        }).join("");
        html += `<li class="toc-part ${accent}">` +
            `<div class="toc-part-head"><span class="toc-part-label">Partie ${toRoman(partNo)}</span>` +
            `<span class="toc-part-title">${M.renderPlain(p.title)}</span></div>` +
            `<ol class="toc-chapters">${chapters}</ol></li>`;
    });
    list.innerHTML = html;
}

// Les compteurs des pastilles sont recalculés depuis les JSON ; le chiffre écrit en dur dans le HTML
// n'est qu'un fallback si le fetch échoue. Pour la biblio, je ne compte pas la section "tools" (logiciels).
async function updateCounts() {
    const set = (key, n) => document.querySelectorAll(`[data-count="${key}"]`).forEach(el => { el.textContent = n; });
    try {
        const bib = await fetchJson("./src/bibliography.json");
        set("bibliography", bib.filter(e => e.section !== "tools").length);
    } catch (err) { }
    try {
        const glo = await fetchJson("./src/glossary.json");
        set("glossary", glo.length);
    } catch (err) { }
}

document.addEventListener("DOMContentLoaded", () => {
    buildTocPreview();
    updateCounts();
});
