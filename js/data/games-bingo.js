/** data/games-bingo.js
 * -------------------------------------------------------------
 * Cases du bingo de soutenance (jeux.html), en français et en anglais.
 * Chaque grille tire 24 cases au hasard dans BINGO_CELLS ; la case centrale est BINGO_FREE.
 * Il faut au moins 24 entrées. La grille est mémorisée par position dans cette liste :
 * ajouter des cases à la fin ne casse pas les grilles en cours, en retirer ou en réordonner
 * force un nouveau tirage.
 * -------------------------------------------------------------
 */

export const BINGO_FREE = {
    fr: "Aurélien boit une gorgée d’eau",
    en: "Aurélien takes a sip of water",
};

export const BINGO_CELLS = [
    { fr: "« travail considérable »", en: "“a considerable piece of work”" },
    { fr: "« Merci pour ce travail »", en: "“Thank you for this work”" },
    { fr: "« petite remarque formelle »", en: "“a small point of form”" },
    { fr: "« coquilles »", en: "“typos”" },
    { fr: "« je serai bref »", en: "“I’ll be brief”" },
    { fr: "« ce n’est pas une critique »", en: "“this isn’t a criticism”" },
    { fr: "« question peut-être naïve »", en: "“perhaps a naive question”" },
    { fr: "« on aurait aimé… »", en: "“one would have liked…”" },
    { fr: "« pour aller plus loin »", en: "“to go further”" },
    { fr: "« dans un travail futur »", en: "“in future work”" },
    { fr: "« c’est très riche »", en: "“it’s very rich”" },
    { fr: "« publier »", en: "“publish”" },
    { fr: "Un membre du jury cite un numéro de page", en: "A jury member quotes a page number" },
    { fr: "Quelqu’un regarde l’heure", en: "Someone checks the time" },
    { fr: "Expressivité", en: "Expressivity" },
    { fr: "Un membre du jury feuillette le manuscrit", en: "A jury member leafs through the manuscript" },
    { fr: "Un membre du jury boit de l'eau", en: "A jury member drinks water" },
    { fr: "Il fait chaud dans la salle", en: "It's hot in the room" },
    { fr: "Membre du jury suggère une ref", en: "A jury member suggests a reference" },
    { fr: "Quelqu'un tousse ou eternue", en: "Someone coughs or sneezes" },
    { fr: "« Trump »", en: "“Trump”" },
    { fr: "« CMT »", en: "CMT" },
    { fr: "« Gros corpus »", en: "“Large Corpus”" },
    { fr: "« Analyse Critique de Discours »", en: "“Critical Discourse Analysis”" },
    { fr: "« Pourquoi ces trois présidents ? »", en: "“Why these three presidents?”" },
    { fr: "« Log-Likelihood »", en: "“Log-Likelihood”" },
    { fr: "« significatif »", en: "“significant”" },
    { fr: "« représentativité du corpus »", en: "“corpus representativeness”" },
    { fr: "« shell nouns »", en: "“shell nouns”" },
    { fr: "« cadres sémantiques »", en: "“semantic frames”" },
    { fr: "« appel à la peur »", en: "“fear appeal”" },
    { fr: "« manipulation »", en: "“manipulation”" },
    { fr: "« 11-Septembre »", en: "“9/11”" },
    { fr: "« Argumentation »", en: "“Argumentation”" },
    { fr: "« guerre contre la terreur »", en: "“war on terror”" },
    { fr: "« Lakoff »", en: "“Lakoff”" },
    { fr: "« Python »", en: "“Python”" },
    { fr: "« Quantitatif »", en: "“quantitative work”" },
    { fr: "« Statistique »", en: "“statistical analysis”" },
    { fr: "« les annexes »", en: "“the appendices”" },
    { fr: "« Métaphore »", en: "“Metaphor”" },
    { fr: "« Hyperbole »", en: "“Hyperbole”" },
    { fr: "« Et Biden ? »", en: "“What about Biden?”" },
    { fr: "« le COVID »", en: "“COVID”" },
    { fr: "« en tant que linguiste »", en: "“as a linguist”" },
    { fr: "Est-ce vrament une métaphore ?", en: "“Is that really a metaphor?”" },
    { fr: "peu convaincant", en: "“not very convincing”" },
    { fr: "« On regrette que... »", en: "“We regret that...”" },
    { fr: "c'est faux", en: "“that’s wrong" },
    { fr: "une maladresse / maladroit", en: "a misstep / clumsy" },
    { fr: "peu convaincant", en: "“not very convincing”" },
    { fr: "« Je vous remercie pour vos remarques »", en: "“Thank you for your comments”" },
];
