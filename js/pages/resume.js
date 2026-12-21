/** pages/resume.js
 * -------------------------------------------------------------
 * Page CV :
 *  1. remplit chaque <ul data-courses="clé"> avec les cours de
 *     js/data/courses.js (même source que la page Enseignement) ;
 *  2. met à jour les chiffres clés (data-count) : "courses" pour le
 *     nombre total de cours, sinon un sélecteur CSS dont on compte
 *     les éléments dans la page ;
 *  3. signale dans le sommaire la section en cours de lecture.
 * -------------------------------------------------------------
 */

import "../core/layout.js";
import { allCourses } from "../data/courses.js";

// 1. Listes de cours
document.querySelectorAll("ul[data-courses]").forEach(list => {
    const courses = allCourses[list.dataset.courses] || [];
    courses.forEach(({ code, title }) => {
        const li = document.createElement("li");
        const codeEl = document.createElement("span");
        codeEl.className = "cv-code";
        codeEl.textContent = code;
        const titleEl = document.createElement("span");
        titleEl.textContent = title;
        li.append(codeEl, titleEl);
        list.appendChild(li);
    });
});

// 2. Chiffres clés
const totalCourses = Object.values(allCourses).reduce((n, list) => n + list.length, 0);

document.querySelectorAll("[data-count]").forEach(el => {
    const key = el.dataset.count;
    const n = key === "courses" ? totalCourses : document.querySelectorAll(key).length;
    el.textContent = n;
    // Libellé au pluriel si besoin (data-plural sur le libellé)
    const label = el.nextElementSibling;
    if (n > 1 && label?.dataset.plural) label.textContent = label.dataset.plural;
});

// 3. Sommaire : section en cours de lecture
const tocLinks = [...document.querySelectorAll(".cv-toc a[href^='#']")];
const toc = document.querySelector(".cv-toc");

function setActive(id) {
    tocLinks.forEach(link => {
        const active = link.getAttribute("href") === `#${id}`;
        link.classList.toggle("is-active", active);
        if (active) {
            link.setAttribute("aria-current", "location");
            // sur mobile, le sommaire défile horizontalement : garder le lien actif visible
            const left = link.offsetLeft - (toc.clientWidth - link.offsetWidth) / 2;
            toc.scrollTo({ left, behavior: "smooth" });
        } else {
            link.removeAttribute("aria-current");
        }
    });
}

// Une section est « en cours » quand elle traverse une bande située juste sous le sommaire.
const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
        if (entry.isIntersecting) setActive(entry.target.id);
    });
}, { rootMargin: "-30% 0px -60% 0px" });

tocLinks.forEach(link => {
    const section = document.querySelector(link.getAttribute("href"));
    if (section) observer.observe(section);
});
