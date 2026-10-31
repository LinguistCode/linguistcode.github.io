/** terminal/registry.js
 * -------------------------------------------------------------
 * Registre partagé des scripts exécutables dans le terminal.
 *
 * Chaque module de js/terminal/scripts/ enregistre un ou plusieurs
 * scripts via `registerTerminalScript(...)`. L'ordre d'enregistrement,
 * qui est l'ordre des pastilles, est celui des `import` dans
 * js/pages/py-scripts.js.
 *
 * Format attendu pour chaque script :
 * {
 *   id: "identifiant-unique",         // utilisé en interne
 *   pill: "nom_affiche.js",           // libellé du bouton dans le terminal
 *   command: "./nom_affiche.js ...",  // commande "fictive" affichée dans la barre de titre
 *   ready: true,                      // false = affiché grisé/verrouillé (pas encore porté)
 *   intro: [                          // lignes affichées à l'activation du script
 *     { text: "...", cls: "tl-comment" }
 *   ],
 *   renderForm() { return "...HTML..."; },   // construit le formulaire de saisie
 *   async run(scrollback) { ... }            // exécute le calcul et affiche le résultat
 * }
 * -------------------------------------------------------------
 */

export const terminalScripts = [];

export function registerTerminalScript(scriptDef) {
    if (terminalScripts.some(s => s.id === scriptDef.id)) {
        console.warn(`[scripts-registry] Un script avec l'id "${scriptDef.id}" existe déjà — ignoré.`);
        return;
    }
    terminalScripts.push(scriptDef);
}
