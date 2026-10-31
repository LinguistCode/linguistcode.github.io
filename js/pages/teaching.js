/** pages/teaching.js
 * -------------------------------------------------------------
 * Page Enseignement : cartes d'établissement, bibliothèque de cours
 * et fenêtre de détail d'un cours.
 * -------------------------------------------------------------
 */

import "../core/layout.js";
import { allCourses, uniNames } from "../data/courses.js";
import { escapeHtml } from "../core/text.js";

let currentUni = '';
let lastTrigger = null;

// Nettoie les entrées de listes : retire les tirets initiaux et ignore les placeholders ("-", "X", "").
function cleanList(items) {
    return (items || [])
        .map(item => String(item).replace(/^[\s\-–—]+/, '').trim())
        .filter(item => item && item.toUpperCase() !== 'X');
}

function fillList(listId, items) {
    const list = document.getElementById(listId);
    const block = document.getElementById(`${listId}-block`);
    const clean = cleanList(items);
    list.innerHTML = '';
    clean.forEach(text => {
        const li = document.createElement('li');
        li.className = 'flex gap-3';
        const dash = document.createElement('span');
        dash.className = 'text-primary shrink-0';
        dash.textContent = '—';
        const content = document.createElement('span');
        content.textContent = text;
        li.append(dash, content);
        list.appendChild(li);
    });
    block.hidden = clean.length === 0;
}

function updateLibrary(uniKey, { scroll = true } = {}) {
    const courses = allCourses[uniKey];
    if (!courses) return;
    currentUni = uniKey;

    // État sélectionné des cartes
    document.querySelectorAll('.uni-card').forEach(card => {
        const selected = card.dataset.uni === uniKey;
        card.classList.toggle('is-selected', selected);
        card.querySelector('.uni-card-btn').setAttribute('aria-pressed', String(selected));
    });

    // En-tête de la bibliothèque
    document.getElementById('library-uni').textContent = uniNames[uniKey];
    document.getElementById('library-count').textContent =
        `· ${courses.length} cours`;

    // Livres
    const booksGrid = document.getElementById('books-grid');
    booksGrid.innerHTML = courses.map(course => {
        const lineColor = course.text.includes('fixed') ? 'border-tertiary-fixed/30' : 'border-primary/20';
        return `
            <li class="book-slot animate-fade-in">
                <button type="button" class="book ${course.bg} ${course.text} ${course.border}"
                    data-course="${escapeHtml(course.id)}" aria-haspopup="dialog">
                    <span class="w-full border-t border-b ${lineColor} py-3 text-center">
                        <span class="text-xs tracking-[0.25em] uppercase opacity-80">${escapeHtml(course.code)}</span>
                    </span>
                    <span class="font-headline text-2xl text-center leading-tight">${escapeHtml(course.title)}</span>
                    <span class="flex flex-col items-center gap-3">
                        <span class="material-symbols-outlined text-4xl" aria-hidden="true">${escapeHtml(course.icon)}</span>
                        <span class="book-cue">Voir le détail
                            <span class="material-symbols-outlined text-sm" aria-hidden="true">arrow_forward</span>
                        </span>
                    </span>
                </button>
            </li>`;
    }).join('');

    if (scroll) {
        const section = document.getElementById('library-section');
        const top = section.getBoundingClientRect().top;
        // On ne défile que si la bibliothèque n'est pas déjà bien visible
        if (top > window.innerHeight * 0.6 || top < 0) {
            section.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }
}

function openModal(uniKey, courseId, trigger) {
    const course = allCourses[uniKey].find(c => c.id === courseId);
    if (!course) return;
    const modal = document.getElementById('course-modal');
    lastTrigger = trigger || null;

    document.getElementById('modal-title').textContent = course.title;
    document.getElementById('modal-course-code').textContent = course.code;
    document.getElementById('modal-icon').textContent = course.icon;
    document.getElementById('modal-uni').textContent = uniNames[uniKey];

    const desc = document.getElementById('modal-description');
    desc.textContent = course.description || '';
    desc.hidden = !course.description;

    fillList('modal-objectives', course.objectives);
    fillList('modal-bibliography', course.bibliography);
    fillList('modal-teachingmaterial', course.teachingmaterial);

    modal.classList.remove('hidden');
    document.body.classList.add('overflow-hidden');
    document.getElementById('modal-close').focus();
}

function closeModal() {
    const modal = document.getElementById('course-modal');
    if (modal.classList.contains('hidden')) return;
    modal.classList.add('hidden');
    document.body.classList.remove('overflow-hidden');
    if (lastTrigger) lastTrigger.focus();
}

document.addEventListener('DOMContentLoaded', () => {
    // Cartes d'établissement
    document.querySelectorAll('.uni-card').forEach(card => {
        card.querySelector('.uni-card-btn').addEventListener('click', () => updateLibrary(card.dataset.uni));
    });

    // Livres (délégation d'événements)
    document.getElementById('books-grid').addEventListener('click', e => {
        const book = e.target.closest('.book');
        if (book) openModal(currentUni, book.dataset.course, book);
    });

    // Fermeture de la modale : fond, bouton, touche Échap
    document.querySelectorAll('[data-close-modal]').forEach(el => el.addEventListener('click', closeModal));
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape') closeModal();
    });

    // Établissement affiché par défaut : carte marquée data-default
    const first = document.querySelector('.uni-card[data-default]') || document.querySelector('.uni-card');
    if (first) updateLibrary(first.dataset.uni, { scroll: false });
});
