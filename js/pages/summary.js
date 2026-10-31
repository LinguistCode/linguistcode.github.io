/** pages/summary.js
 * -------------------------------------------------------------
 * Sommaire commenté de la thèse (app-summary.html) : arbre dépliable
 * parties > chapitres > sections > sous-sections, recherche, plan avec
 * scroll spy, liens profonds.
 * -------------------------------------------------------------
 */

import "../core/layout.js";
import "../components/annex-rail.js";
// Le module de balisage ([[glossaire]], [@citekey|...], *italique*), importé sous le nom M
import * as M from "../core/thesis-markup.js";

// Le JSON avec tout le contenu du sommaire. C'est le seul fichier à toucher pour modifier les résumés.
const SUMMARY_JSON_PATH = "./src/thesis-summary.json";
// Page vers laquelle pointent les liens "Références de ce chapitre"
const BIBLIOGRAPHY_PAGE = "app-bibliography.html";

// Tous les textes de l'interface sont ici, rien en dur ailleurs.
// Pour la traduction : ajouter une clé "en" avec les mêmes champs, et passer <html lang="en">.
// Certains champs sont des functions parce qu'ils prennent un numéro (n).
const UI = {
    fr: {
        part: n => `Partie ${n}`,
        chapter: n => `Chapitre ${n}`,
        outline: "Plan",
        chapterRefs: "Références de ce chapitre",
        copyLink: "Copier le lien vers cette subdivision",
        copied: "Lien copié",
        results: n => `${n} résultat${n > 1 ? "s" : ""}`,   // gère le pluriel
        loadError: "Erreur de chargement. Vérifiez que src/thesis-summary.json existe."
    }
}[document.documentElement.lang] || null;   // je pioche la langue dans l'attribut lang du <html>

// Une couleur d'accent par partie, dans l'ordre : les couleurs elles-mêmes sont dans
// css/components/part-accents.css (classes part-accent-1 à part-accent-5).
// Si un jour j'ai plus de 5 parties, ça reboucle au début.
const PART_ACCENT_COUNT = 5;
const accentClass = partNo => `part-accent-${((partNo - 1) % PART_ACCENT_COUNT) + 1}`;

// Le registre central : chaque node de la page y est rangé par son id.
// Contenu de chaque entrée : { node (données du JSON), el (élément DOM), type, parent (id),
// haystack (texte normalisé pour la search), hasBody (true si le node peut se déplier) }.
// Quasiment toutes les functions plus bas passent par lui plutôt que de fouiller le DOM.
const index = new Map();
// Pendant une search, je mémorise ici ce qui était ouvert avant, pour tout remettre comme avant quand on vide le champ
let savedOpenState = null;

// Petit convertisseur pour "Partie I, II, III...". Je m'arrête à X, je n'aurai jamais plus de parties que ça.
function toRoman(n) {
    const map = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
    let out = "";
    map.forEach(([v, s]) => { while (n >= v) { out += s; n -= v; } });
    return out;
}

// ---------- numérotation et ancres ----------
// Je parcours tout l'arbre du JSON une fois au chargement et j'ajoute à chaque node des propriétés calculées,
// préfixées par _ pour ne pas les confondre avec ce que j'écris moi-même dans le JSON :
//   _type   : part / chapter / section / subsection (déduit de la profondeur)
//   _label  : le numéro affiché ("Partie II", "Chapitre 3", "3.2", "3.2.1")
//   _id     : l'ancre de l'URL (#partie-2, #chapitre-3, #s3-2, #s3-2-1)
//   _parent : l'id du node parent, pour remonter l'arbre
//   _accent : la classe de couleur héritée de la partie (part-accent-N)
// Comme c'est calculé, je n'ai jamais à numéroter à la main. Revers : si je déplace un chapitre, ses ancres changent.
// Pour figer une ancre, je mets un "id" explicite dans le JSON, il prend le dessus.
function annotate(parts) {
    let partNo = 0;
    let chapterNo = 0;   // compteur global : les chapitres continuent d'une partie à l'autre (1, 2 | 3, 4 | 5, 6)

    const annotateChapter = (ch, accent, partId) => {
        // "numbered": false dans le JSON = chapitre sans numéro (intro, conclusion), qui ne fait pas avancer le compteur
        const numbered = ch.numbered !== false;
        if (numbered) chapterNo++;
        Object.assign(ch, {
            _type: "chapter",
            _accent: accent,
            _parent: partId,
            _label: numbered ? UI.chapter(chapterNo) : "",
            _num: numbered ? String(chapterNo) : "",
            // sans numéro, je fabrique l'ancre à partir du titre ("Introduction" -> "introduction")
            _id: ch.id || (numbered ? `chapitre-${chapterNo}` : M.slugify(ch.title)),
            // _bib = le libellé exact du filtre de la bibliographie ("Chapitre 3"). Doit coller à thesis_chapter dans bibliography.json.
            _bib: ch.bib_chapter || (numbered ? `Chapitre ${chapterNo}` : null)
        });
        (ch.children || []).forEach((sec, i) => {
            // sections : 3.1, 3.2... (i commence à 0, d'où le +1)
            const secNo = numbered ? `${chapterNo}.${i + 1}` : `${i + 1}`;
            // ancre de la section ; je la garde aussi comme préfixe pour ses sous-sections
            const secPrefix = numbered ? `s${chapterNo}-${i + 1}` : `${ch._id}-${i + 1}`;
            Object.assign(sec, {
                _type: "section", _accent: accent, _parent: ch._id,
                _label: secNo, _id: sec.id || secPrefix
            });
            // sous-sections : 3.1.1, 3.1.2... Je m'arrête là, le rang 3 est le dernier niveau.
            (sec.children || []).forEach((sub, j) => {
                Object.assign(sub, {
                    _type: "subsection", _accent: accent, _parent: sec._id,
                    _label: `${secNo}.${j + 1}`, _id: sub.id || `${secPrefix}-${j + 1}`
                });
            });
        });
    };

    parts.forEach(p => {
        // Au premier niveau, "type": "chapter" = chapitre hors partie (intro, conclusion) : couleur par défaut, pas de parent
        if (p.type === "chapter") {
            annotateChapter(p, accentClass(1), null);
            return;
        }
        // Sinon c'est une vraie partie
        partNo++;
        const accent = accentClass(partNo);
        Object.assign(p, {
            _type: "part", _accent: accent,
            _label: UI.part(toRoman(partNo)),
            _num: toRoman(partNo),
            _id: p.id || `partie-${partNo}`
        });
        (p.children || []).forEach(ch => annotateChapter(ch, accent, p._id));
    });
}

// ---------- rendu ----------
// Une partie n'est pas dépliable : c'est juste un gros titre + résumé, avec ses chapitres en dessous.
// Je l'ai voulu comme ça pour que la structure générale de la thèse se lise d'un coup d'œil.
function buildPart(p) {
    const sec = document.createElement("section");
    // la classe part-accent-N pose la CSS variable --part-accent, que tous les enfants héritent automatiquement
    sec.className = `part ${p._accent}`;
    sec.id = p._id;

    const head = document.createElement("header");
    head.className = "part-head";
    // pour une partie, summary + details s'affichent toujours ensemble, vu qu'il n'y a rien à déplier
    // pas de chapeau "Partie I" : juste le numéro romain dans la marge, aligné sur les numéros de chapitre
    head.innerHTML =
        `<h2 class="part-title"><span class="part-num" aria-label="${M.escapeHtml(p._label)}">${p._num}</span>` +
        `<span class="part-title-text">${M.renderInline(p.title)}</span></h2>` +
        `<div class="part-summary">${M.renderBlock(p.summary)}${M.renderBlock(p.details)}</div>`;
    sec.appendChild(head);

    const list = document.createElement("div");
    list.className = "part-chapters";   // c'est ce conteneur qui porte le retrait sous le titre de partie
    (p.children || []).forEach(ch => list.appendChild(buildNode(ch)));
    sec.appendChild(list);

    // je l'enregistre quand même dans l'index pour la search et le plan
    index.set(p._id, {
        node: p, el: sec, type: "part", parent: null,
        haystack: M.normalize([p._label, p.title, M.stripMarkup(p.summary), M.stripMarkup(p.details)].join(" ")),
        hasBody: false
    });
    return sec;
}

// La même function construit chapitres, sections et sous-sections : elle s'appelle elle-même
// pour les children (recursion). Seule la classe CSS node--<type> change l'apparence selon le niveau.
function buildNode(n) {
    const children = n.children || [];
    // Un node n'est dépliable que s'il a quelque chose à montrer : des details, des children,
    // ou (pour un chapitre) le lien vers la bibliographie. Sinon pas de chevron, et le bouton est disabled.
    const hasBody = Boolean((n.details || "").trim()) || children.length > 0 || (n._type === "chapter" && n._bib);

    const wrap = document.createElement("div");
    wrap.className = `node node--${n._type} ${n._accent}`;
    wrap.id = n._id;   // c'est cet id que vise le hash de l'URL

    // Vraie hiérarchie de titres (h3/h4/h5) pour les screen readers et pour le plan du document
    const headingTag = { chapter: "h3", section: "h4", subsection: "h5" }[n._type];
    const bodyId = `${n._id}__body`;

    // Le header d'un node, c'est trois éléments côte à côte :
    //   1. le bouton (numéro + titre + chevron) : c'est lui qui déplie
    //   2. le résumé en une phrase, toujours visible
    //   3. l'icône de lien, qui n'apparaît qu'au hover
    // Le résumé est SORTI du bouton exprès : il contient des liens glossaire/biblio, et un <a> dans un <button>
    // c'est du HTML invalide (les clics se comportent n'importe comment). Pour la même raison, le titre passe par
    // renderPlain, qui garde l'italique mais neutralise les liens.
    const head = document.createElement("div");
    head.className = "node-head";
    head.innerHTML =
        `<${headingTag} class="node-heading">` +
        // aria-expanded / aria-controls : pour que les screen readers sachent que ça déplie, et quoi
        `<button type="button" class="node-toggle" aria-expanded="false" aria-controls="${bodyId}" ${hasBody ? "" : "disabled"}>` +
        // chapitre : le chiffre seul (gros, en serif) ; sections et sous-sections : 3.2, 3.2.1
        `<span class="node-number">${M.escapeHtml(n._type === "chapter" ? n._num : n._label)}</span>` +
        `<span class="node-title">${M.renderPlain(n.title)}</span>` +
        (hasBody ? `<span class="material-symbols-outlined node-chevron" aria-hidden="true">chevron_right</span>` : "") +
        `</button></${headingTag}>` +
        (n.summary ? `<div class="node-summary${hasBody ? " is-clickable" : ""}">${M.renderInline(n.summary)}</div>` : "") +
        `<a class="node-anchor" href="#${n._id}" title="${UI.copyLink}" aria-label="${UI.copyLink}">` +
        `<span class="material-symbols-outlined" aria-hidden="true">link</span></a>`;
    wrap.appendChild(head);

    // Confort : cliquer sur le résumé déplie aussi le node, sauf si
    // - on a cliqué sur un lien (on veut suivre le lien, pas déplier)
    // - on est en train de sélectionner du texte (pour un copier-coller, par exemple)
    const summaryEl = head.querySelector(".node-summary.is-clickable");
    if (summaryEl) {
        summaryEl.addEventListener("click", e => {
            if (e.target.closest("a") || window.getSelection().toString()) return;
            setOpen(n._id);
        });
    }

    if (hasBody) {
        // Le body = tout ce qui apparaît au dépliage. Caché par défaut avec l'attribut hidden
        // (plus propre que display:none en CSS : les screen readers l'ignorent aussi).
        const body = document.createElement("div");
        body.className = "node-body";
        body.id = bodyId;
        body.hidden = true;

        // 1. le résumé détaillé (chaque \n du JSON devient un paragraphe)
        if ((n.details || "").trim()) {
            const det = document.createElement("div");
            det.className = "node-details";
            det.innerHTML = M.renderBlock(n.details);
            body.appendChild(det);
        }

        // 2. les children, construits par la même function (c'est la recursion)
        if (children.length) {
            const list = document.createElement("div");
            list.className = "node-children";
            children.forEach(c => list.appendChild(buildNode(c)));
            body.appendChild(list);
        }
        // 3. pied de carte du chapitre : lien vers la biblio filtrée sur ce chapitre (?chapter=Chapitre%203)
        if (n._type === "chapter" && n._bib) {
            const refs = document.createElement("a");
            refs.className = "chapter-refs";
            refs.href = `${BIBLIOGRAPHY_PAGE}?chapter=${encodeURIComponent(n._bib)}`;
            refs.innerHTML = `<span class="material-symbols-outlined" aria-hidden="true">auto_stories</span>${UI.chapterRefs}`;
            body.appendChild(refs);
        }
        wrap.appendChild(body);

        head.querySelector(".node-toggle").addEventListener("click", () => setOpen(n._id));
    }

    // L'icône de lien : au lieu de naviguer, je copie l'URL complète (avec le hash) dans le clipboard
    // et je mets à jour l'URL de la barre d'adresse. Pratique pour envoyer un lien précis au jury.
    head.querySelector(".node-anchor").addEventListener("click", e => {
        e.preventDefault();
        const url = `${location.origin}${location.pathname}#${n._id}`;
        // replaceState plutôt que pushState : pas de nouvelle entrée dans l'historique, le bouton "retour" reste propre
        history.replaceState(null, "", `#${n._id}`);
        const a = e.currentTarget;
        // navigator.clipboard n'existe qu'en HTTPS (ou localhost). Si indisponible, je laisse tomber sans rien casser.
        (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject())
            .then(() => {
                // petit feedback visuel pendant 1,5 s, puis retour à l'état normal
                a.classList.add("is-copied");
                a.title = UI.copied;
                setTimeout(() => { a.classList.remove("is-copied"); a.title = UI.copyLink; }, 1500);
            })
            .catch(() => { });
    });

    // Enregistrement dans l'index. Le haystack contient numéro + titre + résumés, sans balisage, sans accents, en minuscules :
    // c'est dans ce texte-là que la search cherche ("anxiete" trouve donc "Anxiété").
    index.set(n._id, {
        node: n, el: wrap, type: n._type, parent: n._parent || null,
        haystack: M.normalize([n._label, n.title, M.stripMarkup(n.summary), M.stripMarkup(n.details)].join(" ")),
        hasBody
    });
    return wrap;
}

// Le plan (colonne de droite sur desktop, drawer sur mobile).
// Volontairement limité à parties > chapitres > sections : avec les sous-sections, ce serait illisible.
function buildOutline(parts) {
    const nav = document.getElementById("outline");
    let html = `<p class="outline-heading">${UI.outline}</p><ol>`;
    // une entrée de chapitre, avec la liste de ses sections juste en dessous
    // loose = chapitre hors partie (intro, conclusion) : affiché au même niveau que les parties
    const chapterItem = (ch, loose = false) => {
        // "Chapitre 3" -> "3. " : je retire tout ce qui n'est pas chiffre en tête, pour gagner de la place
        const label = ch._label ? `${ch._label.replace(/^\D+/, "")}. ` : "";
        // data-chapter sert au scroll spy, pour savoir de quel chapitre afficher les sections
        let li = `<li data-chapter="${ch._id}" class="${ch._accent}${loose ? " outline-loose" : ""}">` +
            `<a href="#${ch._id}" data-target="${ch._id}">${label}${M.escapeHtml(M.stripMarkup(ch.title))}</a>`;
        // sur desktop, la CSS ne montre ces sections que pour le chapitre en cours de lecture ; sur mobile, toutes
        if ((ch.children || []).length) {
            li += `<ol class="outline-sections">` +
                ch.children.map(s => `<li><a href="#${s._id}" data-target="${s._id}">${s._label} ${M.escapeHtml(M.stripMarkup(s.title))}</a></li>`).join("") +
                `</ol>`;
        }
        return li + `</li>`;
    };
    parts.forEach(p => {
        if (p._type === "chapter") {
            // intro / conclusion : directement au premier niveau du plan
            html += chapterItem(p, true);
        } else {
            // une partie : son label, puis la liste de ses chapitres
            html += `<li class="${p._accent}"><p class="outline-part-label"><a href="#${p._id}" data-target="${p._id}">${p._num}. ${M.escapeHtml(M.stripMarkup(p.title))}</a></p><ol>` +
                (p.children || []).map(ch => chapterItem(ch)).join("") + `</ol></li>`;
        }
    });
    nav.innerHTML = html + `</ol>`;

    // Un seul listener pour tout le plan (event delegation) au lieu d'un par lien.
    // J'intercepte le clic parce qu'un simple saut d'ancre ne déplierait pas les parents de la cible : reveal() s'en charge.
    nav.addEventListener("click", e => {
        const a = e.target.closest("a[data-target]");
        if (!a) return;
        e.preventDefault();
        closeOutlineDrawer();   // sur mobile, je referme le drawer pour voir où j'atterris
        reveal(a.dataset.target, true);
    });
}

// ---------- état ouvert / fermé ----------
// LA function qui ouvre ou ferme un node. Tout passe par elle (clics, expand all, search, liens profonds)
// pour que la classe CSS, aria-expanded et l'attribut hidden restent toujours synchronisés.
// Sans "force", elle bascule (toggle) ; avec force = true/false, elle impose l'état.
function setOpen(id, force) {
    const item = index.get(id);
    if (!item || !item.hasBody) return;   // rien à déplier : je sors sans rien faire
    const el = item.el;
    const open = force !== undefined ? force : !el.classList.contains("is-open");
    el.classList.toggle("is-open", open);
    // :scope > ... = enfant DIRECT seulement. Sans ça, je risque d'attraper le bouton ou le body d'un sous-node.
    el.querySelector(":scope > .node-head .node-toggle").setAttribute("aria-expanded", String(open));
    el.querySelector(":scope > .node-body").hidden = !open;
}

// boutons "Tout déplier" / "Tout replier"
function setAll(open) {
    index.forEach((item, id) => setOpen(id, open));
}

// Remonte la chaîne des parents grâce à _parent. Ex. pour "s3-1-1" -> ["s3-1", "chapitre-3", "partie-2"].
// Indispensable : on ne voit un node que si tous ses ancêtres sont ouverts.
function ancestorsOf(id) {
    const out = [];
    let p = index.get(id)?.parent;
    while (p) { out.push(p); p = index.get(p)?.parent; }
    return out;
}

// "Emmène-moi à ce node" : déplie tous ses ancêtres, le déplie lui-même, scrolle jusqu'à lui et le fait clignoter.
// Utilisé par le plan et par les liens profonds (#s3-2 dans l'URL).
function reveal(id, smooth) {
    const item = index.get(id);
    if (!item) return;
    ancestorsOf(id).forEach(a => setOpen(a, true));
    if (item.type !== "part") setOpen(id, true);
    // smooth pour un clic dans le plan ; instantané à l'arrivée sur la page (sinon on voit défiler toute la page)
    item.el.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
    // Astuce pour pouvoir relancer l'animation de flash même si la classe était déjà là :
    // je l'enlève, je force un reflow (lire offsetWidth oblige le navigateur à recalculer le layout), puis je la remets.
    item.el.classList.remove("is-flashed");
    void item.el.offsetWidth;
    item.el.classList.add("is-flashed");
    history.replaceState(null, "", `#${id}`);
}

// ---------- recherche ----------
// Logique : chaque mot tapé doit apparaître dans le haystack du node (ET entre les mots, dans n'importe quel ordre).
// Pour chaque node, trois cas où il reste visible :
//   - il matche lui-même
//   - un de ses descendants matche (il faut bien afficher le chemin jusqu'au résultat), et dans ce cas je le déplie
//   - un de ses ancêtres matche (si un chapitre matche, je garde ses sections visibles, mais repliées)
// Tout le reste est masqué.
function applySearch() {
    const terms = M.normalize(document.getElementById("summary-search").value).split(/\s+/).filter(Boolean);
    const count = document.getElementById("summary-count");

    // Champ vidé : je réaffiche tout et je restaure l'état d'ouverture d'avant la search
    if (!terms.length) {
        index.forEach(item => item.el.classList.remove("is-hidden-by-filter"));
        if (savedOpenState) {
            index.forEach((item, id) => setOpen(id, savedOpenState.has(id)));
            savedOpenState = null;
        }
        count.textContent = "";
        return;
    }

    // Premier caractère tapé : je prends une photo de ce qui est ouvert (une seule fois par search)
    if (!savedOpenState) {
        savedOpenState = new Set([...index].filter(([, it]) => it.el.classList.contains("is-open")).map(([id]) => id));
    }

    // les ids des nodes qui matchent vraiment
    const matches = new Set([...index].filter(([, it]) => terms.every(t => it.haystack.includes(t))).map(([id]) => id));
    // tous les ancêtres de ces matches = les nodes à déplier pour montrer le chemin
    const withMatchingDescendant = new Set();
    matches.forEach(id => ancestorsOf(id).forEach(a => withMatchingDescendant.add(a)));

    index.forEach((item, id) => {
        const underMatch = ancestorsOf(id).some(a => matches.has(a));
        const visible = matches.has(id) || withMatchingDescendant.has(id) || underMatch;
        item.el.classList.toggle("is-hidden-by-filter", !visible);
        setOpen(id, withMatchingDescendant.has(id));
    });

    // le compteur ne compte que les vrais matches, pas les ancêtres affichés pour le contexte
    count.textContent = UI.results(matches.size);
}

// ---------- plan : suivi du défilement ----------
// Scroll spy : surligne dans le plan l'endroit où je suis en train de lire.
// IntersectionObserver prévient quand un élément entre dans une zone de l'écran, sans écouter chaque événement scroll.
function setupScrollSpy() {
    const links = Array.from(document.querySelectorAll("#outline a[data-target]"));
    const linkFor = id => links.find(l => l.dataset.target === id);
    // je n'observe que ce qui figure dans le plan (parties, chapitres, sections), pas les sous-sections
    const targets = links.map(l => index.get(l.dataset.target)?.el).filter(Boolean);

    const observer = new IntersectionObserver(entries => {
        entries.forEach(e => {
            if (!e.isIntersecting) return;
            const id = e.target.id;
            const item = index.get(id);
            links.forEach(l => l.classList.remove("is-current"));
            linkFor(id)?.classList.add("is-current");
            // le "chapitre courant" décide quelles sections s'affichent dans le plan desktop :
            // si je suis dans une section, c'est son parent ; si je suis sur un chapitre, c'est lui ; sur une partie, aucun
            const chapterId = item.type === "section" ? item.parent : (item.type === "chapter" ? id : null);
            document.querySelectorAll("#outline li[data-chapter]").forEach(li =>
                li.classList.toggle("is-current-chapter", li.dataset.chapter === chapterId));
            // dans une section, je garde aussi le chapitre parent en surbrillance, pour savoir où je suis
            if (chapterId && item.type === "section") linkFor(chapterId)?.classList.add("is-current");
        });
        // rootMargin : la "zone active" est une bande entre 15 % et 25 % du haut de l'écran.
        // Un élément devient courant quand son haut passe dans cette bande, pas dès qu'il apparaît en bas.
    }, { rootMargin: "-15% 0px -75% 0px" });

    targets.forEach(t => observer.observe(t));
}

// ---------- tiroir mobile ----------
// Sur desktop ces deux functions ne servent à rien : le plan est déjà visible, et le bouton "Plan" est caché par la CSS.
// Sur mobile, le drawer glisse depuis la droite, avec un overlay grisé derrière.
function openOutlineDrawer() {
    document.getElementById("outline-panel").classList.add("is-open");
    document.getElementById("outline-overlay").classList.add("is-open");
    document.getElementById("outline-toggle").setAttribute("aria-expanded", "true");
}

function closeOutlineDrawer() {
    document.getElementById("outline-panel").classList.remove("is-open");
    document.getElementById("outline-overlay").classList.remove("is-open");
    document.getElementById("outline-toggle").setAttribute("aria-expanded", "false");
}

// ---------- chargement ----------
// Point d'entrée, lancé une fois le DOM prêt (voir tout en bas).
async function loadSummary() {
    const loadingMsg = document.getElementById("loading-message");
    let data;
    try {
        // Je charge en parallèle mon JSON et ce dont le module de markup a besoin (glossary.json + bibliography.json),
        // pour que les liens [[...]] et [@...] soient résolvables au moment du rendu.
        const [res] = await Promise.all([fetch(SUMMARY_JSON_PATH), M.load()]);
        // fetch ne lève pas d'erreur sur un 404 : sans ce test, c'est res.json() qui échouerait, avec un message trompeur
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        data = await res.json();
    } catch (err) {
        // JSON introuvable ou mal formé (une virgule en trop, typiquement) : message à l'écran, détail dans la console
        console.error("[summary] Impossible de charger le sommaire :", err);
        loadingMsg.textContent = UI.loadError;
        return;
    }

    const parts = data.parts || [];
    annotate(parts);   // numéros et ancres d'abord, le rendu en a besoin

    const tree = document.getElementById("summary-tree");
    tree.innerHTML = "";   // vire le message "Chargement..."
    // Les chapitres hors partie qui se suivent sont regroupés dans un même bloc, pour l'espacement.
    // Ça ne sert vraiment que si j'en mets plusieurs d'affilée ; intro et conclusion sont séparées par des parties.
    let looseList = null;
    parts.forEach(p => {
        if (p._type === "chapter") {
            if (!looseList) {
                looseList = document.createElement("div");
                looseList.className = "part";
                tree.appendChild(looseList);
            }
            looseList.appendChild(buildNode(p));
        } else {
            looseList = null;   // une vraie partie coupe le groupe en cours
            tree.appendChild(buildPart(p));
        }
    });

    // Le plan et le scroll spy APRÈS le rendu : ils ont besoin que les éléments existent dans le DOM et dans l'index
    buildOutline(parts);
    setupScrollSpy();

    // Branchement de tous les contrôles de la page
    document.getElementById("summary-search").addEventListener("input", applySearch);   // "input" = à chaque frappe
    // les boutons sont dans la colonne du plan ; sur mobile, je referme le tiroir pour voir le résultat
    document.getElementById("expand-all").addEventListener("click", () => { setAll(true); closeOutlineDrawer(); });
    document.getElementById("collapse-all").addEventListener("click", () => { setAll(false); closeOutlineDrawer(); });
    document.getElementById("outline-toggle").addEventListener("click", openOutlineDrawer);
    document.getElementById("outline-overlay").addEventListener("click", closeOutlineDrawer);   // clic à côté = fermeture
    document.addEventListener("keydown", e => { if (e.key === "Escape") closeOutlineDrawer(); });

    // Avant impression : je vide la search, sinon on imprimerait un sommaire filtré.
    // Le dépliage complet, lui, est géré par la CSS @media print.
    window.addEventListener("beforeprint", () => { document.getElementById("summary-search").value = ""; applySearch(); });

    // Liens profonds : si l'URL arrive avec un hash (#s3-2), j'ouvre et je scrolle jusqu'au node.
    // requestAnimationFrame = j'attends que le navigateur ait fini d'afficher la page, sinon le scroll tombe à côté.
    const openFromHash = () => {
        const id = decodeURIComponent(location.hash.slice(1));
        if (id && index.has(id)) requestAnimationFrame(() => reveal(id, false));
    };
    // hashchange : le même comportement si le hash change sans recharger la page (bouton retour, lien interne)
    window.addEventListener("hashchange", openFromHash);
    openFromHash();
}

document.addEventListener("DOMContentLoaded", loadSummary);
