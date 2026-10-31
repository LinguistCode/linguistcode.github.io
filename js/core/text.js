/** core/text.js
 * -------------------------------------------------------------
 * Utilitaires de texte partagés.
 * -------------------------------------------------------------
 */

// Retire les accents (é -> e) : comparaisons et recherches insensibles aux accents.
export function stripAccents(value) {
    return String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

// Forme comparable d'une chaîne : sans accents, en minuscules, sans espaces autour.
export function normalize(value) {
    return stripAccents(value).toLowerCase().trim();
}

// Identifiant utilisable dans une URL : "Guerre contre la terreur" -> "guerre-contre-la-terreur".
export function slugify(value) {
    return normalize(value).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

// Échappe un texte destiné à être inséré dans du HTML (contenu ou attribut).
export function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}
