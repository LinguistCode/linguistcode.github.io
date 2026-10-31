/** core/fragments.js
 * -------------------------------------------------------------
 * Chargement des fragments HTML partagés (dossier partials/).
 * -------------------------------------------------------------
 */

// Renvoie le HTML du fragment ; échoue si le fichier n'a pas pu être lu.
export async function fetchFragment(path) {
    const res = await fetch(path);
    if (!res.ok) throw new Error(`HTTP ${res.status} (${path})`);
    return res.text();
}
