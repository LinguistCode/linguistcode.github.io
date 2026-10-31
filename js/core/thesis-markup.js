/* -----------------------------------------------------------------
 * core/thesis-markup.js
 * Balisage partagé par les pages d'annexes :
 *   [[Terme]] / [[Terme|affiché]]  -> lien vers app-glossary.html#id
 *   [@citekey|affiché]             -> lien vers app-bibliography.html#citekey
 *   *texte*                        -> <em>texte</em>
 * Même syntaxe que dans glossary.json, pour ne pas avoir deux conventions à retenir.
 * Toujours appeler load() AVANT de rendre quoi que ce soit, sinon les deux Maps sont vides et aucun lien ne se résout.
 * -----------------------------------------------------------------
 */

// C'est un module : ses variables restent privées. Seules les fonctions marquées "export"
// sont visibles depuis les pages qui l'importent.
import { escapeHtml, normalize, slugify } from "./text.js";

// escapeHtml, normalize et slugify viennent de core/text.js (partagés avec le glossaire) ;
// je les réexporte pour que les pages n'aient qu'un import à faire.
export { escapeHtml, normalize, slugify };

// Les pages cibles des liens. Si je renomme une page, c'est ici que ça se change.
const GLOSSARY_PAGE = "app-glossary.html";
const BIBLIOGRAPHY_PAGE = "app-bibliography.html";

// Les deux tables de lookup, remplies par load() :
// - termsByName : nom normalisé du terme -> son entrée. Les aliases y sont aussi, pointant vers la même entrée,
//   donc [[9/11]] et [[11-Septembre]] mènent au même endroit.
// - biblioByKey : citekey Zotero -> l'entrée de bibliography.json
let termsByName = new Map();
let biblioByKey = new Map();

// Prépare un texte pour l'attribut title (la tooltip native au hover) : pas de balises HTML, pas de balisage à moi.
// Si max est donné, je tronque, en coupant au dernier mot complet pour ne pas finir au milieu d'un mot, puis j'ajoute " …".
// Les * deviennent &#42; : sinon la regex d'italique de renderInline, qui passe APRÈS, irait les chercher
// jusque dans l'attribut et casserait le HTML.
function toAttr(str, max) {
    let s = (str || "").replace(/<[^>]+>/g, "");   // les citations de bibliography.json contiennent des <em>
    s = stripMarkup(s);
    if (max && s.length > max) s = s.slice(0, max).replace(/\s+\S*$/, "") + " …";
    return escapeHtml(s).replace(/\*/g, "&#42;");
}

// Version texte brut : je ne garde que ce qui s'affiche à l'écran.
// [[Terme|affiché]] -> "affiché" (ou "Terme" s'il n'y a pas de |), [@clé|affiché] -> "affiché", *x* -> x.
// Sert à la search (pour qu'on ne trouve pas une citekey en tapant "brown") et au texte du plan.
export function stripMarkup(text) {
    return (text || "")
        .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (m, t, d) => d || t)
        .replace(/\[@([^\]|]+)\|([^\]]+)\]/g, (m, k, d) => d)
        .replace(/\*([^*\n]+)\*/g, "$1");
}

// La function principale : transforme une ligne de mon balisage en HTML avec les vrais liens.
// Ordre important : escapeHtml d'abord (mes [[ ]] et [@ ] n'utilisent aucun caractère qu'il touche, ils survivent),
// puis les liens glossaire, puis les liens biblio, et l'italique en dernier.
export function renderInline(text) {
    return escapeHtml(text)
        // [[Terme]] ou [[Terme|affiché]]. Décomposition de la regex :
        //   \[\[        les deux crochets ouvrants
        //   ([^\]|]+)   groupe 1 = le terme visé (tout sauf ] et |)
        //   (?:\|([^\]]+))?   facultatif : un | puis le groupe 2 = le texte affiché
        //   \]\]        les deux crochets fermants
        .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (match, targetRaw, displayRaw) => {
            const display = (displayRaw || targetRaw).trim();
            const entry = termsByName.get(normalize(targetRaw));
            if (!entry) {
                // terme absent du glossaire (faute de frappe, ou entrée pas encore écrite) :
                // j'affiche le texte sans lien, et je laisse un warning dans la console pour le retrouver
                console.warn(`[markup] terme absent du glossaire : ${targetRaw}`);
                return display;
            }
            // encodeURIComponent : par sécurité, si un id contient un caractère spécial
            // la tooltip montre les 220 premiers caractères de la définition
            return `<a class="gloss-ref" href="${GLOSSARY_PAGE}#${encodeURIComponent(entry.id)}" title="${toAttr(entry.definition, 220)}">${display}</a>`;
        })
        // [@citekey|affiché]. Ici le | est obligatoire : une citekey brute ("brownPoliteness...1987") ne s'affiche jamais telle quelle.
        .replace(/\[@([^\]|]+)\|([^\]]+)\]/g, (match, keyRaw, displayRaw) => {
            const key = keyRaw.trim();
            const display = displayRaw.trim();
            const ref = biblioByKey.get(key);
            if (!ref) {
                // citekey inconnue = sûrement une coquille, ou une référence pas encore exportée de Zotero
                console.warn(`[markup] citekey inconnue : ${key}`);
                return display;
            }
            // la tooltip montre la référence complète, sans troncature : c'est court
            return `<a class="bibref" href="${BIBLIOGRAPHY_PAGE}#${encodeURIComponent(key)}" title="${toAttr(ref.citation || ref.title)}">${display}</a>`;
        })
        // *texte* -> italique (pour les lexèmes surtout : *fear*, *terror*). [^*\n]+ = l'italique ne traverse jamais une ligne.
        .replace(/\*([^*\n]+)\*/g, "<em>$1</em>");
}

// Pour les titres placés dans un <button> : un <a> à l'intérieur d'un bouton est du HTML invalide.
// Je retire donc les liens (en gardant le texte affiché), mais je conserve l'italique, utile pour les lexèmes dans les titres.
export function renderPlain(text) {
    const noLinks = (text || "")
        .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (m, t, d) => d || t)
        .replace(/\[@([^\]|]+)\|([^\]]+)\]/g, (m, k, d) => d);
    return escapeHtml(noLinks).replace(/\*([^*\n]+)\*/g, "<em>$1</em>");
}

// Pour les textes longs (details) : chaque ligne du JSON (séparée par \n) devient un <p>.
// Les lignes vides sont ignorées, donc un \n\n ne crée pas de paragraphe fantôme.
export function renderBlock(text) {
    return (text || "")
        .split("\n")
        .map(l => l.trim())
        .filter(Boolean)
        .map(l => `<p>${renderInline(l)}</p>`)
        .join("");
}

// fetch + JSON, avec un filet de sécurité : si le fichier manque ou est cassé, je renvoie null au lieu de planter.
// Conséquence voulue : si glossary.json ou bibliography.json a un problème, la page s'affiche quand même, juste sans liens.
async function fetchJson(path) {
    try {
        const res = await fetch(path);
        // fetch ne lève pas d'erreur sur un 404, il faut vérifier res.ok à la main
        if (!res.ok) throw new Error(res.status);
        return await res.json();
    } catch (err) {
        console.warn(`[markup] ${path} indisponible, liens non résolus :`, err);
        return null;
    }
}

// Charge glossaire et bibliographie (en parallèle avec Promise.all) et remplit les deux tables de lookup.
// Les chemins ont des valeurs par défaut ; je ne les passe que si une page vit ailleurs que la racine du site.
export async function load({ glossaryPath = "./src/glossary.json", bibliographyPath = "./src/bibliography.json" } = {}) {
    const [glossary, bibliography] = await Promise.all([fetchJson(glossaryPath), fetchJson(bibliographyPath)]);

    termsByName = new Map();
    (glossary || []).forEach(e => {
        // même règle que dans pages/glossary.js : l'id du JSON s'il existe, sinon le slug du terme.
        // Il faut que ça reste identique des deux côtés, sinon les liens pointent dans le vide.
        const entry = { ...e, id: e.id || slugify(e.term) };
        termsByName.set(normalize(entry.term), entry);
        (entry.aliases || []).forEach(a => termsByName.set(normalize(a), entry));
    });

    biblioByKey = new Map((bibliography || []).map(e => [e.citekey, e]));
}
