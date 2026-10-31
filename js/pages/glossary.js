/** pages/glossary.js
 * -------------------------------------------------------------
 * Glossaire : liste alphabétique, recherche, renvois entre entrées
 * et liens vers la bibliographie.
 * -------------------------------------------------------------
 */

import "../core/layout.js";
import "../components/annex-rail.js";
import { escapeHtml, normalize, slugify, stripAccents } from "../core/text.js";

const GLOSSARY_JSON_PATH = "./src/glossary.json";
const BIBLIOGRAPHY_JSON_PATH = "./src/bibliography.json";
const BIBLIOGRAPHY_PAGE = "app-bibliography.html";
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const POST_SOUTENANCE_LABEL = "Entrée ajoutée après la soutenance";

let allTerms = [];
let termsById = new Map();
let termsByNormalizedName = new Map();
let biblioByKey = new Map();   // citekey -> entrée de bibliography.json

function firstLetter(term) {
    const clean = stripAccents(term || "").trim();
    const c = clean.charAt(0).toUpperCase();
    return /[A-Z]/.test(c) ? c : "#";
}

// Texte d'une définition sans balisage : [[Terme|Affiché]] -> Affiché,
// [@citekey|Affiché] -> Affiché, *italique* -> italique. Sert à la recherche plein texte.
function stripMarkup(text) {
    return (text || "")
        .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (m, t, d) => d || t)
        .replace(/\[@([^\]|]+)\|([^\]]+)\]/g, (m, k, d) => d)
        .replace(/\*([^*\n]+)\*/g, "$1");
}

// *texte* -> <em>texte</em>, comme dans le sommaire (core/thesis-markup.js).
// S'applique à du texte déjà échappé ; l'italique ne traverse ni une ligne ni un renvoi.
function renderItalics(escaped) {
    return escaped.replace(/\*([^*\n]+)\*/g, "<em>$1</em>");
}

// Transforme un fragment de texte (déjà destiné à un seul bloc) en insérant :
//  - des renvois internes pour [[Terme]] ou [[Terme|Texte affiché]] ;
//  - des liens vers la bibliographie pour [@citekey|Texte affiché] ;
//  - de l'italique pour *texte*.
const INLINE_MARKUP = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]|\[@([^\]|]+)\|([^\]]+)\]/g;

function renderXref(targetRaw, displayRaw) {
    const display = renderItalics(escapeHtml((displayRaw || targetRaw).trim()));
    const targetEntry = termsByNormalizedName.get(normalize(targetRaw.trim()));
    if (!targetEntry) {
        // terme référencé mais introuvable dans le glossaire : affiché tel quel, non cliquable
        return display;
    }
    return `<button type="button" class="xref" data-target="${targetEntry.id}">${display}</button>`;
}

function renderBibref(keyRaw, displayRaw) {
    const key = keyRaw.trim();
    const display = renderItalics(escapeHtml(displayRaw.trim()));
    const ref = biblioByKey.get(key);
    if (!ref) {
        // citekey absente de la bibliographie : affichée telle quelle, non cliquable
        console.warn(`[glossary] citekey inconnue : ${key}`);
        return display;
    }
    // la citation est déjà du HTML échappé : on retire les balises et on protège les guillemets
    const tip = (ref.citation || ref.title || "")
        .replace(/<[^>]+>/g, "")
        .replace(/"/g, "&quot;");
    return `<a class="bibref" href="${BIBLIOGRAPHY_PAGE}#${encodeURIComponent(key)}" title="${tip}">${display}</a>`;
}

function renderInline(text) {
    let html = "", last = 0;
    for (const m of (text || "").matchAll(INLINE_MARKUP)) {
        html += renderItalics(escapeHtml(text.slice(last, m.index)));
        html += m[1] !== undefined ? renderXref(m[1], m[2]) : renderBibref(m[3], m[4]);
        last = m.index + m[0].length;
    }
    return html + renderItalics(escapeHtml((text || "").slice(last)));
}

// Transforme le texte brut d'une définition en blocs HTML : les lignes
// "1. ...", "2. ..." consécutives deviennent une liste ordonnée <ol>,
// les autres lignes deviennent des paragraphes <p>. Les lignes vides
// séparent les blocs. Les [[wikilinks]] et [@citekey|…] sont résolus dans chaque ligne.
function renderDefinition(text) {
    const lines = (text || "").split("\n").map(l => l.trim()).filter(l => l.length > 0);
    let html = "";
    let inList = false;

    lines.forEach(line => {
        const match = line.match(/^(\d+)[.)]\s+(.*)$/);
        if (match) {
            if (!inList) {
                html += '<ol class="entry-ordered-list">';
                inList = true;
            }
            html += `<li>${renderInline(match[2])}</li>`;
        } else {
            if (inList) {
                html += "</ol>";
                inList = false;
            }
            html += `<p>${renderInline(line)}</p>`;
        }
    });

    if (inList) html += "</ol>";
    return html;
}

function buildAzNav() {
    const present = new Set(allTerms.map(t => firstLetter(t.term)));
    const nav = document.getElementById("az-nav");
    nav.innerHTML = "";
    ALPHABET.forEach(letter => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = letter;
        if (!present.has(letter)) {
            btn.disabled = true;
        } else {
            btn.addEventListener("click", () => {
                document.getElementById(`letter-${letter}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
            });
        }
        nav.appendChild(btn);
    });
}

// Icône discrète (Material Symbols « update ») accolée au terme d'une entrée ajoutée
// après la soutenance. L'icône est masquée aux lecteurs d'écran, qui lisent à la place un texte caché.
function buildPostSoutenanceMark() {
    const frag = document.createDocumentFragment();

    const mark = document.createElement("span");
    mark.className = "material-symbols-outlined entry-post-soutenance";
    mark.title = POST_SOUTENANCE_LABEL;
    mark.setAttribute("aria-hidden", "true");
    mark.textContent = "update";

    const srText = document.createElement("span");
    srText.className = "visually-hidden";
    srText.textContent = ` (${POST_SOUTENANCE_LABEL.toLowerCase()})`;

    frag.append(mark, srText);
    return frag;
}

function buildEntry(entry) {
    const wrap = document.createElement("div");
    wrap.className = "glossary-entry";
    wrap.id = `entry-${entry.id}`;
    wrap.dataset.id = entry.id;

    const header = document.createElement("button");
    header.type = "button";
    header.className = "entry-header";
    header.setAttribute("aria-expanded", "false");

    const termSpan = document.createElement("span");
    termSpan.className = "entry-term";
    termSpan.textContent = entry.term;
    if (entry.postSoutenance) termSpan.append(buildPostSoutenanceMark());

    const chevron = document.createElement("span");
    chevron.className = "entry-chevron";
    chevron.textContent = "›";

    header.append(termSpan, chevron);

    const body = document.createElement("div");
    body.className = "entry-body";
    const bodyInner = document.createElement("div");
    bodyInner.className = "entry-body-inner";

    const def = document.createElement("div");
    def.className = "entry-definition";
    def.innerHTML = renderDefinition(entry.definition);
    bodyInner.appendChild(def);

    if (entry.tags && entry.tags.length) {
        const tagsWrap = document.createElement("div");
        tagsWrap.className = "entry-tags";
        entry.tags.forEach(tag => {
            const chip = document.createElement("span");
            chip.className = "entry-tag";
            chip.textContent = tag;
            tagsWrap.appendChild(chip);
        });
        bodyInner.appendChild(tagsWrap);
    }

    body.appendChild(bodyInner);

    header.addEventListener("click", () => toggleEntry(entry.id));
    wrap.append(header, body);
    return wrap;
}

function toggleEntry(id, forceOpen) {
    const el = document.getElementById(`entry-${id}`);
    if (!el) return;
    const shouldOpen = forceOpen !== undefined ? forceOpen : !el.classList.contains("is-open");
    el.classList.toggle("is-open", shouldOpen);
    el.querySelector(".entry-header").setAttribute("aria-expanded", String(shouldOpen));
}

function jumpToEntry(id) {
    const el = document.getElementById(`entry-${id}`);
    if (!el) return;
    toggleEntry(id, true);
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.classList.remove("is-flashed");
    // force reflow pour pouvoir rejouer l'animation si on reclique le même terme
    void el.offsetWidth;
    el.classList.add("is-flashed");
    history.replaceState(null, "", `#${id}`);
}

function renderList(entries) {
    const container = document.getElementById("glossary-list");
    container.innerHTML = "";

    const sorted = [...entries].sort((a, b) =>
        normalize(a.term).localeCompare(normalize(b.term), "fr")
    );

    let currentLetter = null;
    let groupEl = null;

    sorted.forEach(entry => {
        const letter = firstLetter(entry.term);
        if (letter !== currentLetter) {
            currentLetter = letter;
            groupEl = document.createElement("div");
            groupEl.className = "letter-group";
            groupEl.id = `letter-${letter}`;
            groupEl.dataset.letter = letter;
            const heading = document.createElement("h2");
            heading.className = "letter-heading";
            heading.textContent = letter;
            groupEl.appendChild(heading);
            container.appendChild(groupEl);
        }
        groupEl.appendChild(buildEntry(entry));
    });

    container.addEventListener("click", (e) => {
        const xref = e.target.closest(".xref");
        if (xref) {
            e.stopPropagation();
            jumpToEntry(xref.dataset.target);
        }
    });
}

function applySearch() {
    const query = normalize(document.getElementById("glossary-search").value);
    let visibleCount = 0;

    document.querySelectorAll(".letter-group").forEach(group => {
        let anyVisible = false;
        group.querySelectorAll(".glossary-entry").forEach(entryEl => {
            const entry = termsById.get(entryEl.dataset.id);
            const haystack = normalize(
                [entry.term, (entry.aliases || []).join(" "), stripMarkup(entry.definition), (entry.tags || []).join(" ")].join(" ")
            );
            const matches = query === "" || haystack.includes(query);
            entryEl.classList.toggle("is-hidden-by-filter", !matches);
            if (matches) {
                anyVisible = true;
                visibleCount++;
            }
        });
        group.classList.toggle("is-hidden-by-filter", !anyVisible);
    });

    const count = document.getElementById("glossary-count");
    count.textContent = `${visibleCount} terme${visibleCount < 2 ? "" : "s"}`; // singulier pour 0 et 1
}

function setupScrollSpy() {
    const groups = Array.from(document.querySelectorAll(".letter-group"));
    const navButtons = Array.from(document.querySelectorAll("#az-nav button"));
    if (!groups.length) return;

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(e => {
            if (!e.isIntersecting) return;
            const letter = e.target.dataset.letter;
            navButtons.forEach(b => b.classList.toggle("is-current", b.textContent === letter));
        });
    }, { rootMargin: "-10% 0px -80% 0px" });

    groups.forEach(g => observer.observe(g));
}

// Charge la bibliographie pour résoudre les [@citekey|…]. En cas d'échec,
// le glossaire s'affiche quand même, citations en texte simple.
async function loadBibliographyIndex() {
    try {
        const res = await fetch(BIBLIOGRAPHY_JSON_PATH);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const bib = await res.json();
        biblioByKey = new Map((bib || []).map(e => [e.citekey, e]));
    } catch (err) {
        console.warn("[glossary] Bibliographie indisponible, citations non liées :", err);
    }
}

async function loadGlossary() {
    const loadingMsg = document.getElementById("loading-message");
    let entries;
    try {
        const [res] = await Promise.all([fetch(GLOSSARY_JSON_PATH), loadBibliographyIndex()]);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        entries = await res.json();
    } catch (err) {
        console.error("[glossary] Impossible de charger le glossaire :", err);
        loadingMsg.textContent = "Erreur de chargement. Vérifiez que src/glossary.json existe.";
        return;
    }

    if (!entries || entries.length === 0) {
        loadingMsg.textContent = "Aucun terme trouvé. Vérifiez que src/glossary.json existe.";
        return;
    }

    // normalisation : id auto-généré si absent, aliases/tags par défaut.
    // postSoutenance : seul le booléen true marque une entrée ajoutée après la soutenance
    // (champ absent, false ou chaîne "true" = entrée d'origine).
    allTerms = entries.map(e => ({
        id: e.id || slugify(e.term),
        term: e.term,
        definition: e.definition || "",
        aliases: e.aliases || [],
        tags: e.tags || [],
        postSoutenance: e.postSoutenance === true
    }));

    termsById = new Map(allTerms.map(t => [t.id, t]));
    termsByNormalizedName = new Map();
    allTerms.forEach(t => {
        termsByNormalizedName.set(normalize(t.term), t);
        (t.aliases || []).forEach(alias => termsByNormalizedName.set(normalize(alias), t));
    });

    loadingMsg.hidden = true;
    // la légende de l'icône n'apparaît que si au moins une entrée est marquée
    document.getElementById("glossary-legend").hidden = !allTerms.some(t => t.postSoutenance);
    buildAzNav();
    renderList(allTerms);
    applySearch();
    setupScrollSpy();

    document.getElementById("glossary-search").addEventListener("input", applySearch);

    // lien profond : #terme dans l'URL au chargement
    if (location.hash) {
        const id = location.hash.slice(1);
        if (termsById.has(id)) {
            // laisse le layout se stabiliser avant de scroller
            requestAnimationFrame(() => jumpToEntry(id));
        }
    }
}

document.addEventListener("DOMContentLoaded", loadGlossary);