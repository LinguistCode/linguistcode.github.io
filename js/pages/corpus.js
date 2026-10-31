/** pages/corpus.js
 * -------------------------------------------------------------
 * Inventaire du corpus : tableau des discours (index_corpus.json),
 * recherche par titre, filtres par année et par président.
 * -------------------------------------------------------------
 */

import "../core/layout.js";
import "../components/annex-rail.js";
import { driveFolders } from "../data/drive-folders.js";
import { escapeHtml } from "../core/text.js";

// Initialisation des variables
let corpusData = [];
const tableBody = document.getElementById('corpus-table-body');
const searchInput = document.getElementById('search-corpus');
const yearFilterSelect = document.getElementById('year-filter');
const filterButtons = document.querySelectorAll('.filter-btn');
const noResults = document.getElementById('no-results');

let currentFilter = 'all'; // Filtre Président
let currentYearFilter = 'all'; // Filtre Année
let searchQuery = '';

// Les dates "AAAA-MM-JJ" sont lues telles quelles : new Date() les interprète
// en UTC, ce qui les décale d'un jour pour les fuseaux à l'ouest de Greenwich.
function parseDate(dateString) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateString);
    return match ? { year: match[1], month: match[2], day: match[3] } : null;
}

// Formater les dates proprement (JJ/MM/AAAA)
function formatDate(dateString) {
    const date = parseDate(dateString);
    return date ? `${date.day}/${date.month}/${date.year}` : dateString;
}

function yearOf(dateString) {
    const date = parseDate(dateString);
    return date ? date.year : "";
}

// Peupler le menu déroulant des années dynamiquement
function populateYearFilter() {
    const years = new Set();
    corpusData.forEach(item => {
        const year = yearOf(item.date);
        if (year) years.add(year);
    });

    // Tri décroissant (de la plus récente à la plus ancienne)
    const sortedYears = Array.from(years).sort((a, b) => b - a);

    sortedYears.forEach(year => {
        const option = document.createElement('option');
        option.value = year;
        option.textContent = year;
        yearFilterSelect.appendChild(option);
    });
}

// Fonction d'affichage du tableau avec le double filtre
function renderTable() {
    tableBody.innerHTML = '';

    const filteredData = corpusData.filter(item => {
        const itemYear = yearOf(item.date);

        const matchesSpeaker = currentFilter === 'all' || item.president === currentFilter;
        const matchesYear = currentYearFilter === 'all' || itemYear === currentYearFilter;
        const matchesSearch = (item.title && item.title.toLowerCase().includes(searchQuery.toLowerCase())) ||
            (item.president && item.president.toLowerCase().includes(searchQuery.toLowerCase()));

        // L'élément doit valider les 3 conditions (Recherche ET Président ET Année)
        return matchesSpeaker && matchesSearch && matchesYear;
    });

    if (filteredData.length === 0) {
        noResults.classList.remove('hidden');
    } else {
        noResults.classList.add('hidden');

        filteredData.forEach(item => {
            const year = yearOf(item.date);

            const folderLink = (driveFolders[item.president] && driveFolders[item.president][year])
                ? driveFolders[item.president][year]
                : "#";

            const row = document.createElement('tr');
            row.className = "hover:bg-surface-container-low transition-colors duration-200";
            row.innerHTML = `
                <td class="py-4 px-6 font-mono text-xs whitespace-nowrap">${formatDate(item.date)}</td>
                <td class="py-4 px-6 font-semibold text-primary">${escapeHtml(item.president)}</td>
                <td class="py-4 px-6 font-medium text-on-surface">${escapeHtml(item.title)}</td>
                <td class="py-4 px-6 text-center">
                    <a href="${escapeHtml(folderLink)}" target="_blank" class="text-primary hover:text-secondary inline-flex items-center justify-center group" title="Ouvrir le dossier Drive de l'année ${year}">
                        <span class="material-symbols-outlined text-xl group-hover:scale-110 transition-transform">folder_open</span>
                    </a>
                </td>
            `;
            tableBody.appendChild(row);
        });
    }
}

// Écouteur : Barre de recherche
searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderTable();
});

// Écouteur : Menu déroulant des années
yearFilterSelect.addEventListener('change', (e) => {
    currentYearFilter = e.target.value;
    renderTable();
});

// Écouteur : Boutons de président
filterButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
        // styles des deux états : css/tailwind.input.css (.filter-btn)
        filterButtons.forEach(b => b.classList.toggle('is-active', b === btn));

        currentFilter = btn.getAttribute('data-filter');
        renderTable();
    });
});

// CHARGEMENT DU FICHIER JSON
async function loadCorpus() {
    try {
        tableBody.innerHTML = `<tr><td colspan="4" class="py-8 text-center text-outline italic">Chargement de la base de données...</td></tr>`;

        const response = await fetch('index_corpus.json');
        if (!response.ok) throw new Error("Impossible de charger le fichier JSON.");

        // une date porte un espace final dans index_corpus.json ("2001-10-07 ")
        corpusData = (await response.json()).map(item => ({ ...item, date: item.date.trim() }));

        const kpiSpeeches = document.getElementById('kpi-speeches');
        if (kpiSpeeches) kpiSpeeches.innerText = corpusData.length.toLocaleString('fr-FR');

        // On génère la liste des années AVANT de rendre le tableau
        populateYearFilter();
        renderTable();

    } catch (error) {
        console.error("Erreur lors du chargement :", error);
        tableBody.innerHTML = `<tr><td colspan="4" class="py-8 text-center text-error font-bold">Erreur\u00a0: Impossible de charger les données. Vérifiez que index_corpus.json est bien dans le même dossier.</td></tr>`;
    }
}

loadCorpus();
