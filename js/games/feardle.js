/** games/feardle.js
 * -------------------------------------------------------------
 * Feardle : Wordle à longueur variable sur les lexèmes de la peur et les mots émotifs.
 * 6 essais ; la grille prend la longueur du mot tiré. Toute suite de lettres
 * de la bonne longueur est acceptée (pas de dictionnaire de validation).
 * Clavier physique et clavier à l'écran (QWERTY). Interface en anglais.
 * -------------------------------------------------------------
 */

import { FEAR_LEXEMES, EMOTIVE_WORDS } from "../data/games-feardle.js";
import { shuffle } from "./shared.js";

const TRIES = 6;
const MIN_LEN = 4;
const MAX_LEN = 9;
const POOL = [
    ...FEAR_LEXEMES.map(w => ({ word: w, kind: "a fear lexeme" })),
    ...EMOTIVE_WORDS.map(w => ({ word: w, kind: "an emotive word" })),
].filter(({ word }) => word.length >= MIN_LEN && word.length <= MAX_LEN && /^[a-z]+$/.test(word));
const KEY_ROWS = ["qwertyuiop", "asdfghjkl", "⏎zxcvbnm⌫"];

// Évaluation façon Wordle, lettres répétées comprises :
// on marque d'abord les lettres bien placées, puis les mal placées dans la limite du stock restant
function score(guess, target) {
    const res = Array(target.length).fill("absent");
    const stock = {};
    for (let i = 0; i < target.length; i++) {
        if (guess[i] === target[i]) res[i] = "correct";
        else stock[target[i]] = (stock[target[i]] || 0) + 1;
    }
    for (let i = 0; i < target.length; i++) {
        if (res[i] === "correct") continue;
        if (stock[guess[i]] > 0) { res[i] = "present"; stock[guess[i]]--; }
    }
    return res;
}

const RANK = { absent: 0, present: 1, correct: 2 };

export function initFeardle(root) {
    let deck = shuffle(POOL);
    let target, kind, rows, current, over, keyState;

    root.innerHTML = `
        <p class="games-intro">Guess the word in 6 tries. Green: right spot. Ochre: in the word, wrong spot.</p>
        <p class="feardle-meta"></p>
        <div class="feardle-board" aria-live="polite"></div>
        <p class="feardle-msg" aria-live="polite"></p>
        <div class="feardle-actions">
            <button type="button" class="games-btn games-btn--ghost" data-action="hint">Hint</button>
            <button type="button" class="games-btn" data-action="next" hidden>Next word</button>
        </div>
        <div class="feardle-keys"></div>
    `;
    const meta = root.querySelector(".feardle-meta");
    const board = root.querySelector(".feardle-board");
    const msg = root.querySelector(".feardle-msg");
    const keys = root.querySelector(".feardle-keys");
    const hintBtn = root.querySelector("[data-action=hint]");
    const nextBtn = root.querySelector("[data-action=next]");

    keys.innerHTML = KEY_ROWS.map(row => `<div class="feardle-keyrow">${[...row].map(k => {
        const label = k === "⏎" ? "Enter" : k === "⌫" ? "⌫" : k;
        const wide = k === "⏎" || k === "⌫" ? " is-wide" : "";
        return `<button type="button" class="feardle-key${wide}" data-key="${k}">${label}</button>`;
    }).join("")}</div>`).join("");

    const start = () => {
        if (!deck.length) deck = shuffle(POOL);
        ({ word: target, kind } = deck.pop());
        rows = [];
        current = "";
        over = false;
        keyState = {};
        meta.textContent = `${target.length} letters`;
        msg.textContent = "";
        hintBtn.hidden = false;
        nextBtn.hidden = true;
        board.style.setProperty("--cols", target.length);
        render();
    };

    const render = () => {
        let html = "";
        for (let r = 0; r < TRIES; r++) {
            const done = rows[r];
            const letters = done ? done.guess : r === rows.length ? current : "";
            html += `<div class="feardle-row">`;
            for (let c = 0; c < target.length; c++) {
                const ch = letters[c] || "";
                const cls = done ? ` is-${done.res[c]}` : ch ? " is-filled" : "";
                html += `<span class="feardle-tile${cls}">${ch}</span>`;
            }
            html += `</div>`;
        }
        board.innerHTML = html;
        keys.querySelectorAll(".feardle-key").forEach(el => {
            const st = keyState[el.dataset.key];
            el.className = `feardle-key${el.classList.contains("is-wide") ? " is-wide" : ""}${st ? ` is-${st}` : ""}`;
        });
    };

    const submit = () => {
        if (current.length !== target.length) {
            msg.textContent = `The word has ${target.length} letters.`;
            return;
        }
        const res = score(current, target);
        rows.push({ guess: current, res });
        [...current].forEach((ch, i) => {
            if (!keyState[ch] || RANK[res[i]] > RANK[keyState[ch]]) keyState[ch] = res[i];
        });
        const won = current === target;
        current = "";
        msg.textContent = "";
        if (won || rows.length === TRIES) {
            over = true;
            msg.innerHTML = won
                ? `Well done! <em>${target}</em> (${kind}), in ${rows.length} ${rows.length > 1 ? "tries" : "try"}.`
                : `Out of tries: it was <em>${target}</em> (${kind}).`;
            hintBtn.hidden = true;
            nextBtn.hidden = false;
        }
        render();
    };

    const press = k => {
        if (over) return;
        if (k === "⏎" || k === "enter") return submit();
        if (k === "⌫" || k === "backspace") current = current.slice(0, -1);
        else if (/^[a-z]$/.test(k) && current.length < target.length) current += k;
        else return;
        render();
    };

    keys.addEventListener("click", e => {
        const k = e.target.closest(".feardle-key");
        if (k) press(k.dataset.key);
    });
    hintBtn.addEventListener("click", () => {
        msg.textContent = `Hint: it is ${kind}.`;
        hintBtn.hidden = true;
    });
    nextBtn.addEventListener("click", start);

    // Le clavier physique ne joue que si l'onglet Feardle est visible
    document.addEventListener("keydown", e => {
        if (root.hidden || e.ctrlKey || e.metaKey || e.altKey) return;
        const k = e.key.toLowerCase();
        if (k === "enter" || k === "backspace" || /^[a-z]$/.test(k)) {
            e.preventDefault();
            press(k);
        }
    });

    start();
}
