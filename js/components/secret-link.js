/** components/secret-link.js
 * -------------------------------------------------------------
 * Annexe F verrouillée (easter-egg.html) : un mot de passe révèle le lien vers jeux.html.
 * Le mot de passe n'apparaît pas en clair : seule son empreinte SHA-256 est stockée.
 * Saisie normalisée avant comparaison : minuscules, sans accents, sans espaces ni ponctuation
 * (« Lovecraft », « love craft » et « LOVECRAFT » sont équivalents).
 * Un bouton « hint » discret déroule un petit dialogue en trois clics avant de donner l'indice.
 *
 * Changer le mot de passe : calculer l'empreinte de sa forme normalisée, par ex.
 *     printf '%s' lovecraft | sha256sum
 * et la coller dans PASSWORD_SHA256.
 *
 * Ce n'est pas une protection : jeux.html reste accessible à qui connaît son URL.
 * Une fois déverrouillé, le lien reste affiché sur ce navigateur (localStorage).
 * -------------------------------------------------------------
 */

const PASSWORD_SHA256 = "5b6a7da4ca3aba117e59f5383ab4cfe5e0a27dfbf5ecd6b1799690171a68751b"; // lovecraft
const TARGET = "jeux.html";
const UNLOCK_KEY = "lc-easter-egg-unlocked";

const WRONG = [
    "Reviewer 2 says no.",
    "Not significant (p > 0.05).",
    "Access denied. Please resubmit.",
    "Major revisions required.",
    "The jury is not convinced.",
];

// Bouton d'indice : chaque clic affiche le message et renomme le bouton (null = le bouton disparaît)
const HINT_STEPS = [
    { msg: "Are you sure? That’s kinda like cheating?", button: "Yes, I’m sure" },
    { msg: "That’s disappointing.", button: "Hint, please!?" },
    {
        msg: "Who said “That is not dead which can eternal lie, / And with strange aeons even death may die”?",
        button: null,
    },
];

const normalize = s => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]/g, "");

async function sha256(text) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
}

const isUnlocked = () => { try { return localStorage.getItem(UNLOCK_KEY) === "1"; } catch { return false; } };
const remember = () => { try { localStorage.setItem(UNLOCK_KEY, "1"); } catch { /* rien */ } };

export function initSecretLink(root) {
    if (!root) return;
    const form = root.querySelector(".egg-secret-form");
    const input = root.querySelector(".egg-secret-input");
    const msg = root.querySelector(".egg-secret-msg");
    const link = root.querySelector(".egg-secret-link");
    const hintBtn = root.querySelector(".egg-secret-hint");
    const hintMsg = root.querySelector(".egg-secret-hint-msg");
    let wrong = 0;
    let hintStep = 0;

    const reveal = () => {
        form.hidden = true;
        hintBtn.hidden = true;
        hintMsg.hidden = true;
        msg.textContent = "Access granted.";
        link.href = TARGET;
        link.hidden = false;
    };

    if (isUnlocked()) { reveal(); return; }

    // Les touches tapées dans le champ ne doivent pas piloter le jeu
    // (Espace, W, S, P, M sont écoutés sur window par easter-egg.js)
    ["keydown", "keyup"].forEach(type => input.addEventListener(type, e => e.stopPropagation()));

    hintBtn.addEventListener("click", () => {
        const step = HINT_STEPS[hintStep++];
        hintMsg.textContent = step.msg;
        if (step.button) hintBtn.textContent = step.button;
        else hintBtn.hidden = true;
    });

    form.addEventListener("submit", async e => {
        e.preventDefault();
        const guess = normalize(input.value);
        if (!guess) return;
        let ok = false;
        try { ok = (await sha256(guess)) === PASSWORD_SHA256; }
        catch { msg.textContent = "This browser cannot check the password."; return; }
        if (ok) { remember(); reveal(); return; }
        msg.textContent = WRONG[wrong++ % WRONG.length];
        input.select();
        form.classList.remove("is-wrong");
        void form.offsetWidth; // relance l'animation
        form.classList.add("is-wrong");
    });
}
