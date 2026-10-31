/** pages/py-scripts.js
 * -------------------------------------------------------------
 * Page Scripts Python : affichage du code source des scripts
 * (coloration Prism, chargée en <script> classique par la page),
 * puis terminal interactif.
 *
 * Pour ajouter un nouveau script au terminal :
 *   1. Créer js/terminal/scripts/mon-script.js (copier corpus-stats.js
 *      comme modèle et appeler registerTerminalScript({...}) dedans).
 *   2. L'importer ci-dessous, à la place voulue : l'ordre des import
 *      est l'ordre des pastilles dans le terminal.
 * -------------------------------------------------------------
 */

import "../core/layout.js";
import "../components/annex-rail.js";
import { scriptsManifest } from "../data/py-scripts-manifest.js";
import { escapeHtml } from "../core/text.js";

// Scripts du terminal, dans l'ordre des pastilles
import "../terminal/scripts/corpus-stats.js";
import "../terminal/scripts/count-speeches.js";
import "../terminal/scripts/full-cleaner.js";
import "../terminal/scripts/corpus-profile.js";
import "../terminal/scripts/nlp-count-demo.js";
import "../terminal/scripts/uber-anova.js";
import "../terminal/scripts/uber-bootstrap.js";
import "../terminal/scripts/cochran.js";
import "../terminal/scripts/keywords-compare.js";
import "../terminal/scripts/fear-lexicon.js";
import "../terminal/scripts/coloc-kappa.js";
import "../terminal/scripts/medical-metaphors.js";
import "../terminal/engine.js";

// Chargement du code source de chaque script, affiché en accordéon
async function fetchCode(script) {
    try {
        const response = await fetch(script.filepath);
        if (response.ok) return await response.text();
        return `# Fichier introuvable à l'emplacement : ${script.filepath}\n# Assurez-vous que le dossier et le fichier existent.`;
    } catch (error) {
        console.error("Erreur Fetch:", error);
        return 'Erreur de chargement du code.';
    }
}

async function loadPythonScripts() {
    const container = document.getElementById('scripts-container');
    let htmlContent = '';

    // les fichiers sont demandés en parallèle ; l'ordre d'affichage reste celui du manifeste
    const codes = await Promise.all(scriptsManifest.map(fetchCode));
    scriptsManifest.forEach((script, i) => {
        const codeContent = codes[i];

        // Création des badges tags
        const tagsHtml = script.tags.map(tag =>
            `<span class="bg-primary-container text-on-primary-container px-3 py-1 text-xs font-label uppercase tracking-wider rounded">${escapeHtml(tag)}</span>`
        ).join('');

        // Construction de la carte avec <details> et <summary>
        htmlContent += `
        <details class="group bg-surface-container-low border border-outline-variant/30 rounded-xl overflow-hidden shadow-sm transition-all duration-300">
            <summary class="bg-surface-container-high px-8 py-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 cursor-pointer list-none [&::-webkit-details-marker]:hidden hover:bg-surface-container-highest transition-colors">
                <div class="flex items-center gap-4">
                    <span class="material-symbols-outlined text-primary transition-transform duration-300 group-open:rotate-90">chevron_right</span>
                    <h3 class="font-headline text-2xl font-semibold text-primary">${escapeHtml(script.title)}</h3>
                </div>
                <div class="flex flex-wrap gap-2">
                    ${tagsHtml}
                </div>
            </summary>

            <div class="p-8 border-t border-outline-variant/30">
                <p class="text-on-surface-variant mb-6 text-justify">${escapeHtml(script.description)}</p>
                <div class="relative group">
                    <pre class="rounded-lg shadow-inner text-sm !m-0 !bg-[#1d1f21]"><code class="language-python">${escapeHtml(codeContent)}</code></pre>
                </div>
            </div>
        </details>`;
    });

    container.innerHTML = htmlContent;
    Prism.highlightAll();
}

// Lancement au chargement de la page
document.addEventListener('DOMContentLoaded', loadPythonScripts);
