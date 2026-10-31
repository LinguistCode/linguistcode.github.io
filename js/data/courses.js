/** data/courses.js
 * -------------------------------------------------------------
 * Cours présentés sur la page Enseignement, par établissement.
 * -------------------------------------------------------------
 */

export const allCourses = {
    sorbonne: [
        {
            id: 's1',
            title: "Natures & Fonctions",
            code: "GRAM L1 S1",
            icon: "menu_book",
            bg: "bg-primary-container",
            text: "text-tertiary-fixed",
            border: "border-primary",
            description: "Apprendre à reconnaître précisément les mots et les groupes de mots, ainsi que leurs fonctions dans la phrase.",
            objectives: [
                "Maîtriser les critères de reconnaissance des parties du discours, lexicales et grammaticales.",
                "Identifier les groupes de mots (syntagmes et propositions) et leurs structures internes.",
                "Reconnaître les fonctions syntaxiques des mots, syntagmes et propositions."
            ],
            bibliography: [
                "Mignot, Élise. Linguistique anglaise. Paris, Armand Colin. « Portail », (2016)",
                "Lapaire, Jean-Rémi, Rotgé, Wilfrid. Linguistique et grammaire de l'anglais. Toulouse, PUM.« Amphi 7 - Langues », (2002)",
                "Rivière, Claude. Syntaxe simple - à l'usage des anglicistes. Paris, Ophrys. (2016)"

            ],
            teachingmaterial: [
                "Création d'exercices d'application et d'évaluations. Contenu théorique du cours harmonisé entre les groupes. "
            ],
        },
        {
            id: 's2',
            title: "Le Syntagme Verbal en Anglais",
            code: "GRAM L1 S2",
            icon: "menu_book",
            bg: "bg-primary-container",
            text: "text-tertiary-fixed",
            border: "border-primary",
            description: "Étude approfondie du syntagme verbal en anglais, de sa structure à son fonctionnement",
            objectives: [
                "Analyser la valence et la transitivité des verbes.",
                "Reconnaître et analyser les verbes à particules et les verbes à préposition.",
                "Comprendre les enjeux autour du temps et de l'aspect en anglais."
            ],
            bibliography: [
                "Mignot, Élise. Linguistique anglaise. Paris, Armand Colin. « Portail », (2016)",
                "Lapaire, Jean-Rémi, Rotgé, Wilfrid. Linguistique et grammaire de l'anglais. Toulouse, PUM.« Amphi 7 - Langues », (2002)",
                "Rivière, Claude. Syntaxe simple - à l'usage des anglicistes. Paris, Ophrys. (2016)"
            ],
            teachingmaterial: [
                "Création d'exercices d'application et d'évaluations. Contenu théorique du cours harmonisé entre les groupes. "
            ],
        },
        {
            id: 's3',
            title: "Introduction à la Phonétique de l'anglais",
            code: "PHONO L1 S1",
            icon: "graphic_eq",
            bg: "bg-[#f4f3f2]",
            text: "text-primary",
            border: "border-stone-300",
            description: "Étude du système phonologique de l'anglais.",
            objectives: [
                "Découverte de l'IPA.",
                "Règles générales de réalisation des voyelles accentuées.",
                "Introduction des notions d'accents primaires et secondaires.",
                "Paires minimales."
            ],
            bibliography: [
            ],
            teachingmaterial: [
                "Création d'exercices d'application et d'évaluations et de points théoriques. Brochure d'exercices et syllabus fournie."
            ],
        },
        {
            id: 's4',
            title: "Phonétique et Phonologie de l'anglais",
            code: "PHONO L1 S2",
            icon: "graphic_eq",
            bg: "bg-[#f4f3f2]",
            text: "text-primary",
            border: "border-stone-300",
            description: "Étude du système phonologique de l'anglais.",
            objectives: [
                "Sous-règles de réalisation des voyelles accentuées.",
                "Placement des accents primaires et secondaires dans les mots de 1 à 3 syllabes.",
                "Réalisation des digraphes",
                "Phénomène de réduction vocalique"

            ],
            bibliography: [
                "Mignot, Élise. Linguistique anglaise. Paris, Armand Colin. « Portail », (2016)",
            ],
            teachingmaterial: [
                "Création d'exercices d'application et d'évaluations et de points théoriques. Brochure d'exercices et syllabus fournie."
            ],
        },
        {
            id: 's5',
            title: "La structure informationnelle de l'énoncé",
            code: "GRAM L2 S2",
            icon: "menu_book",
            bg: "bg-primary-container",
            text: "text-tertiary-fixed",
            border: "border-primary",
            description: "Reconnaître les procédés qui permettent de modifier la forme d'une phrase et comprendre leur impact.",
            objectives: [
                "Reconnaître et analyser le passif, les dislocations, le clivage et l'extraposition.",
                "Comprendre et utiliser les notions de topic et focus.",
                "Introduction à la pragmatique gricéenne"
            ],
            bibliography: [
            ],
            teachingmaterial: [
                "Création d'exercices d'application et d'évaluations. Contenu théorique harmonisé entre les groupes."
            ],
        },
    ],

    sorbonne_nouvelle: [
        {
            id: 'sn1',
            title: "La Subjectivité dans la langue",
            code: "LING L1 S1",
            icon: "menu_book",
            bg: "bg-primary-container",
            text: "text-tertiary-fixed",
            border: "border-primary",
            description: "À travers l'étude de différents phénomènes et de plusieurs approches théoriques, le cours propose une réflexion sur les façons d'appréhender la présence de l'énonciateur dans le discours.",
            objectives: [
                "Comprendre la théorie de la relativité linguistique et ses limites.",
                "Comprendre les méthodes de recherche en linguistique.",
                "Reconnaître les marques de la deixis spatiale, temporelle et personnelle.",
                "Comprendre la création du sens et la distinction entre connotation et dénotation",
                "Maîtriser le passage du discours direct au discours indirect."
            ],
            bibliography: [
                "-"

            ],
            teachingmaterial: [
                "Création d'exercices d'application et d'évaluations. Contenu théorique du cours harmonisé entre les groupes. "
            ],
        },
        {
            id: 'sn2',
            title: "L'Intersubjectivité",
            code: "LING L1 S2",
            icon: "menu_book",
            bg: "bg-primary-container",
            text: "text-tertiary-fixed",
            border: "border-primary",
            description: "Ce cours d'introduction à la pragmatique s'inscrit dans la continuité du module LING L1 S1 en essayant de mettre à jour les enjeux de nos communications interpersonnelles.",
            objectives: [
                "Comprendre la distinction entre message explicite et implicite.",
                "Maîtriser les bases des théories de Grice, Searle et Austin.",
                "Arriver à reconnaître la façon dont l'organisation syntaxique de la phrase influence le message.",
                "Maîtriser le passif et la modalité ainsi que leurs implications dans le discours.",
                "Comprendre les enjeux principaux et les grandes théories de la politesse/impolitesse, puis s'en servir pour expliquer l'humour et la manipulation."
            ],
            bibliography: [
                "-"

            ],
            teachingmaterial: [
                "Création de points théoriques, d'exercices d'application et d'évaluations."
            ],
        },
        {
            id: 'sn3',
            title: "Critical Discourse Analysis",
            code: "LING/CIVI L2 S2",
            icon: "menu_book",
            bg: "bg-primary-container",
            text: "text-tertiary-fixed",
            border: "border-primary",
            description: "",
            objectives: [
                "Comprendre l'intérêt de la CDA dans l'analyse des discours publics.",
                "Développer des outils critiques permettant de lier les phénomènes linguistiques, rhétoriques et socio-politiques.",
                "Être capable de reconnaître et d'analyser les appels à l'émotion, à la crédibilité et à la raison, ainsi que les types aristotéliciens de discours.",
                "Être capable de reconnaître et d'analyser les métaphores (théories de la métaphore conceptuelle et scénarios politiques)",
                "Être capable de reconnaître et d'analyser plusieurs stratégies rhétoriques et les phénomènes linguistiques sur lesquels elles reposent.",
                "Mieux comprendre certains enjeux sociopolitiques du Royaume-Uni et des États-Unis au XXIe."
            ],
            bibliography: [
                "-Teun A. Van Dijk, ‘Principles of Critical Discourse Analysis’, 1993",
                "- Ruth Wodak, ‘Critical Discourse Analysis’, 2004",
                "- Piotr Cap, ‘Critical Discourse Analysis – Theories, Methodologies, Domains’, 2020",
                "- Musolff, Andreas, Political metaphor analysis: discourse and scenarios, London, UK ; New York, NY, USA: Bloomsbury Academic, 2016",
            ],
            teachingmaterial: [
                "Création de plusieurs semaines de cours sur différents thèmes imposés."
            ],
        },
        {
            id: 'sn4',
            title: "Introduction to CxG",
            code: "LING L3 S1",
            icon: "menu_book",
            bg: "bg-primary-container",
            text: "text-tertiary-fixed",
            border: "border-primary",
            description: "",
            objectives: [
                "Comprendre le fondement du travail sur corpus (COCA) et des méthodes de recherche en linguistique.",
                "Comprendre la théorie derrière la grammaire de construction.",
                "Être capable de reconnaître et d'analyser certaines constructions verbales.",
                "Arriver à s'interroger sur les évolutions d'utilisations de certaines constructions à travers le temps et à travers le monde."
            ],
            bibliography: [
                "-"
            ],
            teachingmaterial: [
                "Contenu théorique du cours et exercices harmonisés entre les groupes."
            ],
        },
    ],
    saint_louis: [
        {
            id: 'sl1',
            title: "Colles d'Anglais",
            code: "MPSI, PCSI",
            icon: "record_voice_over",
            bg: "bg-[#f8e4ca]", //
            text: "text-primary",
            border: "border-[#1b543c]",
            description: "Colles de 20 minutes sur des sujets d'actualités du monde anglophone, issus de la presse écrite récente.",
            objectives: [
                "Préparer les élèves aux différentes épreuves de concours qu'ils passeront."
            ],
            bibliography: [
                "X"
            ],
            teachingmaterial: [
                "Sélection de 4 nouveaux articles de presse écrite anglophone chaque semaine."
            ],
        },
    ],
};

export const uniNames = {
    sorbonne: "Sorbonne Université",
    sorbonne_nouvelle: "Sorbonne Nouvelle",
    saint_louis: "Lycée Saint-Louis",
};
