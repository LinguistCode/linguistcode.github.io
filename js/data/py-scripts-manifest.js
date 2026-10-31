/** data/py-scripts-manifest.js
 * -------------------------------------------------------------
 * Scripts Python présentés sur la page Scripts (titre, description,
 * mots-clés, chemin du fichier dans py_scripts/).
 * -------------------------------------------------------------
 */

// Mettre ici les informations et le chemin vers scripts .py
export const scriptsManifest = [
    {
        title: "Nettoyage et renommage du corpus",
        description: "Traitement des fichiers bruts de l'American Presidency Project\u00a0: renommage normalisé (initiale du président, date, titre), suppression des cinq lignes d'en-tête et des annotations de réaction du public entre crochets. Deux rapports JSON recensent les marqueurs de locuteur (« The President: ») et les crochets inattendus, à vérifier manuellement.",
        tags: ["Python", "Regex", "JSON"],
        filepath: "./py_scripts/full-cleaner.py"
    },
    {
        title: "Comptage des discours",
        description: "Décompte récursif des fichiers texte d'un dossier du corpus, utilisé pour contrôler l'intégrité du corpus après chaque étape de traitement.",
        tags: ["Python", "Pathlib"],
        filepath: "./py_scripts/count-speeches.py"
    },
    {
        title: "Profil lexical du corpus (tokenisation regex)",
        description: "Calcul du nombre de tokens, du nombre de types et de l'indice de richesse lexicale Über sur l'ensemble des fichiers d'un dossier, avec une tokenisation par expression régulière (lettres uniquement), et export JSON des résultats.",
        tags: ["Python", "Regex", "JSON"],
        filepath: "./py_scripts/corpus-profile-maker.py"
    },
    {
        title: "Comptage Tokens/Types et Über Index via spaCy",
        description: "Analyse NLP d'un corpus de fichiers texte\u00a0: tokenisation linguistique avec spaCy, comptage des tokens et types uniques, calcul de l'indice de richesse lexicale Über, avec export JSON des résultats. Une version démonstrative de ce pipeline est disponible dans le terminal ci-dessous (spaCy n'a pas d'équivalent JavaScript exécutable côté navigateur).",
        tags: ["Python", "spaCy", "NLP"],
        filepath: "./py_scripts/NLP-count.py"
    },
    {
        title: "Fréquence relative, Index Über & Log-vraisemblance",
        description: "Outil interactif en ligne de commande calculant trois statistiques sur les corpus Bush / Obama / Trump / Full et sur le corpus de référence enTenTen\u00a0: fréquence relative normalisée, indice de richesse lexicale Über, et test de keyness par log-vraisemblance (G²) avec p-value.",
        tags: ["Python", "SciPy", "Statistiques"],
        filepath: "./py_scripts/helper_v3.py"
    },
    {
        title: "Comparaison de la richesse lexicale par blocs (ANOVA)",
        description: "Découpage de chaque corpus présidentiel en blocs de 10 000 tokens et calcul de l'indice Über par bloc. Les trois distributions sont comparées par une ANOVA à un facteur, suivie d'un test post-hoc de Tukey HSD lorsque la différence globale est significative.",
        tags: ["Python", "SciPy", "Statistiques"],
        filepath: "./py_scripts/corpus-uber-p.py"
    },
    {
        title: "Test bootstrap sur l'indice Über",
        description: "Comparaison de l'indice Über de deux textes par rééchantillonnage bootstrap (10 000 itérations)\u00a0: intervalles de confiance à 95 % et p-value unilatérale de la différence.",
        tags: ["Python", "NumPy", "Statistiques"],
        filepath: "./py_scripts/uber_bootstrap.py"
    },
    {
        title: "Calculateur d'Échantillon (Formule de Cochran)",
        description: "Calcul de la taille d'échantillon statistiquement représentative pour une population finie, avec ajustement du score Z, de la proportion présumée et de la marge d'erreur tolérée.",
        tags: ["Python", "Statistiques", "Échantillonnage"],
        filepath: "./py_scripts/cochran.py"
    },
    {
        title: "Comparaison des Keywords entre Présidents",
        description: "Chargement de trois listes de keywords (fichiers Excel), puis calcul des ensembles communs, spécifiques et partagés par paire via la logique des ensembles (Venn), avec export JSON structuré des résultats.",
        tags: ["Python", "Pandas", "JSON"],
        filepath: "./py_scripts/keywords-compare.py"
    },
    {
        title: "Repérage lexical avec le NRC Emotion Intensity Lexicon",
        description: "Identification des mots d'un texte présents dans le NRC Emotion Intensity Lexicon (Mohammad 2018), avec leur fréquence et leur score d'intensité, triés par fréquence décroissante.",
        tags: ["Python", "Lexique", "CLI"],
        filepath: "./py_scripts/fear_lexicon.py"
    },
    {
        title: "Valence et émotion des collocations",
        description: "Attribution automatique d'une valence (positive, négative ou neutre) à chaque collocation d'un fichier Excel, avec VADER et, à défaut, SentiWordNet, ainsi que de l'émotion dominante selon le lexique NRC (NRCLex).",
        tags: ["Python", "NLTK", "VADER"],
        filepath: "./py_scripts/coloc_eval.py"
    },
    {
        title: "Fiabilité de l'annotation automatique (kappa de Cohen)",
        description: "Comparaison des valences attribuées automatiquement avec l'annotation manuelle\u00a0: taux d'accord, kappa de Cohen interprété selon la grille de Landis & Koch (1977), matrice de confusion et détail des désaccords.",
        tags: ["Python", "OpenPyXL", "Statistiques"],
        filepath: "./py_scripts/coloc_eval_kappa.py"
    },
    {
        title: "Classification des métaphores de la maladie",
        description: "Classifieur littéral / métaphorique / ambigu appliqué aux concordances KWIC du champ lexical de la maladie, fondé sur des marqueurs lexicaux, des patrons syntaxiques spaCy (« the cancer of… », « infected by… ») et une heuristique des noms abstraits. Inclut des tests de régression et le calcul de la fiabilité inter-annotateurs (précision, rappel, F1, kappa de Cohen).",
        tags: ["Python", "spaCy", "Pandas"],
        filepath: "./py_scripts/disease_metaphor_v1.py"
    }
];
