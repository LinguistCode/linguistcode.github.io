/**--keywords-compare.js--
 * -------------------------------------------------------------
 * Compare 3 fichiers .xlsx de keywords, calcule les intersections/différences (logique de Venn),
 * affiche les résultats dans le terminal et propose le même export JSON que le script Python original.
 * -------------------------------------------------------------
 */

import { registerTerminalScript } from "../registry.js";
import { TH } from "../helpers.js";

// Reproduit charger_keywords_excel() : lit la 1re feuille, extrait la colonne,
// nettoie (trim + minuscule), retire les vides, renvoie un Set.
async function loadKeywordsFromExcel(file, columnName) {
    const wb = await TH.readWorkbook(file);
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(sheet, { defval: "" });

    if (rows.length > 0 && !(columnName in rows[0])) {
        throw new Error(`Colonne "${columnName}" introuvable dans ${file.name}.`);
    }

    const set = new Set();
    for (const row of rows) {
        const v = String(row[columnName] ?? "").trim().toLowerCase();
        if (v) set.add(v);
    }
    return set;
}

function setDiff(a, ...others) {
    const union = new Set();
    others.forEach(s => s.forEach(v => union.add(v)));
    return new Set([...a].filter(v => !union.has(v)));
}

function setIntersect(...sets) {
    const [first, ...rest] = sets;
    return new Set([...first].filter(v => rest.every(s => s.has(v))));
}

function fmtList(set, maxShown = 30) {
    const arr = [...set].sort();
    if (arr.length === 0) return "(aucun)";
    if (arr.length <= maxShown) return arr.join(", ");
    return arr.slice(0, maxShown).join(", ") + ` … (+${arr.length - maxShown} autres, voir JSON)`;
}

function renderForm() {
    return `
    <div class="input-group">
        <label class="text-xs mb-1 block opacity-80">> Nom de la colonne des mots-clés</label>
        <input type="text" id="kc-column" class="terminal-input" value="Item" placeholder="ex: Item">
    </div>
    <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-2">
        <div class="input-group">
            <label class="text-xs mb-1 block opacity-80">> Fichier Président 1 (.xlsx)</label>
            <input type="file" id="kc-file1" accept=".xlsx,.xls" class="terminal-input">
        </div>
        <div class="input-group">
            <label class="text-xs mb-1 block opacity-80">> Fichier Président 2 (.xlsx)</label>
            <input type="file" id="kc-file2" accept=".xlsx,.xls" class="terminal-input">
        </div>
        <div class="input-group">
            <label class="text-xs mb-1 block opacity-80">> Fichier Président 3 (.xlsx)</label>
            <input type="file" id="kc-file3" accept=".xlsx,.xls" class="terminal-input">
        </div>
    </div>
    <button id="run-btn" class="terminal-btn w-full">EXECUTE --keywords-compare</button>`;
}

async function run(scrollback) {
    const columnName = document.getElementById("kc-column").value.trim() || "Item";
    const f1 = document.getElementById("kc-file1").files[0];
    const f2 = document.getElementById("kc-file2").files[0];
    const f3 = document.getElementById("kc-file3").files[0];

    if (!f1 || !f2 || !f3) {
        scrollback.print("[ERROR] Veuillez sélectionner les 3 fichiers .xlsx.", "tl-error");
        return;
    }

    try {
        await scrollback.thinking("chargement de SheetJS");
        await TH.loadScriptOnce(TH.SHEETJS_URL, "XLSX");

        await scrollback.thinking("lecture des fichiers .xlsx et extraction de la colonne");
        const [kw1, kw2, kw3] = await Promise.all([
            loadKeywordsFromExcel(f1, columnName),
            loadKeywordsFromExcel(f2, columnName),
            loadKeywordsFromExcel(f3, columnName)
        ]);

        await scrollback.printTyped(
            `> Mots chargés : Président 1 (${kw1.size}), Président 2 (${kw2.size}), Président 3 (${kw3.size})`,
            "tl-info", 6
        );

        const communsTous = setIntersect(kw1, kw2, kw3);
        const specifiquesP1 = setDiff(kw1, kw2, kw3);
        const specifiquesP2 = setDiff(kw2, kw1, kw3);
        const specifiquesP3 = setDiff(kw3, kw1, kw2);
        const partagesP1P2 = setDiff(setIntersect(kw1, kw2), kw3);
        const partagesP2P3 = setDiff(setIntersect(kw2, kw3), kw1);
        const partagesP1P3 = setDiff(setIntersect(kw1, kw3), kw2);

        scrollback.print("", "");
        scrollback.print("[RÉSULTATS]", "tl-highlight");
        scrollback.print(`-> Communs aux trois (${communsTous.size}) : ${fmtList(communsTous)}`, "tl-success");
        scrollback.print(`-> Spécifiques Président 1 (${specifiquesP1.size}) : ${fmtList(specifiquesP1)}`, "tl-success");
        scrollback.print(`-> Spécifiques Président 2 (${specifiquesP2.size}) : ${fmtList(specifiquesP2)}`, "tl-success");
        scrollback.print(`-> Spécifiques Président 3 (${specifiquesP3.size}) : ${fmtList(specifiquesP3)}`, "tl-success");
        scrollback.print(`-> Partagés P1 ∩ P2 (hors P3) (${partagesP1P2.size}) : ${fmtList(partagesP1P2)}`, "tl-success");
        scrollback.print(`-> Partagés P2 ∩ P3 (hors P1) (${partagesP2P3.size}) : ${fmtList(partagesP2P3)}`, "tl-success");
        scrollback.print(`-> Partagés P1 ∩ P3 (hors P2) (${partagesP1P3.size}) : ${fmtList(partagesP1P3)}`, "tl-success");
        scrollback.print("", "");

        const resultats = {
            metadonnees: {
                description: "Comparaison automatique des top keywords à partir de fichiers XLSX",
                total_distinct_p1: kw1.size,
                total_distinct_p2: kw2.size,
                total_distinct_p3: kw3.size
            },
            communs_aux_trois: [...communsTous].sort(),
            specifiques_president_1: [...specifiquesP1].sort(),
            specifiques_president_2: [...specifiquesP2].sort(),
            specifiques_president_3: [...specifiquesP3].sort(),
            partages_exclusifs_p1_p2: [...partagesP1P2].sort(),
            partages_exclusifs_p2_p3: [...partagesP2P3].sort(),
            partages_exclusifs_p1_p3: [...partagesP1P3].sort()
        };

        TH.appendDownloadLine("Export JSON prêt", "comparaison_keywords_presidents.json",
            new Blob([TH.pyJsonDump(resultats)], { type: "application/json" }));
    } catch (err) {
        scrollback.print(`[ERROR] ${err.message}`, "tl-error");
    }
}

registerTerminalScript({
    id: "keywords-compare",
    pill: "keywords_compare.js",
    command: "./keywords-compare.py",
    ready: true,
    intro: [
        { text: "Portage JS de keywords-compare.py — comparaison de 3 listes de keywords (.xlsx).", cls: "tl-comment" },
        { text: "Chargez les 3 fichiers, indiquez le nom de la colonne, puis exécutez.", cls: "tl-comment" }
    ],
    renderForm,
    run
});
