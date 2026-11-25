/** games/bingo.js
 * -------------------------------------------------------------
 * Bingo de soutenance : grille 5×5 tirée au hasard, case centrale offerte.
 * Bilingue (fr / en) : la langue se choisit avec deux drapeaux et ne change pas la grille.
 * La grille (indices dans BINGO_CELLS), les cases cochées et la langue sont gardées
 * dans le localStorage : un rechargement de page ne fait pas perdre la partie.
 * -------------------------------------------------------------
 */

import { BINGO_CELLS, BINGO_FREE } from "../data/games-bingo.js";
import { shuffle, store, escapeHtml } from "./shared.js";

const SIZE = 5;
const CENTER = Math.floor((SIZE * SIZE) / 2);
const FREE = -1; // indice réservé à la case centrale
const KEY = "jeux.bingo";
const LANG_KEY = "jeux.bingo.lang";

const UI = {
    fr: {
        intro: "Coche les cases quand elles arrivent. Une ligne, une colonne ou une diagonale&nbsp;: bingo (en silence).",
        reset: "Nouvelle grille",
        confirm: "Sûr ? Re-cliquer pour confirmer",
        pick: "Choisis ton camp",
    },
    en: {
        intro: "Tick the squares as they happen. A full row, column or diagonal: bingo (silently).",
        reset: "New card",
        confirm: "Sure? Click again to confirm",
        pick: "Pick your side",
    },
};

// Toutes les lignes gagnantes : 5 lignes, 5 colonnes, 2 diagonales
const LINES = (() => {
    const lines = [];
    for (let i = 0; i < SIZE; i++) {
        lines.push([...Array(SIZE)].map((_, j) => i * SIZE + j));
        lines.push([...Array(SIZE)].map((_, j) => j * SIZE + i));
    }
    lines.push([...Array(SIZE)].map((_, j) => j * SIZE + j));
    lines.push([...Array(SIZE)].map((_, j) => j * SIZE + (SIZE - 1 - j)));
    return lines;
})();

function newState() {
    const ids = shuffle(BINGO_CELLS.map((_, i) => i)).slice(0, SIZE * SIZE - 1);
    ids.splice(CENTER, 0, FREE);
    return { ids, checked: ids.map((_, i) => i === CENTER) };
}

function isValid(state) {
    return Array.isArray(state?.ids) && state.ids.length === SIZE * SIZE
        && Array.isArray(state.checked) && state.checked.length === SIZE * SIZE
        && state.ids.every((id, i) => (i === CENTER ? id === FREE : BINGO_CELLS[id] !== undefined));
}

export function initBingo(root) {
    let state = store.get(KEY);
    if (!isValid(state)) state = newState();
    let lang = store.get(LANG_KEY) === "en" ? "en" : "fr";

    root.innerHTML = `
        <div class="bingo-langs" role="radiogroup">
            <span class="bingo-langs-label"></span>
            <button type="button" role="radio" class="flag-btn" data-lang="fr" aria-label="Français">
                <span class="flag flag--fr"></span><span class="flag-mascot" aria-hidden="true">🥖</span>
            </button>
            <button type="button" role="radio" class="flag-btn" data-lang="en" aria-label="English">
                <span class="flag flag--us"></span><span class="flag-mascot" aria-hidden="true">🦅</span>
            </button>
        </div>
        <p class="games-intro bingo-intro"></p>
        <div class="bingo-grid" role="grid"></div>
        <p class="bingo-status" aria-live="polite"></p>
        <button type="button" class="games-btn games-btn--ghost" data-action="reset"></button>
    `;
    const langLabel = root.querySelector(".bingo-langs-label");
    const flags = [...root.querySelectorAll(".flag-btn")];
    const intro = root.querySelector(".bingo-intro");
    const grid = root.querySelector(".bingo-grid");
    const status = root.querySelector(".bingo-status");
    const resetBtn = root.querySelector("[data-action=reset]");

    const label = id => (id === FREE ? BINGO_FREE : BINGO_CELLS[id])[lang];

    const render = () => {
        const t = UI[lang];
        langLabel.textContent = t.pick;
        intro.innerHTML = t.intro;
        if (!armed) resetBtn.textContent = t.reset;
        flags.forEach(f => f.setAttribute("aria-checked", String(f.dataset.lang === lang)));

        grid.innerHTML = state.ids.map((id, i) => `
            <button type="button" role="gridcell" data-i="${i}"
                class="bingo-cell${state.checked[i] ? " is-checked" : ""}${i === CENTER ? " is-free" : ""}"
                aria-pressed="${state.checked[i]}">${escapeHtml(label(id))}</button>`).join("");

        const winning = LINES.filter(line => line.every(i => state.checked[i]));
        const winCells = new Set(winning.flat());
        grid.querySelectorAll(".bingo-cell").forEach(el => {
            el.classList.toggle("is-win", winCells.has(Number(el.dataset.i)));
        });
        status.textContent = winning.length === 0 ? ""
            : `BINGO${winning.length > 1 ? ` ×${winning.length}` : ""}${lang === "fr" ? "\u00a0!" : "!"}`;
        store.set(KEY, state);
    };

    flags.forEach(f => f.addEventListener("click", () => {
        lang = f.dataset.lang;
        store.set(LANG_KEY, lang);
        render();
    }));

    grid.addEventListener("click", e => {
        const cell = e.target.closest(".bingo-cell");
        if (!cell) return;
        const i = Number(cell.dataset.i);
        if (i === CENTER) return;
        state.checked[i] = !state.checked[i];
        render();
    });

    // Double confirmation sans boîte de dialogue : premier clic arme, second clic valide
    let armed = null;
    resetBtn.addEventListener("click", () => {
        if (!armed) {
            resetBtn.textContent = UI[lang].confirm;
            armed = setTimeout(() => { armed = null; resetBtn.textContent = UI[lang].reset; }, 3000);
            return;
        }
        clearTimeout(armed);
        armed = null;
        state = newState();
        render();
    });

    render();
}
