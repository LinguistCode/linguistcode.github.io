/** games/who-said-it.js
 * -------------------------------------------------------------
 * « Who said it? » : une ligne de concordance (KWIC), trois présidents, une réponse.
 * Une partie = jusqu'à 10 extraits tirés au hasard dans QUOTES. Interface en anglais.
 * -------------------------------------------------------------
 */

import { QUOTES } from "../data/games-who-said-it.js";
import { shuffle, escapeHtml } from "./shared.js";

const ROUNDS = 10;
const PRESIDENTS = ["Bush", "Obama", "Trump"];

// "2002-01-29" → "29 January 2002"
const fmtDate = iso => new Date(`${iso}T12:00:00`).toLocaleDateString("en-GB",
    { day: "numeric", month: "long", year: "numeric" });

// Points de suspension seulement si l'extrait est coupé :
// à gauche s'il commence en minuscule, à droite s'il ne finit pas par une ponctuation forte
function renderKwic(q) {
    const lead = q.left && /^\p{Ll}/u.test(q.left) ? "…" : "";
    const tail = /[.!?]$/.test(q.right || q.node) ? "" : "…";
    return `${lead}${escapeHtml(q.left)}${q.left ? " " : ""}`
        + `<strong class="wsi-node">${escapeHtml(q.node)}</strong>`
        + `${escapeHtml(q.right)}${tail}`;
}

export function initWhoSaidIt(root) {
    let deck, idx, points, answered;

    root.innerHTML = `
        <p class="games-intro">Who said it: Bush, Obama or Trump?</p>
        <p class="wsi-progress"></p>
        <blockquote class="wsi-kwic"></blockquote>
        <div class="wsi-choices">
            ${PRESIDENTS.map(p => `<button type="button" class="games-btn wsi-choice" data-p="${p}">${p}</button>`).join("")}
        </div>
        <p class="wsi-feedback" aria-live="polite"></p>
        <button type="button" class="games-btn" data-action="next" hidden>Next</button>
    `;
    const progress = root.querySelector(".wsi-progress");
    const kwic = root.querySelector(".wsi-kwic");
    const choices = [...root.querySelectorAll(".wsi-choice")];
    const feedback = root.querySelector(".wsi-feedback");
    const nextBtn = root.querySelector("[data-action=next]");

    const start = () => {
        deck = shuffle(QUOTES).slice(0, ROUNDS);
        idx = 0;
        points = 0;
        show();
    };

    const show = () => {
        const q = deck[idx];
        answered = false;
        progress.textContent = `Quote ${idx + 1} / ${deck.length} · score ${points}`;
        kwic.innerHTML = renderKwic(q);
        kwic.hidden = false;
        choices.forEach(b => { b.hidden = false; b.disabled = false; b.classList.remove("is-right", "is-wrong"); });
        feedback.textContent = "";
        nextBtn.hidden = true;
        nextBtn.textContent = idx + 1 < deck.length ? "Next" : "See your score";
    };

    const end = () => {
        progress.textContent = "";
        kwic.hidden = true;
        choices.forEach(b => { b.hidden = true; });
        const ratio = points / deck.length;
        const verdict = ratio === 1 ? "The jury is unanimous: summa cum laude."
            : ratio >= 0.7 ? "The jury is convinced."
            : ratio >= 0.4 ? "Minor corrections required."
            : "Back to the corpus.";
        feedback.textContent = `Score: ${points} / ${deck.length}. ${verdict}`;
        nextBtn.textContent = "Play again";
        nextBtn.hidden = false;
    };

    root.querySelector(".wsi-choices").addEventListener("click", e => {
        const btn = e.target.closest(".wsi-choice");
        if (!btn || answered) return;
        answered = true;
        const q = deck[idx];
        const ok = btn.dataset.p === q.president;
        if (ok) points++;
        choices.forEach(b => {
            b.disabled = true;
            if (b.dataset.p === q.president) b.classList.add("is-right");
            else if (b === btn) b.classList.add("is-wrong");
        });
        const when = q.date ? `, ${fmtDate(q.date)}` : "";
        feedback.textContent = ok ? `Correct: ${q.president}${when}.` : `No: ${q.president}${when}.`;
        progress.textContent = `Quote ${idx + 1} / ${deck.length} · score ${points}`;
        nextBtn.hidden = false;
    });

    nextBtn.addEventListener("click", () => {
        if (!kwic.hidden && idx + 1 < deck.length) { idx++; show(); }
        else if (!kwic.hidden) end();
        else start();
    });

    start();
}
