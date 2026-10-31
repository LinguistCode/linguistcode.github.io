/** pages/bibliography.js
 * -------------------------------------------------------------
 * Bibliographie annotée : liste, recherche, filtres (chapitre, mot-clé,
 * domaine, auteur) et panneau de détail d'une référence.
 * -------------------------------------------------------------
 */

import "../core/layout.js";
import "../components/annex-rail.js";
import * as BookCovers from "../components/book-covers.js";
import { escapeHtml, stripAccents } from "../core/text.js";

const BIBLIOGRAPHY_JSON_PATH = "./src/bibliography.json";

let allEntries = [];
let activeFilters = {
    chapter: "all",
    tag: null,
    framework: null,
    author: null,
    search: ""
};

let tagColorMap = {};
const BIBLIOGRAPHY_META_PATH = "./src/bibliography-meta.json";
let chapterMeta = [];   // [{label, title}] dans l'ordre de la thèse
let tagGroupOf = {};    // clé normalisée du tag -> groupe
let tagGroupOrder = [];
let fieldOrder = [];    // domaines, dans l'ordre défini par build_bibliography.py
const FIELD_GROUP_LABEL = "Field";

// --- BULLETPROOF MATCHING ---
function getMatchKey(str) {
    if (!str) return "";
    return stripAccents(str)
        .toLowerCase()
        .replace(/[\s_\-\/]/g, "");
}

function getContrastColor(hexcolor) {
    if (!hexcolor) return '#ffffff';
    hexcolor = hexcolor.replace("#", "");
    const r = parseInt(hexcolor.slice(0, 2), 16);
    const g = parseInt(hexcolor.slice(2, 4), 16);
    const b = parseInt(hexcolor.slice(4, 6), 16);
    const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
    return (yiq >= 128) ? '#161b22' : '#ffffff';
}

// --- Recherche : insensible à la casse, aux accents et à la ponctuation des tags
// ("fear_appeal" = "fear appeal" = "Fear Appeal", "post truth" = "post-truth") ---
function normalizeSearch(str) {
    return stripAccents(str || "")
        .toLowerCase()
        .replace(/[_\-\/&.,;:()«»“”"'’]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

function buildSearchIndex(entry) {
    return normalizeSearch([
        entry.title,
        (entry.authors || []).join(" "),
        (entry.tags || []).join(" "),
        (entry.framework || []).join(" "),
        (entry.thesis_chapter || []).join(" "),
        entry.publication,
        entry.pub_year,
        formatItemType(entry.item_type),
        // la section Outils répond aussi à ces mots-clés
        entry.section === "tools" ? "tools outils software logiciel logiciels" : ""
    ].filter(Boolean).join(" "));
}

// --- Formatting Helpers ---
function formatTag(tag) {
    if (!tag) return tag;
    return tag
        .replace(/_/g, " ")
        .replace(/\b\w/g, char => char.toUpperCase());
}

function formatFramework(framework) {
    if (!framework) return framework;
    let formatted = framework.replace(/_/g, " ");
    if (formatted === "DA") return "Discourse Analysis";
    if (formatted === "CDA") return "Critical Discourse Analysis";
    return formatted.replace(/\b\w/g, char => char.toUpperCase());
}

function formatChapter(chapter) {
    if (!chapter) return chapter;
    return chapter
        .replace(/-/g, " ")
        .replace(/\b\w/g, char => char.toUpperCase());
}

function formatItemType(itemType) {
    const typeMapping = {
        "book": "Book",
        "bookSection": "Book Section",
        "journalArticle": "Journal Article",
        "manuscript": "Manuscript",
        "thesis": "Thesis",
        "report": "Report",
        "webpage": "Web Page",
        "conferencePaper": "Conference Paper",
        "newspaperArticle": "Newspaper Article",
        "magazineArticle": "Magazine Article",
        "blogPost": "Blog Post",
        "encyclopediaArticle": "Encyclopedia Article",
        "document": "Document",
        "film": "Film",
        "preprint": "Preprint",
        "dataset": "Dataset",
        "computerProgram": "Software"
    };
    return typeMapping[itemType] || itemType;
}

// --- UI Rendering ---
function renderChips(container, values, filterKey) {
    container.innerHTML = "";
    container.parentElement.hidden = !values || values.length === 0;
    if (container.parentElement.hidden) return;
    values.forEach(v => {
        const chip = document.createElement("span");
        chip.className = "pane-chip";

        // On enveloppe le texte dans un span pour qu'il flotte toujours au-dessus des effets de lumière
        chip.innerHTML = `<span class="chip-label">${escapeHtml(v)}</span>`;

        // On assigne le type au HTML (ex: data-type="framework") pour déclencher le bon CSS
        chip.dataset.type = filterKey;

        if (filterKey === "tag") {
            const safeKey = getMatchKey(v);
            if (tagColorMap[safeKey]) {
                // couleurs de survol : css/pages/bibliography.css (.pane-chip.has-tag-color)
                const bgColor = tagColorMap[safeKey];
                chip.classList.add("has-tag-color");
                chip.style.setProperty("--tag-hover-bg", bgColor);
                chip.style.setProperty("--tag-hover-text", getContrastColor(bgColor));
            }
        }
        // --- LE TRACEUR DE SOURIS POUR LE HALO VERT ---
        else if (filterKey === "chapter") {
            chip.addEventListener("mousemove", (e) => {
                // Calcule la position (X, Y) relative de la souris à l'intérieur de la puce
                const rect = chip.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;
                // Envoie les coordonnées en direct au CSS
                chip.style.setProperty("--x", `${x}px`);
                chip.style.setProperty("--y", `${y}px`);
            });
        }

        chip.addEventListener("click", () => {
            activeFilters[filterKey] = v;
            applyFilters();
            closeDetailPane();
        });

        container.appendChild(chip);
    });
}

function renderClickableAuthors(container, authors) {
    container.innerHTML = "";
    if (!authors || authors.length === 0) return;

    authors.forEach((auth, index) => {
        const span = document.createElement("span");
        span.className = "pane-meta-author";
        span.textContent = auth;
        span.addEventListener("click", () => {
            activeFilters.author = auth;
            applyFilters();
            closeDetailPane();
        });
        container.appendChild(span);

        if (index < authors.length - 1) {
            container.appendChild(document.createTextNode(", "));
        }
    });
}

function openDetailPane(entry) {
    const coverWrap = document.getElementById("pane-cover-wrap");
    coverWrap.innerHTML = "";
    coverWrap.appendChild(BookCovers.buildCover(entry));

    document.getElementById("pane-title").textContent = entry.title || "Sans titre";

    const metaContainer = document.getElementById("pane-meta");
    metaContainer.innerHTML = "";

    if (entry.authors && entry.authors.length > 0) {
        renderClickableAuthors(metaContainer, entry.authors);
        metaContainer.appendChild(document.createTextNode(` · ${entry.pub_year} · ${formatItemType(entry.item_type)}`));
    } else {
        metaContainer.textContent = [entry.pub_year, formatItemType(entry.item_type)].filter(Boolean).join(" · ");
    }

    // la citation est produite par build_bibliography.py en HTML échappé (seul <em> y figure)
    document.getElementById("pane-citation").innerHTML = entry.citation || "";

    const link = document.getElementById("pane-link");
    if (entry.url) {
        link.href = entry.url;
        link.textContent = (entry.doi ? `doi:${entry.doi}` : "Accéder à la publication") + " ↗";
    }
    link.hidden = !entry.url;

    const abstractBlock = document.getElementById("pane-abstract-block");
    const abstractEl = document.getElementById("pane-abstract");
    const abstractToggle = document.getElementById("pane-abstract-toggle");
    if (entry.abstract) {
        abstractEl.textContent = entry.abstract;
        abstractEl.classList.remove("is-expanded");
        // le bouton n'apparaît que si le texte est effectivement tronqué
        requestAnimationFrame(() => {
            abstractToggle.hidden = abstractEl.scrollHeight <= abstractEl.clientHeight + 2;
            abstractToggle.textContent = "Lire la suite";
        });
    }
    abstractBlock.hidden = !entry.abstract;

    const quoteWrap = document.getElementById("pane-quote-wrap");
    if (entry.best_quote) {
        document.getElementById("pane-quote").textContent = entry.best_quote;
    }
    quoteWrap.hidden = !entry.best_quote;

    renderChips(document.getElementById("pane-tags"), entry.tags, "tag");
    renderChips(document.getElementById("pane-framework"), entry.framework, "framework");
    renderChips(document.getElementById("pane-chapter"), entry.thesis_chapter, "chapter");

    const relatedBlock = document.getElementById("pane-related-block");
    const relatedList = document.getElementById("pane-related");
    relatedList.innerHTML = "";

    relatedBlock.hidden = !(entry.related_pubs && entry.related_pubs.length > 0);
    if (!relatedBlock.hidden) {

        entry.related_pubs.forEach(pub => {
            const li = document.createElement("li");

            const targetFile = pub.target_file || pub;
            const displayText = pub.display || pub;

            const match = allEntries.find(e => e.source_file === targetFile || e.citekey === targetFile);

            if (match) {
                const btn = document.createElement("button");
                btn.textContent = displayText;
                btn.addEventListener("click", () => openDetailPane(match));
                li.appendChild(btn);
            } else {
                li.textContent = displayText;
            }
            relatedList.appendChild(li);
        });
    }

    document.getElementById("detail-pane").classList.add("is-open");
    document.getElementById("detail-pane").inert = false;
    document.getElementById("detail-overlay").classList.add("is-open");
}

function closeDetailPane() {
    document.getElementById("detail-pane").classList.remove("is-open");
    // fermé, le panneau reste dans la page (hors écran) : inert le retire du parcours
    // au clavier et des technologies d'assistance
    document.getElementById("detail-pane").inert = true;
    document.getElementById("detail-overlay").classList.remove("is-open");
}

document.getElementById("pane-abstract-toggle").addEventListener("click", () => {
    const el = document.getElementById("pane-abstract");
    const expanded = el.classList.toggle("is-expanded");
    document.getElementById("pane-abstract-toggle").textContent = expanded ? "Réduire" : "Lire la suite";
});

document.getElementById("pane-close-btn").addEventListener("click", closeDetailPane);
document.getElementById("detail-overlay").addEventListener("click", closeDetailPane);
document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeDetailPane();
});

const searchInput = document.getElementById("search-input");
if (searchInput) {
    searchInput.addEventListener("input", (e) => {
        activeFilters.search = e.target.value;
        applyFilters();
    });
}

function renderBiblioList(entries) {
    const container = document.getElementById("bibliography-list");
    const toolsContainer = document.getElementById("tools-list");
    container.innerHTML = "";
    toolsContainer.innerHTML = "";

    entries.forEach(entry => {
        const item = document.createElement("div");
        item.className = "biblio-entry";
        item.setAttribute("role", "button");
        item.setAttribute("tabindex", "0");

        const citationLine = document.createElement("p");
        citationLine.className = "biblio-entry-citation";
        citationLine.innerHTML = entry.citation || entry.title || "Sans titre";

        const metaLine = document.createElement("p");
        metaLine.className = "biblio-entry-meta";

        const metaBits = [formatItemType(entry.item_type), ...(entry.thesis_chapter || [])].filter(Boolean);
        metaLine.textContent = metaBits.join(" · ");

        item.append(citationLine, metaLine);
        item._entry = entry;

        item.addEventListener("click", () => openDetailPane(entry));
        item.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                openDetailPane(entry);
            }
        });

        (entry.section === "tools" ? toolsContainer : container).appendChild(item);
    });
}

function buildChapterFilters(entries) {
    const chapters = new Set();
    entries.forEach(e => (e.thesis_chapter || []).forEach(c => chapters.add(c)));
    const order = chapterMeta.map(c => c.label);
    const rank = c => (order.indexOf(c) === -1 ? 999 : order.indexOf(c));
    const sorted = Array.from(chapters).sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
    const fullTitle = c => (chapterMeta.find(m => m.label === c) || {}).title || c;

    const container = document.getElementById("chapter-filters");
    if (!container) return;
    container.innerHTML = "";

    const allPill = document.createElement("button");
    allPill.type = "button";
    allPill.className = "chapter-pill active";
    allPill.textContent = "Tous";
    allPill.dataset.chapter = "all";
    container.appendChild(allPill);

    sorted.forEach(chapter => {
        const pill = document.createElement("button");
        pill.type = "button";
        pill.className = "chapter-pill";
        pill.textContent = chapter;
        pill.title = fullTitle(chapter);
        pill.dataset.chapter = chapter;
        container.appendChild(pill);
    });

    container.querySelectorAll(".chapter-pill").forEach(pill => {
        pill.addEventListener("click", () => {
            activeFilters.chapter = pill.dataset.chapter;
            applyFilters();
        });
    });
}

function applyFilters() {
    const items = document.querySelectorAll("#bibliography-container .biblio-entry");
    // chaque mot de la requête doit apparaître quelque part (ET), dans n'importe quel ordre
    const searchTerms = normalizeSearch(activeFilters.search).split(" ").filter(Boolean);
    let visibleCount = 0;

    let visibleTools = 0;
    const mainTotal = allEntries.filter(e => e.section !== "tools").length;

    items.forEach(item => {
        const entry = item._entry;
        const isTool = entry.section === "tools";
        let isMatch = true;

        if (!isTool && activeFilters.chapter !== "all" && !(entry.thesis_chapter || []).includes(activeFilters.chapter)) {
            isMatch = false;
        }
        if (activeFilters.tag && !(entry.tags || []).includes(activeFilters.tag)) {
            isMatch = false;
        }
        if (activeFilters.framework && !(entry.framework || []).includes(activeFilters.framework)) {
            isMatch = false;
        }
        if (activeFilters.author && !(entry.authors || []).includes(activeFilters.author)) {
            isMatch = false;
        }
        if (searchTerms.length) {
            if (!entry._search) entry._search = buildSearchIndex(entry);
            if (!searchTerms.every(term => entry._search.includes(term))) {
                isMatch = false;
            }
        }

        item.classList.toggle("is-hidden-by-filter", !isMatch);
        if (isMatch) isTool ? visibleTools++ : visibleCount++;
    });

    document.getElementById("tools-section").hidden = visibleTools === 0;

    const countEl = document.getElementById("result-count");
    if (countEl) {
        countEl.textContent = visibleCount === mainTotal
            ? `${mainTotal} références`
            : `${visibleCount} / ${mainTotal} références`;
    }

    document.querySelectorAll(".chapter-pill").forEach(p => {
        p.classList.toggle("active", p.dataset.chapter === activeFilters.chapter);
    });

    updateActiveFiltersDisplay();
}

// ============ FENÊTRE DES MOTS-CLÉS ============
function buildTagBrowser() {
    const counts = {};
    allEntries.forEach(e => (e.tags || []).forEach(t => { counts[t] = (counts[t] || 0) + 1; }));

    const groups = {};
    Object.keys(counts).forEach(tag => {
        const g = tagGroupOf[getMatchKey(tag)] || "Other";
        (groups[g] = groups[g] || []).push(tag);
    });
    const order = [...tagGroupOrder, ...Object.keys(groups).filter(g => !tagGroupOrder.includes(g))];

    const wrap = document.getElementById("tag-browser-groups");
    wrap.innerHTML = "";
    order.filter(g => groups[g]).forEach(g => {
        const label = document.createElement("p");
        label.className = "tag-group-label";
        label.textContent = g;
        const chips = document.createElement("div");
        chips.className = "tag-group-chips";

        groups[g].sort((a, b) => a.localeCompare(b)).forEach(tag => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "tag-option";
            btn.dataset.tag = tag;
            const color = tagColorMap[getMatchKey(tag)];
            if (color) {
                // pastille et couleurs de survol : css/pages/bibliography.css (.tag-option.has-dot)
                btn.classList.add("has-dot");
                btn.style.setProperty("--dot", color);
                btn.style.setProperty("--dot-text", getContrastColor(color));
            }
            btn.innerHTML = `<span class="tag-option-dot"></span><span>${escapeHtml(tag)}</span><span class="tag-option-count">${counts[tag]}</span>`;

            btn.addEventListener("click", () => {
                // re-cliquer le tag actif le retire
                activeFilters.tag = activeFilters.tag === tag ? null : tag;
                applyFilters();
                closeTagBrowser();
            });
            chips.appendChild(btn);
        });
        wrap.append(label, chips);
    });

    // --- dernier groupe : les domaines (filtre "Domaine", une entrée peut en avoir plusieurs)
    const fieldCounts = {};
    allEntries.forEach(e => (e.framework || []).forEach(f => { fieldCounts[f] = (fieldCounts[f] || 0) + 1; }));
    const fields = Object.keys(fieldCounts).sort((a, b) => {
        const ra = fieldOrder.indexOf(a), rb = fieldOrder.indexOf(b);
        return (ra === -1 ? 999 : ra) - (rb === -1 ? 999 : rb) || a.localeCompare(b);
    });
    if (fields.length) {
        const label = document.createElement("p");
        label.className = "tag-group-label";
        label.textContent = FIELD_GROUP_LABEL;
        const chips = document.createElement("div");
        chips.className = "tag-group-chips";
        fields.forEach(field => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "tag-option is-field";
            btn.dataset.field = field;
            btn.innerHTML = `<span>${escapeHtml(field)}</span><span class="tag-option-count">${fieldCounts[field]}</span>`;
            btn.addEventListener("click", () => {
                activeFilters.framework = activeFilters.framework === field ? null : field;
                applyFilters();
                closeTagBrowser();
            });
            chips.appendChild(btn);
        });
        wrap.append(label, chips);
    }
}

function syncTagBrowser() {
    document.querySelectorAll(".tag-option").forEach(b => {
        const active = b.dataset.field
            ? b.dataset.field === activeFilters.framework
            : b.dataset.tag === activeFilters.tag;
        b.classList.toggle("is-active", active);
    });
}

function openTagBrowser() {
    syncTagBrowser();
    document.getElementById("tag-browser-panel").hidden = false;
    document.getElementById("tag-browser-btn").setAttribute("aria-expanded", "true");
}

function closeTagBrowser() {
    document.getElementById("tag-browser-panel").hidden = true;
    document.getElementById("tag-browser-btn").setAttribute("aria-expanded", "false");
}

document.getElementById("tag-browser-btn").addEventListener("click", (e) => {
    e.stopPropagation();
    document.getElementById("tag-browser-panel").hidden ? openTagBrowser() : closeTagBrowser();
});
document.getElementById("tag-browser-close").addEventListener("click", closeTagBrowser);
document.addEventListener("click", (e) => {
    if (!e.target.closest(".tag-browser")) closeTagBrowser();
});
document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeTagBrowser();
});

function updateActiveFiltersDisplay() {
    const display = document.getElementById("active-filters-display");
    if (!display) return;
    let uiFilters = [];

    if (activeFilters.tag) uiFilters.push(`Tag\u00a0: ${activeFilters.tag}`);
    if (activeFilters.framework) uiFilters.push(`Domaine\u00a0: ${activeFilters.framework}`);
    if (activeFilters.author) uiFilters.push(`Auteur\u00a0: ${activeFilters.author}`);

    if (uiFilters.length > 0) {
        display.innerHTML = `
        <span>Filtres actifs\u00a0: ${escapeHtml(uiFilters.join(' | '))}</span>
        <button id="clear-filters-btn" class="ml-2 text-xs border border-primary text-primary px-2 py-1 rounded hover:bg-primary hover:text-surface transition-colors">
            Effacer
        </button>
    `;
        display.classList.remove("hidden");
        display.classList.add("flex");

        document.getElementById("clear-filters-btn").addEventListener("click", () => {
            activeFilters.tag = null;
            activeFilters.framework = null;
            activeFilters.author = null;
            applyFilters();
        });
    } else {
        display.classList.add("hidden");
        display.classList.remove("flex");
        display.innerHTML = "";
    }
}

// --- The Master Load Sequence ---
async function loadBibliography() {
    const loadingMsg = document.getElementById("loading-message");
    let entries;

    try {
        entries = await BookCovers.fetchEntries(BIBLIOGRAPHY_JSON_PATH);
    } catch (err) {
        console.error("[bibliography] Impossible de charger la bibliographie :", err);
        if (loadingMsg) loadingMsg.textContent = "Erreur de chargement. Vérifiez que src/bibliography.json existe.";
        return;
    }

    if (!entries || entries.length === 0) {
        if (loadingMsg) loadingMsg.textContent = "Aucune entrée trouvée. Vérifiez que src/bibliography.json existe.";
        return;
    }

    try {
        const metaRes = await fetch(BIBLIOGRAPHY_META_PATH);
        if (metaRes.ok) {
            const meta = await metaRes.json();
            (meta.tags || []).forEach(item => {
                tagColorMap[getMatchKey(item.tag)] = item.color;
                tagGroupOf[getMatchKey(item.tag)] = item.group || "Other";
            });
            tagGroupOrder = meta.tag_groups || [];
            fieldOrder = meta.fields || [];
            chapterMeta = meta.chapters || [];
        }
    } catch (metaErr) {
        console.warn("[bibliography] Fichier bibliography-meta.json introuvable.", metaErr);
    }

    // We safely format strings inside arrays without mutating the raw item_type string
    entries = entries.map(entry => {
        if (entry.tags) {
            entry.tags = entry.tags.map(formatTag);
        }
        if (entry.framework) {
            entry.framework = entry.framework.map(formatFramework);
        }
        if (entry.thesis_chapter) {
            entry.thesis_chapter = entry.thesis_chapter.map(formatChapter);
        }
        return entry;
    });

    if (loadingMsg) loadingMsg.hidden = true;
    allEntries = entries;

    renderBiblioList(entries);
    buildChapterFilters(entries);
    buildTagBrowser();
    // filtre de chapitre passé dans l'URL : app-bibliography.html?chapter=Chapitre%203
    // (liens « Références de ce chapitre » du sommaire). Ignoré si aucune référence ne porte ce chapitre.
    const chapterParam = new URLSearchParams(location.search).get("chapter");
    if (chapterParam && allEntries.some(e => (e.thesis_chapter || []).includes(chapterParam))) {
        activeFilters.chapter = chapterParam;
    }
    applyFilters();
    const key = decodeURIComponent(location.hash.slice(1));
    if (key) {
        const match = allEntries.find(e => e.citekey === key);
        if (match) openDetailPane(match);
    }
}

document.addEventListener("DOMContentLoaded", loadBibliography);
