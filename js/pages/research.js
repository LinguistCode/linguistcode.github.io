/** pages/research.js
 * -------------------------------------------------------------
 * Page Recherche : dépliage de la liste des communications et carrousel
 * des interventions dans les médias.
 * -------------------------------------------------------------
 */

import "../core/layout.js";

// Fonction pour gérer l'affichage de toutes les communications dans research.html
function initCommsToggle() {
    const toggleBtn = document.getElementById('toggle-comms-btn');
    const extraComms = document.getElementById('extra-comms');

    if (toggleBtn && extraComms) {
        toggleBtn.addEventListener('click', () => {
            const isHidden = extraComms.classList.contains('hidden');

            if (isHidden) {
                // Afficher le reste
                extraComms.classList.remove('hidden');
                // Changer le texte et l'icône du bouton
                toggleBtn.innerHTML = `
                    Réduire
                    <span class="material-symbols-outlined text-sm">expand_less</span>
                `;
            } else {
                // Cacher le reste
                extraComms.classList.add('hidden');
                // Remettre le texte et l'icône par défaut
                toggleBtn.innerHTML = `
                    Afficher tout
                    <span class="material-symbols-outlined text-sm">expand_more</span>
                `;

                // Optionnel : faire remonter la vue un peu plus haut pour ne pas être perdu en fermant
                toggleBtn.closest('section').scrollIntoView({ behavior: 'smooth' });
            }
        });
    }
}


// Fonction pour le carousel des médias (défilement infini au survol)
function initMediaCarousel() {
    const track = document.getElementById('carousel-track');
    const carousel = document.getElementById('media-carousel');
    const scrollLeftBtn = document.getElementById('scroll-left');
    const scrollRightBtn = document.getElementById('scroll-right');

    if (!track || !carousel || !scrollLeftBtn || !scrollRightBtn) return;

    // 1. Cloner les éléments pour l'effet de boucle infinie
    const items = Array.from(track.children);
    items.forEach(item => {
        const clone = item.cloneNode(true);
        track.appendChild(clone);
    });

    let isScrolling = false;
    let scrollDirection = 0;
    const scrollSpeed = 2; // Vitesse de défilement

    const scrollLoop = () => {
        if (!isScrolling) return;

        // La largeur de la moitié du track correspond à la largeur de nos 5 items originaux
        const halfWidth = track.scrollWidth / 2;

        // Si on essaie de scroller vers la gauche alors qu'on est au tout début (0)
        // On se téléporte instantanément au milieu (le début des clones) pour continuer
        if (scrollDirection === -1 && carousel.scrollLeft <= 0) {
            carousel.scrollLeft += halfWidth;
        }

        // On applique le défilement
        carousel.scrollLeft += scrollDirection * scrollSpeed;

        // Si on a scrollé vers la droite et qu'on dépasse la largeur de nos éléments originaux
        // On se téléporte instantanément au début pour créer la boucle
        if (scrollDirection === 1 && carousel.scrollLeft >= halfWidth) {
            carousel.scrollLeft -= halfWidth;
        }

        requestAnimationFrame(scrollLoop);
    };

    // Gestion du survol - Zone Gauche
    scrollLeftBtn.addEventListener('mouseenter', () => {
        isScrolling = true;
        scrollDirection = -1;
        requestAnimationFrame(scrollLoop);
    });
    scrollLeftBtn.addEventListener('mouseleave', () => {
        isScrolling = false;
    });

    // Gestion du survol - Zone Droite
    scrollRightBtn.addEventListener('mouseenter', () => {
        isScrolling = true;
        scrollDirection = 1;
        requestAnimationFrame(scrollLoop);
    });
    scrollRightBtn.addEventListener('mouseleave', () => {
        isScrolling = false;
    });

    // Défilement infini sur mobile
    carousel.addEventListener('scroll', () => {
        if (!isScrolling) {
            const halfWidth = track.scrollWidth / 2;
            if (carousel.scrollLeft <= 0) {
                carousel.scrollLeft += halfWidth;
            } else if (carousel.scrollLeft >= halfWidth) {
                carousel.scrollLeft -= halfWidth;
            }
        }
    });
}

initCommsToggle();
initMediaCarousel();
