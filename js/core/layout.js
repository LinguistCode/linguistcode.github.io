/** core/layout.js
 * -------------------------------------------------------------
 * Éléments communs à toutes les pages : insère l'en-tête et le pied de page
 * (partials/header.html, partials/footer.html), signale le lien de navigation
 * actif, puis branche le menu mobile et le bouton de copie de l'e-mail.
 * Importé par chaque page (directement ou via son module js/pages/*.js).
 * -------------------------------------------------------------
 */

import { fetchFragment } from "./fragments.js";

document.addEventListener("DOMContentLoaded", () => {
    // 1. Fonction pour charger les composants HTML
    const loadComponent = async (id, file) => {
        const element = document.getElementById(id);
        if (element) {
            try {
                element.innerHTML = await fetchFragment(file);
            } catch (error) {
                console.error(`Erreur lors du chargement de ${file}:`, error);
            }
        }
    };

    // 2. Logique de gestion du lien de navigation actif
    const setActiveLink = () => {
        const path = window.location.pathname;
        let page = path.split("/").pop();
        if (page === "" || page === "index.html") page = "index.html";

        const navLinks = document.querySelectorAll('.nav-link');

        navLinks.forEach(link => {
            const linkPage = link.getAttribute('data-page');

            // styles des deux états : css/tailwind.input.css (.nav-link)
            link.classList.toggle('is-active', linkPage === page);
        });
    };

    // 3. Charger les composants, puis initialiser les scripts
    Promise.all([
        loadComponent('header-placeholder', 'partials/header.html'),
        loadComponent('footer-placeholder', 'partials/footer.html')
    ]).then(() => {
        setActiveLink();
        initMobileMenu();
        initCopyEmail();
    });
});

// Ré-initialisation du menu mobile
function initMobileMenu() {
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    const navLinks = document.getElementById('nav-links');
    if (mobileMenuBtn && navLinks) {
        const menuIcon = mobileMenuBtn.querySelector('.material-symbols-outlined');
        mobileMenuBtn.addEventListener('click', () => {
            navLinks.classList.toggle('hidden');
            navLinks.classList.toggle('flex');
            menuIcon.textContent = navLinks.classList.contains('hidden') ? 'menu' : 'close';
        });
    }
}

// Boutons de copie de l'adresse e-mail (pied de page, et « Me contacter » sur la page Recherche)
function initCopyEmail() {
    const emailToCopy = 'aurelienamet+contact@linguist.fr';
    document.querySelectorAll('[data-copy-email]').forEach(btn => {
        btn.addEventListener('click', async () => {
            try {
                await navigator.clipboard.writeText(emailToCopy);
                const toast = document.createElement('div');
                toast.textContent = 'Email copié\u00a0!';
                toast.className = 'fixed bottom-6 right-6 bg-emerald-700 text-white text-sm px-4 py-2 rounded shadow-lg z-[100]';
                document.body.appendChild(toast);
                setTimeout(() => toast.remove(), 2200);
            } catch (err) {
                alert('Impossible de copier l\'email. Veuillez le copier manuellement\u00a0: ' + emailToCopy);
            }
        });
    });
}
