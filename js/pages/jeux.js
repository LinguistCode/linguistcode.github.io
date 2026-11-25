/** pages/jeux.js
 * -------------------------------------------------------------
 * Page cachée jeux.html : onglets Bingo / Feardle / Who said it?
 * L'onglet actif suit le fragment d'URL (#bingo, #feardle, #who),
 * ce qui permet un QR code ou un lien direct vers un jeu précis.
 * -------------------------------------------------------------
 */

import { initBingo } from "../games/bingo.js";
import { initFeardle } from "../games/feardle.js";
import { initWhoSaidIt } from "../games/who-said-it.js";

const panels = {
    bingo: initBingo,
    feardle: initFeardle,
    who: initWhoSaidIt,
};

const tabs = [...document.querySelectorAll(".games-tabs [data-tab]")];

const activate = id => {
    if (!panels[id]) id = "bingo";
    tabs.forEach(t => t.setAttribute("aria-selected", String(t.dataset.tab === id)));
    Object.keys(panels).forEach(k => { document.getElementById(k).hidden = k !== id; });
};

Object.entries(panels).forEach(([id, init]) => init(document.getElementById(id)));

tabs.forEach(t => t.addEventListener("click", () => {
    history.replaceState(null, "", `#${t.dataset.tab}`);
    activate(t.dataset.tab);
}));
window.addEventListener("hashchange", () => activate(location.hash.slice(1)));
activate(location.hash.slice(1));
