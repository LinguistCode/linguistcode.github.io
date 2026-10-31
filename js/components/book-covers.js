/** components/book-covers.js
* -------------------------------------------------------------
 * Génère des couvertures de livre factices, déterministes (même citekey -> toujours la même couleur), à partir de bibliography.json.
 * Si une entrée a un cover_url, l'image réelle est utilisée à la place.
* -------------------------------------------------------------
 */

// Palette de reliures (toile de bibliothèque désaturée) : [couleur de base, ombre]
const SPINE_PALETTE = [
    ["#6b2b32", "#411a1f"], // oxblood
    ["#274b3f", "#152e26"], // vert forêt
    ["#22344f", "#141f30"], // marine
    ["#6b4f22", "#403014"], // ocre/moutarde
    ["#402a4a", "#26192c"], // prune
    ["#24474d", "#152b2f"], // sarcelle
];

// Hash déterministe simple (djb2) — même citekey => même résultat, toujours.
function hashString(str) {
    let hash = 5381;
    for (let i = 0; i < str.length; i++) {
        hash = ((hash << 5) + hash + str.charCodeAt(i)) >>> 0;
    }
    return hash;
}

function pickSpine(citekey) {
    const hash = hashString(citekey || "sans-citekey");
    const [base, shade] = SPINE_PALETTE[hash % SPINE_PALETTE.length];
    // légère variation de luminosité pour éviter les doublons trop identiques
    const jitter = 0.9 + ((hash >> 8) % 20) / 100; // 0.90 - 1.09
    return { base, shade, jitter };
}

// taille du titre selon sa longueur : css/components/book-covers.css
function titleSizeClass(title) {
    const len = (title || "").length;
    if (len > 70) return "is-very-long";
    if (len > 45) return "is-long";
    if (len > 25) return "is-medium";
    return "is-short";
}

function authorSurname(fullName) {
    if (!fullName) return "";
    const parts = fullName.trim().split(/\s+/);
    return parts[parts.length - 1];
}

function buildGeneratedCover(entry) {
    const { base, shade, jitter } = pickSpine(entry.citekey);
    const cover = document.createElement("div");
    cover.className = "book-cover is-generated";
    cover.style.setProperty("--bc-base", base);
    cover.style.setProperty("--bc-shade", shade);
    cover.style.setProperty("--bc-jitter", jitter.toFixed(2));

    const title = document.createElement("p");
    title.className = `book-cover-title ${titleSizeClass(entry.title)}`;
    title.textContent = entry.title || "Sans titre";

    const rule = document.createElement("div");
    rule.className = "book-cover-rule";

    const meta = document.createElement("p");
    meta.className = "book-cover-meta";
    const surnames = (entry.authors || []).map(authorSurname).join(", ");
    meta.textContent = [surnames, entry.pub_year].filter(Boolean).join(" · ");

    cover.append(title, rule, meta);
    return cover;
}

function buildRealCover(entry) {
    const cover = document.createElement("div");
    cover.className = "book-cover is-real";
    const img = document.createElement("img");
    img.src = entry.cover_url;
    img.alt = `Couverture\u00a0: ${entry.title || ""}`;
    img.loading = "lazy";
    // si l'image casse, on retombe sur la génération automatique
    img.onerror = () => {
        const fallback = buildGeneratedCover(entry);
        cover.replaceWith(fallback);
    };
    cover.appendChild(img);
    return cover;
}

function buildCover(entry) {
    return entry.cover_url ? buildRealCover(entry) : buildGeneratedCover(entry);
}

async function fetchEntries(jsonPath) {
    const res = await fetch(jsonPath);
    if (!res.ok) throw new Error(`HTTP ${res.status} (${jsonPath})`);
    return res.json();
}

export { buildCover, fetchEntries };
