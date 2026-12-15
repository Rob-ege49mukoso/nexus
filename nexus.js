/**
 * ============================================================
 *  NEXUS — Chatbot Autonome avec Apprentissage Automatique
 * ============================================================
 */

const uid = () => '_' + Math.random().toString(36).substr(2, 9) + Date.now().toString(36);

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function normalize(str) {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^\wàâäéèêëïîôöùûüç\s]/gi, '')
    .replace(/\s+/g, ' ');
}

// Minuscules sans accents : sert uniquement à la recherche dans le panneau.
function foldText(str) {
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(str) {
  return normalize(str).split(' ').filter((w) => w.length > 0);
}

function getNgrams(tokens, n = 2) {
  const grams = [];
  for (let i = 0; i <= tokens.length - n; i++) {
    grams.push(tokens.slice(i, i + n).join(' '));
  }
  return grams;
}

function jaccard(setA, setB) {
  if (setA.size === 0 && setB.size === 0) return 1;
  const intersection = new Set([...setA].filter((x) => setB.has(x)));
  const union = new Set([...setA, ...setB]);
  return intersection.size / union.size;
}

function cosineSimilarity(tfA, tfB) {
  const allKeys = new Set([...Object.keys(tfA), ...Object.keys(tfB)]);
  let dotProduct = 0,
    magA = 0,
    magB = 0;
  for (const key of allKeys) {
    const a = tfA[key] || 0;
    const b = tfB[key] || 0;
    dotProduct += a * b;
    magA += a * a;
    magB += b * b;
  }
  const magnitude = Math.sqrt(magA) * Math.sqrt(magB);
  return magnitude === 0 ? 0 : dotProduct / magnitude;
}

const STOPWORDS = new Set([
  'le', 'la', 'les', 'un', 'une', 'des', 'de', 'du', 'et', 'ou', 'a', 'au', 'aux',
  'je', 'tu', 'il', 'elle', 'on', 'nous', 'vous', 'ils', 'elles', 'ce', 'cet', 'cette',
  'que', 'qui', 'quoi', 'est', 'es', 'suis', 'sont', 'en', 'dans', 'sur', 'pour', 'par',
  'me', 'te', 'se', 'mon', 'ma', 'mes', 'ton', 'ta', 'tes', 'son', 'sa', 'ses',
  'ne', 'pas', 'plus', 'y', 'd', 'l', 's', 'n', 'qu', 'c', 'j', 'm', 't',
  'moi', 'toi', 'lui', 'eux', 'leur', 'notre', 'votre', 'vos', 'nos', 'parle',
  'quel', 'quelle', 'quels', 'quelles', 'comment', 'combien', 'pourquoi', 'quand', 'où',
  'estce', 'bien', 'tout', 'tres', 'très', 'aussi', 'donc', 'alors', 'voici', 'voila',
]);

function contentTokens(tokens) {
  return tokens.filter((t) => !STOPWORDS.has(t) && t.length > 1);
}

function computeTF(tokens) {
  const tf = {};
  const len = tokens.length || 1;
  tokens.forEach((t) => {
    tf[t] = (tf[t] || 0) + 1 / len;
  });
  return tf;
}

// Banque d'entraînement : connaissances générales vérifiées, apprises hors ligne.
const TRAINING_PACK = [
  { pattern: 'quelle est la capitale du portugal', response: 'La capitale du Portugal est Lisbonne.', category: 'géographie' },
  { pattern: 'quelle est la capitale de la france', response: 'La capitale de la France est Paris.', category: 'géographie' },
  { pattern: 'quelle est la capitale de l italie', response: "La capitale de l'Italie est Rome.", category: 'géographie' },
  { pattern: 'quelle est la capitale de l espagne', response: "La capitale de l'Espagne est Madrid.", category: 'géographie' },
  { pattern: 'quelle est la capitale de l allemagne', response: "La capitale de l'Allemagne est Berlin.", category: 'géographie' },
  { pattern: 'quelle est la capitale du japon', response: 'La capitale du Japon est Tokyo.', category: 'géographie' },
  { pattern: 'quelle est la capitale du maroc', response: 'La capitale du Maroc est Rabat. Casablanca est la plus grande ville du pays.', category: 'géographie' },
  { pattern: 'quel est le plus grand ocean du monde', response: "Le plus grand océan est l'océan Pacifique. Il couvre environ un tiers de la surface du globe.", category: 'géographie' },
  { pattern: 'quelle est la plus haute montagne du monde', response: "L'Everest est la plus haute montagne, à environ 8 849 mètres.", category: 'géographie' },
  { pattern: 'quel est le plus long fleuve d afrique', response: "Le Nil est le plus long fleuve d'Afrique, long d'environ 6 700 kilomètres.", category: 'géographie' },
  { pattern: 'quel est le plus grand desert chaud', response: 'Le Sahara est le plus grand désert chaud du monde.', category: 'géographie' },
  { pattern: 'combien y a t il de continents', response: "On compte généralement six continents habités, ou sept si l'on ajoute l'Antarctique.", category: 'géographie' },

  { pattern: 'combien de planetes dans le systeme solaire', response: 'Le système solaire compte huit planètes, de Mercure à Neptune.', category: 'sciences' },
  { pattern: 'quelle est la planete la plus proche du soleil', response: 'La planète la plus proche du Soleil est Mercure.', category: 'sciences' },
  { pattern: 'quelle planete est appelee la planete rouge', response: 'Mars est appelée la planète rouge, à cause de son sol riche en oxyde de fer.', category: 'sciences' },
  { pattern: 'quelle est la formule chimique de l eau', response: "La formule de l'eau est H2O : deux atomes d'hydrogène et un atome d'oxygène.", category: 'sciences' },
  { pattern: 'quelle est la vitesse de la lumiere', response: 'La lumière se déplace à 299 792 458 mètres par seconde dans le vide, soit environ 300 000 km/s.', category: 'sciences' },
  { pattern: 'qu est ce que la photosynthese', response: "La photosynthèse est le processus par lequel les plantes utilisent la lumière, l'eau et le dioxyde de carbone pour produire du sucre et libérer de l'oxygène.", category: 'sciences' },
  { pattern: 'quel est le plus grand organe du corps humain', response: 'Le plus grand organe du corps humain est la peau.', category: 'sciences' },
  { pattern: 'combien d os compte le corps humain', response: "Un adulte compte 206 os. Un bébé en a environ 270, dont certains fusionnent en grandissant.", category: 'sciences' },
  { pattern: 'qu est ce que l adn', response: "L'ADN est la molécule qui porte l'information génétique de tous les êtres vivants.", category: 'sciences' },
  { pattern: 'quel gaz respirons nous', response: "Nous respirons le dioxygène de l'air, que le corps transforme en dioxyde de carbone.", category: 'sciences' },
  { pattern: 'qu est ce que la gravite', response: "La gravité est l'attraction entre les corps qui ont une masse. Elle nous maintient au sol et garde les planètes en orbite.", category: 'sciences' },
  { pattern: 'combien de temps la terre met elle pour tourner autour du soleil', response: 'La Terre fait le tour du Soleil en un an, soit environ 365,25 jours.', category: 'sciences' },

  { pattern: 'en quelle annee a commence la premiere guerre mondiale', response: 'La Première Guerre mondiale a commencé en 1914 et s\'est terminée en 1918.', category: 'histoire' },
  { pattern: 'quand a pris fin la seconde guerre mondiale', response: 'La Seconde Guerre mondiale a pris fin en 1945.', category: 'histoire' },
  { pattern: 'qui a marche sur la lune en 1969', response: 'Neil Armstrong a posé le pied sur la Lune le 21 juillet 1969, pendant la mission Apollo 11.', category: 'histoire' },
  { pattern: 'en quelle annee christophe colomb a t il atteint l amerique', response: "Christophe Colomb atteint l'Amérique en 1492.", category: 'histoire' },
  { pattern: 'quand a eu lieu la revolution francaise', response: 'La Révolution française a commencé en 1789.', category: 'histoire' },
  { pattern: 'quand est tombe le mur de berlin', response: 'Le mur de Berlin est tombé en 1989.', category: 'histoire' },
  { pattern: 'qui etait napoleon bonaparte', response: "Napoléon Bonaparte fut empereur des Français de 1804 à 1815. Il a marqué l'histoire par ses réformes et ses guerres.", category: 'histoire' },
  { pattern: 'qu est ce que la renaissance', response: 'La Renaissance est un mouvement culturel et artistique européen des XVe et XVIe siècles, marqué par un retour aux savoirs antiques.', category: 'histoire' },

  { pattern: 'qu est ce que un algorithme', response: "Un algorithme est une suite finie d'étapes qui résout un problème. Une recette de cuisine en est un bon exemple.", category: 'informatique' },
  { pattern: 'qu est ce que internet', response: "Internet est un réseau mondial d'ordinateurs reliés entre eux, qui échangent des données par des protocoles communs.", category: 'informatique' },
  { pattern: 'qu est ce que le html', response: 'Le HTML est le langage de balisage qui structure les pages web.', category: 'informatique' },
  { pattern: 'qu est ce que le javascript', response: 'Le JavaScript est le langage de programmation qui anime les pages web dans le navigateur.', category: 'informatique' },
  { pattern: 'qu est ce que une base de donnees', response: 'Une base de données est un ensemble organisé de données, que l\'on peut interroger et mettre à jour.', category: 'informatique' },
  { pattern: 'qu est ce que l intelligence artificielle', response: "L'intelligence artificielle regroupe les programmes qui accomplissent des tâches demandant normalement l'intelligence humaine : comprendre, décider, reconnaître.", category: 'informatique' },
  { pattern: 'qu est ce que le cloud', response: 'Le cloud désigne des serveurs distants accessibles par le réseau. Vos données y sont stockées hors de votre appareil.', category: 'informatique' },
  { pattern: 'qu est ce que un bug informatique', response: "Un bug est un défaut dans un programme, qui provoque un comportement inattendu.", category: 'informatique' },
  { pattern: 'a quoi sert un mot de passe fort', response: 'Un mot de passe fort protège vos comptes. Il est long, unique et mélange lettres, chiffres et symboles.', category: 'informatique' },

  { pattern: 'combien de temps faut il dormir', response: "Un adulte a besoin de 7 à 9 heures de sommeil par nuit.", category: 'santé' },
  { pattern: 'quelle quantite d eau boire par jour', response: "Il est conseillé de boire environ 1,5 à 2 litres d'eau par jour, davantage par forte chaleur.", category: 'santé' },
  { pattern: 'qu est ce que la fievre', response: 'La fièvre est une élévation de la température du corps au-dessus de 38 °C. Elle est souvent le signe d\'une infection.', category: 'santé' },
  { pattern: 'que faire en cas de brulure', response: "Refroidissez la brûlure à l'eau tiède pendant une dizaine de minutes, ne percez pas les cloques, et consultez si la brûlure est grave.", category: 'santé' },
  { pattern: 'pourquoi le sport est il bon pour la sante', response: 'Le sport renforce le cœur, les muscles et les os. Il améliore aussi le sommeil et réduit le stress.', category: 'santé' },
  { pattern: 'combien de temps se laver les mains', response: 'Lavez-vous les mains pendant au moins 20 secondes, avec du savon.', category: 'santé' },

  { pattern: 'comment cuire du riz', response: "Comptez deux volumes d'eau pour un volume de riz, puis laissez cuire 10 à 12 minutes à couvert.", category: 'cuisine' },
  { pattern: 'comment faire une vinaigrette', response: 'Mélangez trois cuillères à soupe d\'huile pour une de vinaigre, avec de la moutarde et du sel.', category: 'cuisine' },
  { pattern: 'combien de temps cuire un oeuf dur', response: 'Un œuf dur demande 9 à 10 minutes dans l\'eau bouillante.', category: 'cuisine' },
  { pattern: 'comment conserver les aliments au frais', response: 'Le réfrigérateur se règle vers 4 °C. Le congélateur se règle à -18 °C.', category: 'cuisine' },

  { pattern: 'quel est le plus grand animal du monde', response: 'La baleine bleue est le plus grand animal du monde. Elle peut dépasser 30 mètres de long.', category: 'nature' },
  { pattern: 'quel est l animal le plus rapide du monde', response: 'Le guépard est le plus rapide sur terre, à près de 110 km/h. En piqué, le faucon pèlerin va plus vite encore.', category: 'nature' },
  { pattern: 'combien de pattes a une araignee', response: 'Une araignée a huit pattes. Ce n\'est donc pas un insecte.', category: 'nature' },
  { pattern: 'que mange un animal herbivore', response: "Un herbivore se nourrit de végétaux : herbes, feuilles, fruits ou graines.", category: 'nature' },
  { pattern: 'pourquoi les abeilles sont elles importantes', response: 'Les abeilles pollinisent les plantes. Sans elles, beaucoup de fruits et de légumes disparaîtraient.', category: 'nature' },
  { pattern: 'qu est ce que le rechauffement climatique', response: 'Le réchauffement climatique est la hausse de la température moyenne du globe, causée par les gaz à effet de serre émis par l\'activité humaine.', category: 'nature' },

  { pattern: 'qui a peint la joconde', response: 'La Joconde a été peinte par Léonard de Vinci. Elle est exposée au Louvre, à Paris.', category: 'culture' },
  { pattern: 'qui a ecrit les miserables', response: "Les Misérables ont été écrits par Victor Hugo, publiés en 1862.", category: 'culture' },
  { pattern: 'combien de cordes a une guitare classique', response: 'Une guitare classique a six cordes.', category: 'culture' },
  { pattern: 'qui a compose la neuvieme symphonie', response: 'La Neuvième Symphonie a été composée par Ludwig van Beethoven.', category: 'culture' },
  { pattern: 'qu est ce que le cinema', response: 'Le cinéma est un art qui projette des images en mouvement pour raconter une histoire.', category: 'culture' },
  { pattern: 'qu est ce que la poesie', response: 'La poésie est un art du langage qui joue avec les sons, les rythmes et les images.', category: 'culture' },

  { pattern: 'combien de joueurs dans une equipe de football', response: 'Une équipe de football aligne onze joueurs sur le terrain.', category: 'sport' },
  { pattern: 'tous les combien d annees ont lieu les jeux olympiques', response: 'Les Jeux olympiques d\'été ont lieu tous les quatre ans, comme ceux d\'hiver.', category: 'sport' },
  { pattern: 'combien de points vaut un panier a trois points', response: 'Un panier marqué derrière la ligne à trois points vaut trois points.', category: 'sport' },

  { pattern: 'combien font 12 fois 12', response: '12 fois 12 font 144.', category: 'mathématiques' },
  { pattern: 'qu est ce que le nombre pi', response: 'Pi vaut environ 3,14159. C\'est le rapport entre la circonférence d\'un cercle et son diamètre.', category: 'mathématiques' },
  { pattern: 'qu est ce que un nombre premier', response: "Un nombre premier n'est divisible que par 1 et par lui-même : 2, 3, 5, 7, 11, 13...", category: 'mathématiques' },
  { pattern: 'combien de faces a un cube', response: 'Un cube a six faces carrées, douze arêtes et huit sommets.', category: 'mathématiques' },
  { pattern: 'comment calculer un pourcentage', response: 'Pour calculer un pourcentage, multipliez la valeur par le pourcentage, puis divisez par 100. Exemple : 20 % de 50 font 10.', category: 'mathématiques' },
];

// Deuxième banque : actualité générale, programmation, langues, code de la route.
const TRAINING_PACK_2 = [
  // ---- Actualité générale (faits stables, décembre 2026) ----
  { pattern: 'qui est le president de la france', response: 'Emmanuel Macron est président de la République française depuis 2017. Il a été réélu en 2022 pour un second mandat.', category: 'actualité' },
  { pattern: 'combien de pays compte l organisation des nations unies', response: "L'ONU compte 193 États membres. Elle a été créée en 1945, après la Seconde Guerre mondiale.", category: 'actualité' },
  { pattern: 'combien de pays dans le monde', response: "On compte environ 195 pays dans le monde : 193 membres de l'ONU, plus le Vatican et la Palestine.", category: 'actualité' },
  { pattern: 'combien de pays dans l union europeenne', response: "L'Union européenne compte 27 États membres depuis le départ du Royaume-Uni en 2020.", category: 'actualité' },
  { pattern: 'quand le royaume uni a t il quitte l union europeenne', response: "Le Royaume-Uni a quitté l'Union européenne le 31 janvier 2020. Le référendum avait eu lieu en 2016 : c'est le Brexit.", category: 'actualité' },
  { pattern: 'qu est ce que l accord de paris sur le climat', response: "L'accord de Paris, signé en 2015 lors de la COP21, vise à limiter le réchauffement de la planète nettement sous 2 °C par rapport à l'ère préindustrielle.", category: 'actualité' },
  { pattern: 'qui a gagne la coupe du monde de football 2022', response: "L'Argentine a gagné la Coupe du monde 2022 au Qatar, en battant la France aux tirs au but.", category: 'actualité' },
  { pattern: 'quand ont eu lieu les jeux olympiques de paris', response: "Les Jeux olympiques de Paris ont eu lieu du 26 juillet au 11 août 2024. Les Jeux paralympiques ont suivi, fin août et début septembre.", category: 'actualité' },
  { pattern: 'quand a commence la guerre en ukraine', response: "La Russie a envahi l'Ukraine le 24 février 2022. Le conflit continue depuis.", category: 'actualité' },
  { pattern: 'quand l oms a t elle declare la pandemie de covid', response: "L'Organisation mondiale de la santé a déclaré la pandémie de COVID-19 le 11 mars 2020.", category: 'actualité' },
  { pattern: 'qui a cree le prix nobel', response: "Le prix Nobel a été créé par Alfred Nobel. Les premiers prix ont été décernés en 1901.", category: 'actualité' },
  { pattern: 'quand est sorti chatgpt', response: "ChatGPT a été lancé par OpenAI en novembre 2022. Ce chatbot a rendu les grands modèles de langage très populaires.", category: 'actualité' },
  { pattern: 'quel telescope observe l univers depuis 2021', response: "Le télescope spatial James Webb observe l'univers depuis 2022. Il a été lancé le 25 décembre 2021.", category: 'actualité' },
  { pattern: 'ou ont lieu les jeux olympiques d hiver 2026', response: "Les Jeux olympiques d'hiver 2026 ont lieu à Milan et Cortina d'Ampezzo, en Italie, en février 2026.", category: 'actualité' },

  // ---- Programmation ----
  { pattern: 'qu est ce que une variable en programmation', response: "Une variable est un nom qui désigne un emplacement de mémoire où l'on range une valeur. Exemple : age = 25.", category: 'programmation' },
  { pattern: 'qu est ce que une fonction en programmation', response: 'Une fonction regroupe des instructions sous un nom. On l\'appelle avec des arguments, et elle renvoie souvent un résultat.', category: 'programmation' },
  { pattern: 'qu est ce que une boucle', response: 'Une boucle répète des instructions. La boucle « for » répète un nombre connu de fois, la boucle « while » répète tant qu\'une condition est vraie.', category: 'programmation' },
  { pattern: 'qu est ce que une condition if', response: 'Une condition « if » exécute un bloc seulement si un test est vrai. On y ajoute souvent « else » pour le cas contraire.', category: 'programmation' },
  { pattern: 'qu est ce que un tableau en programmation', response: 'Un tableau est une liste ordonnée de valeurs, rangées par indice. En JavaScript, le premier indice est 0.', category: 'programmation' },
  { pattern: 'qu est ce que un objet en programmation', response: 'Un objet regroupe des données sous forme de paires clé-valeur. Exemple : { nom: "Ada", age: 36 }.', category: 'programmation' },
  { pattern: 'qu est ce que une classe en programmation', response: 'Une classe est un modèle qui décrit des données et des méthodes. Un objet créé à partir d\'une classe est une instance.', category: 'programmation' },
  { pattern: 'qu est ce que le langage python', response: 'Python est un langage de programmation lisible, créé par Guido van Rossum et publié en 1991. Il sert au calcul, aux données et au web.', category: 'programmation' },
  { pattern: 'qu est ce que le langage java', response: 'Java est un langage orienté objet créé chez Sun en 1995. Il fonctionne sur une machine virtuelle, ce qui le rend portable.', category: 'programmation' },
  { pattern: 'qu est ce que le langage c', response: 'Le langage C a été créé par Dennis Ritchie en 1972. Il est rapide et proche du matériel ; beaucoup de systèmes sont écrits en C.', category: 'programmation' },
  { pattern: 'qui a cree javascript', response: 'JavaScript a été créé par Brendan Eich en 1995, en dix jours, pour le navigateur Netscape.', category: 'programmation' },
  { pattern: 'qu est ce que le php', response: 'PHP est un langage de script pour le web, créé par Rasmus Lerdorf en 1994. Il s\'exécute sur le serveur et produit des pages HTML.', category: 'programmation' },
  { pattern: 'qu est ce que le sql', response: 'SQL est le langage des bases de données relationnelles. Il sert à créer, lire, modifier et supprimer des données.', category: 'programmation' },
  { pattern: 'qu est ce que git', response: 'Git est un logiciel de gestion de versions, créé par Linus Torvalds en 2005. Il garde l\'historique des modifications du code.', category: 'programmation' },
  { pattern: 'qu est ce que le css', response: 'Le CSS décrit la présentation des pages web : couleurs, tailles, marges, disposition. Le HTML donne le contenu, le CSS le style.', category: 'programmation' },
  { pattern: 'qu est ce que une api', response: "Une API est une interface qui permet à deux programmes de se parler. Elle définit les demandes possibles et les réponses attendues.", category: 'programmation' },
  { pattern: 'qu est ce que le json', response: 'Le JSON est un format texte pour échanger des données, avec des objets et des tableaux. Il est très utilisé sur le web.', category: 'programmation' },
  { pattern: 'qu est ce que la recursivite', response: 'La récursivité est une fonction qui s\'appelle elle-même sur un cas plus petit, jusqu\'à un cas de base qui arrête les appels.', category: 'programmation' },
  { pattern: 'qu est ce que deboguer un programme', response: 'Déboguer, c\'est chercher la cause d\'un défaut, puis la corriger. On lit les messages d\'erreur et on teste les étapes une par une.', category: 'programmation' },
  { pattern: 'qu est ce que le binaire', response: 'Le binaire est un système de numération à deux chiffres, 0 et 1. Un octet est formé de huit bits.', category: 'programmation' },
  { pattern: 'combien d octets dans un kilo octet', response: 'Un kilooctet vaut 1 000 octets au sens strict, et 1 024 octets en informatique binaire. Un mégaoctet vaut environ un million d\'octets.', category: 'programmation' },
  { pattern: 'qu est ce que un framework', response: 'Un framework est un ensemble d\'outils et de règles qui évite de tout réécrire. Exemples : React, Django, Laravel.', category: 'programmation' },
  { pattern: 'qu est ce que typescript', response: 'TypeScript est une version de JavaScript avec des types, créée par Microsoft en 2012. Elle aide à repérer les erreurs avant l\'exécution.', category: 'programmation' },
  { pattern: 'qu est ce que la complexite algorithmique', response: 'La complexité mesure le temps ou la mémoire qu\'un algorithme demande quand les données grandissent. On la note en grand O.', category: 'programmation' },
  { pattern: 'qu est ce que une expression reguliere', response: 'Une expression régulière est un motif qui décrit un texte. Elle sert à chercher, valider ou remplacer des chaînes de caractères.', category: 'programmation' },
  { pattern: 'qu est ce que le html', response: 'Le HTML est le langage de balisage qui structure les pages web.', category: 'programmation' },
  { pattern: 'qu est ce que le javascript', response: 'Le JavaScript est le langage de programmation qui anime les pages web dans le navigateur.', category: 'programmation' },
  { pattern: 'qu est ce que linux', response: 'Linux est un système d\'exploitation libre, créé par Linus Torvalds en 1991. Il équipe la plupart des serveurs du monde.', category: 'programmation' },
  { pattern: 'qu est ce que le open source', response: 'Le logiciel open source publie son code source sous une licence qui autorise lecture, modification et partage.', category: 'programmation' },

  // ---- Langues ----
  { pattern: 'combien de lettres dans l alphabet francais', response: "L'alphabet français compte 26 lettres : 6 voyelles et 20 consonnes.", category: 'langues' },
  { pattern: 'combien de langues parle t on dans le monde', response: 'On estime à environ 7 000 le nombre de langues vivantes dans le monde. Beaucoup sont menacées.', category: 'langues' },
  { pattern: 'quelle est la langue la plus parlee dans le monde', response: 'Le mandarin est la langue la plus parlée comme langue maternelle. En nombre total de locuteurs, l\'anglais arrive en tête.', category: 'langues' },
  { pattern: 'combien de personnes parlent francais', response: 'Environ 320 millions de personnes parlent français dans le monde, selon l\'Organisation internationale de la Francophonie.', category: 'langues' },
  { pattern: 'combien de pays ont le francais comme langue officielle', response: 'Le français est langue officielle dans 29 pays, sur plusieurs continents.', category: 'langues' },
  { pattern: 'qu est ce que le passe compose', response: 'Le passé composé se forme avec un auxiliaire, avoir ou être, au présent, suivi du participe passé : j\'ai mangé, je suis parti.', category: 'langues' },
  { pattern: 'quand accorde t on le participe passe avec etre', response: 'Avec l\'auxiliaire être, le participe passé s\'accorde avec le sujet : elle est partie, ils sont partis.', category: 'langues' },
  { pattern: 'quel est le pluriel de cheval', response: 'Le pluriel de cheval est chevaux. Les mots en -al font souvent leur pluriel en -aux.', category: 'langues' },
  { pattern: 'quel est le pluriel de bijou', response: 'Le pluriel de bijou est bijoux. Bijou, caillou, chou, genou, hibou, joujou et pou prennent un x au pluriel.', category: 'langues' },
  { pattern: 'qu est ce que un synonyme', response: 'Un synonyme est un mot de même sens ou de sens très proche. Exemple : voiture et automobile.', category: 'langues' },
  { pattern: 'qu est ce que un antonyme', response: 'Un antonyme est un mot de sens contraire. Exemple : chaud et froid.', category: 'langues' },
  { pattern: 'qu est ce que un homonyme', response: 'Un homonyme se prononce ou s\'écrit comme un autre mot, avec un sens différent. Exemple : vert, verre, vers.', category: 'langues' },
  { pattern: 'comment dit on bonjour en anglais', response: 'Bonjour se dit « hello » en anglais, ou « good morning » le matin.', category: 'langues' },
  { pattern: 'comment dit on merci en anglais', response: 'Merci se dit « thank you » en anglais.', category: 'langues' },
  { pattern: 'comment dit on bonjour en espagnol', response: 'Bonjour se dit « hola » en espagnol. « Buenos días » s\'emploie le matin.', category: 'langues' },
  { pattern: 'comment dit on merci en espagnol', response: 'Merci se dit « gracias » en espagnol.', category: 'langues' },
  { pattern: 'comment dit on bonjour en allemand', response: 'Bonjour se dit « guten Tag » en allemand, et « hallo » pour un salut plus simple.', category: 'langues' },
  { pattern: 'comment dit on merci en allemand', response: 'Merci se dit « danke » en allemand.', category: 'langues' },
  { pattern: 'comment dit on bonjour en italien', response: 'Bonjour se dit « buongiorno » en italien, et « ciao » pour salut.', category: 'langues' },
  { pattern: 'comment dit on bonjour en arabe', response: 'Bonjour se dit « marhaban » en arabe. Le salut courant est « as-salam alaykum ».', category: 'langues' },
  { pattern: 'comment dit on merci en arabe', response: 'Merci se dit « choukran » en arabe.', category: 'langues' },
  { pattern: 'comment dit on bonjour en japonais', response: 'Bonjour se dit « konnichiwa » en japonais.', category: 'langues' },
  { pattern: 'comment dit on bonjour en chinois', response: 'Bonjour se dit « nǐ hǎo » en chinois mandarin.', category: 'langues' },
  { pattern: 'comment dit on bonjour en portugais', response: 'Bonjour se dit « bom dia » en portugais. « Olá » sert de salut.', category: 'langues' },
  { pattern: 'comment dit on bonjour en russe', response: 'Bonjour se dit « privet » en russe, et « dobry den » de façon plus formelle.', category: 'langues' },

  // ---- Code de la route ----
  { pattern: 'quelle est la vitesse maximale sur autoroute', response: 'La vitesse maximale est de 130 km/h sur autoroute, et de 110 km/h par temps de pluie.', category: 'code de la route' },
  { pattern: 'quelle est la vitesse maximale en agglomeration', response: 'La vitesse maximale est de 50 km/h en agglomération.', category: 'code de la route' },
  { pattern: 'quelle est la vitesse maximale sur route hors agglomeration', response: 'La vitesse maximale est de 80 km/h sur les routes à double sens sans séparateur. Elle monte à 90 km/h dans certains départements.', category: 'code de la route' },
  { pattern: 'quel est le taux d alcool maximum autorise au volant', response: 'Le taux maximal est de 0,5 gramme d\'alcool par litre de sang. Pour un jeune conducteur, la limite est de 0,2 g/L, soit zéro verre.', category: 'code de la route' },
  { pattern: 'que risque t on avec le telephone au volant', response: 'Téléphoner en conduisant coûte 135 euros d\'amende et retire 3 points du permis.', category: 'code de la route' },
  { pattern: 'combien de points a un permis de conduire', response: 'Le permis français compte 12 points au maximum. Le permis probatoire commence à 6 points.', category: 'code de la route' },
  { pattern: 'combien de temps dure le permis probatoire', response: 'Le permis probatoire dure 3 ans, ou 2 ans si le conducteur a suivi l\'apprentissage anticipé de la conduite.', category: 'code de la route' },
  { pattern: 'que signifie un panneau stop', response: 'Le panneau stop impose un arrêt complet à la limite de la chaussée, puis de céder le passage.', category: 'code de la route' },
  { pattern: 'que signifie un feu orange', response: 'Le feu orange signifie que l\'on doit s\'arrêter, sauf si s\'arrêter devient dangereux.', category: 'code de la route' },
  { pattern: 'qu est ce que la priorite a droite', response: 'Sans signalisation, on laisse passer les véhicules qui viennent de droite à une intersection.', category: 'code de la route' },
  { pattern: 'qui a la priorite dans un rond point', response: 'En France, les véhicules déjà engagés dans le rond-point ont la priorité sur ceux qui arrivent.', category: 'code de la route' },
  { pattern: 'quelle est la distance de securite entre deux voitures', response: 'Il faut garder au moins deux secondes avec le véhicule devant, soit deux bandes blanches sur autoroute.', category: 'code de la route' },
  { pattern: 'quels equipements sont obligatoires dans une voiture', response: 'Un gilet de haute visibilité et un triangle de présignalisation sont obligatoires dans chaque voiture.', category: 'code de la route' },
  { pattern: 'que faire en cas d accident', response: 'Protéger la zone, allumer les feux de détresse et mettre le gilet. Alerter le 112 ou le 15, puis porter secours sans déplacer un blessé grave.', category: 'code de la route' },
  { pattern: 'peut on depasser sur une ligne continue', response: 'Non. Franchir ou chevaucher une ligne continue est interdit.', category: 'code de la route' },
  { pattern: 'quelle est la portee des feux de croisement', response: 'Les feux de croisement éclairent à environ 30 mètres. Les feux de route portent à environ 100 mètres.', category: 'code de la route' },
  { pattern: 'quand utiliser les feux de detresse', response: 'Les feux de détresse signalent un danger : panne, ralentissement brusque, véhicule arrêté.', category: 'code de la route' },
  { pattern: 'a quoi sert le controle technique', response: 'Le contrôle technique vérifie la sécurité et la pollution d\'un véhicule. Il a lieu 4 ans après la première mise en circulation, puis tous les 2 ans.', category: 'code de la route' },
  { pattern: 'quel permis pour conduire une voiture', response: 'Le permis B autorise une voiture de 3 500 kg au maximum, avec 9 places assises au plus.', category: 'code de la route' },
  { pattern: 'quand faut il allumer ses feux', response: 'Il faut allumer ses feux dès que la visibilité baisse : nuit, pluie, brouillard, tunnel.', category: 'code de la route' },
  { pattern: 'que signifie un panneau triangulaire', response: 'Un panneau triangulaire à bord rouge annonce un danger. Un panneau rond à bord rouge donne une interdiction.', category: 'code de la route' },
  { pattern: 'qu est ce que le temps de reaction', response: 'Le temps de réaction est le délai entre la perception d\'un danger et le début du freinage : environ une seconde.', category: 'code de la route' },
  { pattern: 'peut on stationner devant un passage pieton', response: 'Non. Le stationnement est interdit devant un passage piéton et à moins de 5 mètres en amont.', category: 'code de la route' },
  { pattern: 'que faire avant de demarrer', response: 'Régler le siège et les rétroviseurs, mettre la ceinture, vérifier que tous les passagers sont attachés, puis démarrer.', category: 'code de la route' },
];

// Troisième banque : tous les grands thèmes du monde, du plus scolaire au plus pratique.
const TRAINING_PACK_3 = [
  // ---- Mathématiques ----
  { pattern: 'qu est ce que le theoreme de pythagore', response: 'Dans un triangle rectangle, le carré de l\'hypoténuse égale la somme des carrés des deux autres côtés : a² + b² = c².', category: 'mathématiques' },
  { pattern: 'comment calculer l aire d un cercle', response: 'L\'aire d\'un cercle se calcule avec la formule pi multiplié par le rayon au carré : A = π × r².', category: 'mathématiques' },
  { pattern: 'comment calculer le perimetre d un cercle', response: 'Le périmètre d\'un cercle, ou circonférence, vaut 2 × π × rayon.', category: 'mathématiques' },
  { pattern: 'qu est ce que une fraction', response: 'Une fraction exprime une part d\'un tout, sous la forme numérateur sur dénominateur. Exemple : 3/4 signifie trois quarts.', category: 'mathématiques' },
  { pattern: 'qu est ce que la moyenne', response: 'La moyenne s\'obtient en additionnant toutes les valeurs, puis en divisant par leur nombre.', category: 'mathématiques' },
  { pattern: 'qu est ce que la mediane', response: 'La médiane est la valeur qui partage une série en deux moitiés égales, une fois les valeurs rangées.', category: 'mathématiques' },
  { pattern: 'comment calculer une probabilite', response: 'Une probabilité se calcule en divisant le nombre de cas favorables par le nombre de cas possibles. Elle va de 0 à 1.', category: 'mathématiques' },
  { pattern: 'qu est ce que le pgcd', response: 'Le PGCD est le plus grand diviseur commun à deux nombres. Celui de 12 et 18 est 6.', category: 'mathématiques' },
  { pattern: 'qu est ce que une equation', response: 'Une équation est une égalité qui contient une inconnue. La résoudre, c\'est trouver la valeur qui rend l\'égalité vraie.', category: 'mathématiques' },
  { pattern: 'combien font 15 pour cent de 200', response: '15 % de 200 font 30.', category: 'mathématiques' },

  // ---- Physique et chimie ----
  { pattern: 'qu est ce que un atome', response: 'Un atome est la plus petite particule d\'un élément chimique. Il a un noyau de protons et de neutrons, entouré d\'électrons.', category: 'physique' },
  { pattern: 'qui a cree le tableau periodique', response: 'Le tableau périodique des éléments a été proposé par Dmitri Mendeleïev en 1869. Il compte aujourd\'hui 118 éléments.', category: 'chimie' },
  { pattern: 'qu est ce que la loi d ohm', response: 'La loi d\'Ohm relie tension, résistance et intensité : U = R × I.', category: 'physique' },
  { pattern: 'quelle est l unite de l energie', response: 'L\'énergie se mesure en joules. La puissance se mesure en watts.', category: 'physique' },
  { pattern: 'a quelle vitesse va le son', response: 'Le son se déplace à environ 343 mètres par seconde dans l\'air, soit près de 1 235 km/h.', category: 'physique' },
  { pattern: 'a quelle temperature l eau bout elle', response: 'L\'eau bout à 100 °C au niveau de la mer, et gèle à 0 °C.', category: 'physique' },
  { pattern: 'qu est ce que le ph', response: 'Le pH mesure l\'acidité d\'une solution, de 0 à 14. En dessous de 7, la solution est acide ; au-dessus, elle est basique.', category: 'chimie' },
  { pattern: 'qu est ce que une reaction chimique', response: 'Une réaction chimique transforme des réactifs en produits. Les atomes se réorganisent, mais aucun ne disparaît.', category: 'chimie' },
  { pattern: 'qu est ce que l electricite', response: 'L\'électricité est un déplacement de charges électriques, les électrons, dans un conducteur.', category: 'physique' },
  { pattern: 'qu est ce que la gravitation', response: 'La gravitation est l\'attraction entre les corps qui ont une masse. Newton en a formulé la loi en 1687.', category: 'physique' },

  // ---- Biologie ----
  { pattern: 'qu est ce que une cellule', response: 'La cellule est la plus petite unité vivante. Le corps humain en compte des dizaines de milliards.', category: 'biologie' },
  { pattern: 'qui a propose la theorie de l evolution', response: 'Charles Darwin a exposé l\'évolution par sélection naturelle dans « L\'Origine des espèces », en 1859.', category: 'biologie' },
  { pattern: 'combien de groupes sanguins existent', response: 'Il existe quatre groupes principaux : A, B, AB et O. Le groupe O est donneur universel, AB est receveur universel.', category: 'biologie' },
  { pattern: 'combien de cavites a le coeur', response: 'Le cœur humain a quatre cavités : deux oreillettes et deux ventricules.', category: 'biologie' },
  { pattern: 'qu est ce que un neurone', response: 'Un neurone est une cellule nerveuse qui transmet des signaux électriques et chimiques.', category: 'biologie' },
  { pattern: 'qu est ce qu un ecosysteme', response: 'Un écosystème est un milieu de vie et l\'ensemble des êtres vivants qui l\'habitent, avec leurs interactions.', category: 'biologie' },
  { pattern: 'qu est ce que la biodiversite', response: 'La biodiversité est la diversité des espèces, des gènes et des milieux. Elle rend la nature plus résistante.', category: 'biologie' },
  { pattern: 'combien de chromosomes a l etre humain', response: 'L\'être humain a 46 chromosomes, soit 23 paires.', category: 'biologie' },

  // ---- Astronomie et espace ----
  { pattern: 'a quelle distance est la lune', response: 'La Lune est à environ 384 400 kilomètres de la Terre. Sa lumière met environ 1,3 seconde à nous parvenir.', category: 'astronomie' },
  { pattern: 'qu est ce que une annee lumiere', response: 'Une année-lumière est la distance parcourue par la lumière en un an : environ 9 460 milliards de kilomètres.', category: 'astronomie' },
  { pattern: 'qu est ce que la voie lactee', response: 'La Voie lactée est notre galaxie. Elle mesure environ 100 000 années-lumière de diamètre et contient des centaines de milliards d\'étoiles.', category: 'astronomie' },
  { pattern: 'qu est ce que le big bang', response: 'Le Big Bang est le modèle qui décrit l\'expansion de l\'univers, commencée il y a environ 13,8 milliards d\'années.', category: 'astronomie' },
  { pattern: 'pourquoi pluton n est plus une planete', response: 'Depuis 2006, Pluton est classée planète naine : elle n\'a pas dégagé le voisinage de son orbite.', category: 'astronomie' },
  { pattern: 'qu est ce que la station spatiale internationale', response: 'La Station spatiale internationale tourne à environ 400 km d\'altitude. Elle fait le tour de la Terre en 90 minutes.', category: 'astronomie' },
  { pattern: 'qu est ce que un trou noir', response: 'Un trou noir est une région de l\'espace où la gravité est si forte que même la lumière ne peut s\'échapper.', category: 'astronomie' },
  { pattern: 'quelle est la difference entre une etoile et une planete', response: 'Une étoile produit sa propre lumière par fusion nucléaire. Une planète brille seulement parce qu\'elle réfléchit la lumière de son étoile.', category: 'astronomie' },

  // ---- Économie et finance ----
  { pattern: 'qu est ce que le pib', response: 'Le PIB mesure la valeur des biens et services produits dans un pays pendant un an. C\'est un indicateur de richesse, pas de bien-être.', category: 'économie' },
  { pattern: 'qu est ce que l inflation', response: 'L\'inflation est la hausse générale des prix. Elle réduit le pouvoir d\'achat si les salaires ne suivent pas.', category: 'économie' },
  { pattern: 'qu est ce que l offre et la demande', response: 'Quand la demande dépasse l\'offre, les prix montent. Quand l\'offre dépasse la demande, les prix baissent.', category: 'économie' },
  { pattern: 'qu est ce que la bourse', response: 'La bourse est un marché où l\'on achète et vend des actions d\'entreprises. Les prix varient selon l\'offre, la demande et les résultats.', category: 'économie' },
  { pattern: 'qu est ce que une action', response: 'Une action est une part du capital d\'une entreprise. Elle donne droit à une partie des bénéfices.', category: 'économie' },
  { pattern: 'qu est ce que les interets composes', response: 'Les intérêts composés s\'ajoutent au capital et produisent eux aussi des intérêts. La croissance s\'accélère avec le temps.', category: 'économie' },
  { pattern: 'a quoi sert la banque centrale europeenne', response: 'La Banque centrale européenne fixe les taux d\'intérêt de la zone euro pour contenir l\'inflation. Son siège est à Francfort.', category: 'économie' },
  { pattern: 'quel est le taux normal de tva en france', response: 'Le taux normal de TVA en France est de 20 %. Des taux réduits existent, par exemple 5,5 % pour l\'alimentation.', category: 'économie' },
  { pattern: 'qu est ce que le cac 40', response: 'Le CAC 40 regroupe quarante grandes entreprises françaises cotées en bourse, à Paris.', category: 'économie' },
  { pattern: 'qu est ce que le salaire brut et net', response: 'Le salaire brut est celui inscrit au contrat. Le salaire net est ce qui reste après les cotisations sociales, et avant l\'impôt sur le revenu.', category: 'économie' },

  // ---- Droit et institutions ----
  { pattern: 'quand la constitution francaise a t elle ete adoptee', response: 'La Constitution de la Ve République a été adoptée en 1958. Elle fonde les institutions actuelles.', category: 'droit' },
  { pattern: 'combien de deputes a l assemblee nationale', response: 'L\'Assemblée nationale compte 577 députés, élus pour cinq ans.', category: 'droit' },
  { pattern: 'combien de senateurs compte le senat', response: 'Le Sénat compte 348 sénateurs, élus pour six ans.', category: 'droit' },
  { pattern: 'a quel age est on majeur en france', response: 'La majorité légale est fixée à 18 ans en France.', category: 'droit' },
  { pattern: 'qu est ce que le code civil', response: 'Le Code civil, publié en 1804 sous Napoléon, rassemble les règles de la vie civile : famille, biens, contrats.', category: 'droit' },
  { pattern: 'quand la declaration des droits de l homme a t elle ete ecrite', response: 'La Déclaration des droits de l\'homme et du citoyen date de 1789, pendant la Révolution française.', category: 'droit' },
  { pattern: 'qu est ce que la presomption d innocence', response: 'Toute personne accusée est considérée innocente tant que sa culpabilité n\'a pas été prouvée par un tribunal.', category: 'droit' },
  { pattern: 'qu est ce qu un contrat', response: 'Un contrat est un accord entre deux parties qui crée des obligations. Il faut le consentement, la capacité et un objet licite.', category: 'droit' },

  // ---- Philosophie ----
  { pattern: 'qui etait socrate', response: 'Socrate était un philosophe grec du Ve siècle avant notre ère. Il enseignait par le questionnement et n\'a rien écrit.', category: 'philosophie' },
  { pattern: 'que veut dire je pense donc je suis', response: '« Je pense, donc je suis » est de Descartes. Même en doutant de tout, on ne peut douter que l\'on pense : donc on existe.', category: 'philosophie' },
  { pattern: 'qui etait emmanuel kant', response: 'Kant est un philosophe allemand du XVIIIe siècle. Il a défini les Lumières et l\'impératif catégorique : agir selon une règle universalisable.', category: 'philosophie' },
  { pattern: 'qu est ce que le stoicisme', response: 'Le stoïcisme est une philosophie antique : on maîtrise son jugement et on accepte ce qui ne dépend pas de nous.', category: 'philosophie' },
  { pattern: 'qu est ce que l ethique', response: 'L\'éthique est la réflexion sur ce qui est bien et juste, et sur les raisons d\'agir d\'une certaine façon.', category: 'philosophie' },
  { pattern: 'qu est ce que la liberte', response: 'La liberté est la capacité d\'agir selon sa propre volonté. Les philosophes la pensent aussi comme une responsabilité.', category: 'philosophie' },

  // ---- Psychologie ----
  { pattern: 'qu est ce que le conditionnement de pavlov', response: 'Pavlov a montré qu\'un chien apprend à saliver au son d\'une cloche, si la cloche précède la nourriture. C\'est le conditionnement classique.', category: 'psychologie' },
  { pattern: 'qu est ce que le biais de confirmation', response: 'Le biais de confirmation pousse à retenir les informations qui confirment nos idées, et à ignorer les autres.', category: 'psychologie' },
  { pattern: 'comment gerer le stress', response: 'Respirer lentement, bouger, dormir assez et découper le problème en petites étapes aide à faire baisser le stress.', category: 'psychologie' },
  { pattern: 'qu est ce que l intelligence emotionnelle', response: 'L\'intelligence émotionnelle est la capacité à reconnaître et gérer ses émotions, et à comprendre celles des autres.', category: 'psychologie' },
  { pattern: 'combien de temps dure une habitude a se former', response: 'Une habitude demande en moyenne plusieurs semaines, souvent autour de deux mois, pour devenir automatique.', category: 'psychologie' },

  // ---- Environnement ----
  { pattern: 'qu est ce que l effet de serre', response: 'L\'effet de serre retient une partie de la chaleur du Soleil dans l\'atmosphère. Sans lui, la Terre serait trop froide ; trop fort, il la réchauffe.', category: 'environnement' },
  { pattern: 'quelles sont les energies renouvelables', response: 'Les principales énergies renouvelables sont le solaire, l\'éolien, l\'hydraulique, la biomasse et la géothermie.', category: 'environnement' },
  { pattern: 'qu est ce que l empreinte carbone', response: 'L\'empreinte carbone mesure les gaz à effet de serre émis par une personne, un produit ou un pays.', category: 'environnement' },
  { pattern: 'comment reduire ses dechets', response: 'Acheter en vrac, réparer, composter et trier réduisent les déchets. Le meilleur déchet reste celui qu\'on ne produit pas.', category: 'environnement' },
  { pattern: 'quelle part de l eau est douce', response: 'Environ 2,5 % de l\'eau de la planète est douce, et moins de 1 % est facilement accessible.', category: 'environnement' },
  { pattern: 'qu est ce que la deforestation', response: 'La déforestation est la disparition des forêts, souvent au profit de l\'agriculture. Elle fait perdre des habitats et du carbone stocké.', category: 'environnement' },

  // ---- Santé et premiers secours ----
  { pattern: 'quel numero appeler en cas d urgence', response: 'Le 15 joint le SAMU, le 17 la police, le 18 les pompiers et le 112 les urgences en Europe.', category: 'secours' },
  { pattern: 'comment faire un massage cardiaque', response: 'Allongez la personne, appuyez au centre de la poitrine 100 à 120 fois par minute, sur 5 à 6 cm, et appelez le 15.', category: 'secours' },
  { pattern: 'qu est ce que la position laterale de securite', response: 'La position latérale de sécurité place une personne inconsciente qui respire sur le côté, pour éviter qu\'elle s\'étouffe.', category: 'secours' },
  { pattern: 'comment reconnaitre un avc', response: 'Un AVC se repère par un visage déformé, un bras qui tombe et une parole troublée. Appelez le 15 sans attendre.', category: 'secours' },
  { pattern: 'que faire en cas d infarctus', response: 'Une douleur forte dans la poitrine, parfois au bras gauche, impose d\'appeler le 15 immédiatement et de rester au repos.', category: 'secours' },
  { pattern: 'qu est ce que un antibiotique', response: 'Un antibiotique tue ou bloque des bactéries. Il ne sert à rien contre un virus, comme la grippe.', category: 'santé' },
  { pattern: 'pourquoi se faire vacciner', response: 'Un vaccin apprend au système immunitaire à reconnaître une maladie. Il protège la personne vaccinée et freine la contagion.', category: 'santé' },

  // ---- Nutrition ----
  { pattern: 'combien de calories par jour', response: 'Un adulte a besoin d\'environ 2 000 à 2 500 kilocalories par jour, selon son sexe et son activité.', category: 'nutrition' },
  { pattern: 'quels sont les nutriments essentiels', response: 'Les nutriments essentiels sont les protéines, les glucides, les lipides, les vitamines, les minéraux et l\'eau.', category: 'nutrition' },
  { pattern: 'combien de fruits et legumes par jour', response: 'Il est recommandé de manger au moins cinq portions de fruits et légumes par jour.', category: 'nutrition' },
  { pattern: 'quelle quantite de sel par jour', response: 'L\'Organisation mondiale de la santé conseille de rester sous 5 grammes de sel par jour.', category: 'nutrition' },
  { pattern: 'ou trouve t on la vitamine c', response: 'La vitamine C se trouve dans les agrumes, le kiwi, le poivron et le persil.', category: 'nutrition' },
  { pattern: 'ou trouve t on le fer', response: 'Le fer se trouve dans la viande rouge, les lentilles, les haricots et les épinards.', category: 'nutrition' },

  // ---- Musique et arts ----
  { pattern: 'combien de notes de musique existe t il', response: 'La gamme de base compte sept notes : do, ré, mi, fa, sol, la, si.', category: 'musique' },
  { pattern: 'qui etait mozart', response: 'Wolfgang Amadeus Mozart (1756-1791) était un compositeur autrichien. Il a écrit plus de 600 œuvres.', category: 'musique' },
  { pattern: 'qu est ce que le jazz', response: 'Le jazz est né à la Nouvelle-Orléans au début du XXe siècle. L\'improvisation et le swing le caractérisent.', category: 'musique' },
  { pattern: 'qu est ce que le solfege', response: 'Le solfège est l\'apprentissage de la lecture des notes, des rythmes et des gammes.', category: 'musique' },
  { pattern: 'quelle est la plus haute recompense du festival de cannes', response: 'La Palme d\'or récompense le meilleur film du Festival de Cannes.', category: 'cinéma' },
  { pattern: 'qu est ce que l impressionnisme', response: 'L\'impressionnisme est un mouvement pictural français des années 1870. Monet et Renoir y peignent la lumière et l\'instant.', category: 'art' },
  { pattern: 'qu est ce que le cubisme', response: 'Le cubisme, lancé par Picasso et Braque vers 1907, montre les objets sous plusieurs angles à la fois.', category: 'art' },
  { pattern: 'qui a ecrit romeo et juliette', response: '« Roméo et Juliette » a été écrit par William Shakespeare, vers 1595.', category: 'littérature' },
  { pattern: 'qui etait moliere', response: 'Molière (1622-1673) était un dramaturge et comédien français, auteur du « Malade imaginaire » et du « Misanthrope ».', category: 'littérature' },
  { pattern: 'qu est ce que le theatre', response: 'Le théâtre est un art du spectacle vivant : des comédiens jouent une histoire devant un public.', category: 'littérature' },

  // ---- Sport ----
  { pattern: 'quelle est la distance du marathon', response: 'Le marathon mesure 42,195 kilomètres.', category: 'sport' },
  { pattern: 'combien de joueurs dans une equipe de rugby', response: 'Une équipe de rugby à XV compte quinze joueurs sur le terrain.', category: 'sport' },
  { pattern: 'combien de joueurs dans une equipe de handball', response: 'Une équipe de handball aligne sept joueurs, dont un gardien.', category: 'sport' },
  { pattern: 'ou se joue le tournoi de roland garros', response: 'Roland-Garros se joue à Paris, sur terre battue, chaque printemps.', category: 'sport' },
  { pattern: 'quand a ete cree le tour de france', response: 'Le Tour de France a été créé en 1903. Il se déroule chaque année en juillet.', category: 'sport' },
  { pattern: 'combien d equipes dans la nba', response: 'La NBA compte trente équipes, réparties entre l\'Est et l\'Ouest.', category: 'sport' },
  { pattern: 'comment compte t on les points au tennis', response: 'Au tennis, on compte 0, 15, 30, 40, puis jeu. Six jeux gagnent un set, souvent le meilleur des trois sets.', category: 'sport' },

  // ---- Technologies et numérique ----
  { pattern: 'qu est ce que le rgpd', response: 'Le RGPD est le règlement européen sur la protection des données personnelles, appliqué depuis 2018.', category: 'numérique' },
  { pattern: 'qu est ce que le harcelement en ligne', response: 'Le harcèlement en ligne répète insultes ou menaces par messages. On peut bloquer, signaler et garder les preuves.', category: 'numérique' },
  { pattern: 'qu est ce que le hameconnage', response: 'Le hameçonnage, ou phishing, est un faux message qui pousse à donner un mot de passe ou une donnée bancaire. Vérifiez toujours l\'expéditeur.', category: 'numérique' },
  { pattern: 'qu est ce que un rancongiciel', response: 'Un rançongiciel chiffre les fichiers d\'un appareil et demande une rançon. Une sauvegarde à part est la meilleure protection.', category: 'numérique' },
  { pattern: 'qu est ce que la double authentification', response: 'La double authentification ajoute un second contrôle, comme un code temporaire, après le mot de passe.', category: 'numérique' },
  { pattern: 'qu est ce que le wifi', response: 'Le Wi-Fi transmet des données par ondes radio entre un appareil et une box, sans câble.', category: 'numérique' },
  { pattern: 'qu est ce que la 5g', response: 'La 5G est la cinquième génération de réseau mobile. Elle offre plus de débit et moins de délai.', category: 'numérique' },
  { pattern: 'qu est ce que le bluetooth', response: 'Le Bluetooth relie des appareils proches, comme un casque et un téléphone, par ondes radio.', category: 'numérique' },

  // ---- Mécanique et automobile ----
  { pattern: 'comment fonctionne un moteur a essence', response: 'Un moteur à essence fonctionne en quatre temps : admission, compression, combustion, échappement.', category: 'mécanique' },
  { pattern: 'a quoi sert la vidange', response: 'La vidange remplace l\'huile usée du moteur. Elle se fait selon le carnet d\'entretien, souvent une fois par an.', category: 'mécanique' },
  { pattern: 'quelle est la tension d une batterie de voiture', response: 'Une batterie de voiture délivre 12 volts.', category: 'mécanique' },
  { pattern: 'quand changer les pneus', response: 'On change les pneus quand la gomme atteint 1,6 mm de profondeur, ou plus tôt si elle est usée irrégulièrement.', category: 'mécanique' },
  { pattern: 'a quoi servent les plaquettes de frein', response: 'Les plaquettes de frein frottent sur le disque pour ralentir la voiture. Elles s\'usent et se remplacent.', category: 'mécanique' },

  // ---- Jardinage et bricolage ----
  { pattern: 'comment faire du compost', response: 'Mélangez déchets verts et déchets secs dans un bac aéré, et retournez régulièrement. Le compost mûrit en quelques mois.', category: 'jardinage' },
  { pattern: 'quand arroser les plantes', response: 'Il vaut mieux arroser tôt le matin ou le soir, pour limiter l\'évaporation.', category: 'jardinage' },
  { pattern: 'de quoi une plante a t elle besoin', response: 'Une plante a besoin de lumière, d\'eau, de terre et d\'air. Trop d\'eau étouffe souvent plus que pas assez.', category: 'jardinage' },
  { pattern: 'quelles sont les regles de securite au bricolage', response: 'Portez des lunettes et des gants, débranchez avant de travailler, et rangez les outils coupants hors de portée des enfants.', category: 'bricolage' },

  // ---- Monde et voyage ----
  { pattern: 'quelle est la capitale du canada', response: 'La capitale du Canada est Ottawa. Toronto est sa plus grande ville.', category: 'géographie' },
  { pattern: 'quelle est la capitale de l australie', response: 'La capitale de l\'Australie est Canberra, et non Sydney.', category: 'géographie' },
  { pattern: 'quelle est la capitale du bresil', response: 'La capitale du Brésil est Brasília. Rio de Janeiro a été la capitale avant 1960.', category: 'géographie' },
  { pattern: 'quelle est la capitale de la suisse', response: 'La capitale de la Suisse est Berne. Zurich est la plus grande ville.', category: 'géographie' },
  { pattern: 'quelle est la capitale de l inde', response: 'La capitale de l\'Inde est New Delhi.', category: 'géographie' },
  { pattern: 'quelle est la capitale de la chine', response: 'La capitale de la Chine est Pékin, aussi appelée Beijing.', category: 'géographie' },
  { pattern: 'quelle est la capitale de la russie', response: 'La capitale de la Russie est Moscou.', category: 'géographie' },
  { pattern: 'quelle est la capitale des etats unis', response: 'La capitale des États-Unis est Washington. New York est la plus grande ville.', category: 'géographie' },
  { pattern: 'quelle est la capitale de l algerie', response: 'La capitale de l\'Algérie est Alger.', category: 'géographie' },
  { pattern: 'quelle est la capitale du senegal', response: 'La capitale du Sénégal est Dakar.', category: 'géographie' },
  { pattern: 'quelle est la capitale de la cote d ivoire', response: 'La capitale politique de la Côte d\'Ivoire est Yamoussoukro. Abidjan reste la capitale économique.', category: 'géographie' },
  { pattern: 'quel est le plus grand pays du monde', response: 'La Russie est le plus grand pays du monde, avec environ 17 millions de kilomètres carrés.', category: 'géographie' },
  { pattern: 'quel est le pays le plus peuple du monde', response: 'L\'Inde est le pays le plus peuplé depuis 2023, devant la Chine.', category: 'géographie' },
  { pattern: 'combien d oceans y a t il', response: 'On distingue cinq océans : Pacifique, Atlantique, Indien, Arctique et Austral.', category: 'géographie' },
  { pattern: 'quel est le plus long fleuve de france', response: 'La Loire est le plus long fleuve de France, long d\'environ 1 000 kilomètres.', category: 'géographie' },
  { pattern: 'quel est le plus haut sommet de france', response: 'Le mont Blanc est le plus haut sommet de France, à environ 4 806 mètres.', category: 'géographie' },
  { pattern: 'combien de fuseaux horaires existe t il', response: 'La Terre compte 24 fuseaux horaires principaux, à cause de sa rotation.', category: 'géographie' },
  { pattern: 'qu est ce que le meridien de greenwich', response: 'Le méridien de Greenwich sert d\'origine aux longitudes et aux fuseaux horaires. Il passe près de Londres.', category: 'géographie' },
  { pattern: 'quelle est la population mondiale', response: 'La population mondiale dépasse 8 milliards de personnes.', category: 'géographie' },

  // ---- Mythologie et religions ----
  { pattern: 'qui etait zeus', response: 'Zeus est le roi des dieux dans la mythologie grecque. Il règne sur le mont Olympe et sur la foudre.', category: 'mythologie' },
  { pattern: 'quelle est la plus grande religion du monde', response: 'Le christianisme est la religion la plus répandue, avec environ 2,4 milliards de fidèles.', category: 'religion' },
  { pattern: 'qu est ce que le ramadan', response: 'Le ramadan est le mois de jeûne de l\'islam, du lever au coucher du soleil. Il suit le calendrier lunaire.', category: 'religion' },
  { pattern: 'quand fete t on noel', response: 'Noël se fête le 25 décembre. Pâques, elle, change de date chaque année, au printemps.', category: 'religion' },
  { pattern: 'qu est ce que le bouddhisme', response: 'Le bouddhisme est né en Inde autour du Ve siècle avant notre ère, avec Bouddha. Il vise à sortir de la souffrance.', category: 'religion' },

  // ---- Éducation et métiers ----
  { pattern: 'combien d annees dure le lycee', response: 'Le lycée dure trois ans : seconde, première et terminale, jusqu\'au baccalauréat.', category: 'éducation' },
  { pattern: 'combien de temps dure une licence', response: 'Une licence dure trois ans après le bac. Elle correspond à 180 crédits européens.', category: 'éducation' },
  { pattern: 'combien de temps dure un master', response: 'Un master dure deux ans après la licence, soit cinq années d\'études supérieures au total.', category: 'éducation' },
  { pattern: 'qu est ce que le doctorat', response: 'Le doctorat est le plus haut diplôme universitaire. Il se prépare en trois ans environ après le master, autour d\'une recherche.', category: 'éducation' },
  { pattern: 'comment faire un bon cv', response: 'Un bon CV tient sur une page, avec les expériences récentes d\'abord, des verbes d\'action et des résultats chiffrés.', category: 'emploi' },
  { pattern: 'comment se preparer a un entretien d embauche', response: 'Renseignez-vous sur l\'entreprise, préparez des exemples concrets et une question à poser. Arrivez un peu en avance.', category: 'emploi' },
  { pattern: 'qu est ce que l alternance', response: 'L\'alternance combine des périodes en entreprise et des périodes de formation. Elle donne un diplôme et de l\'expérience.', category: 'emploi' },

  // ---- Météo et climat ----
  { pattern: 'comment se forme la pluie', response: 'La vapeur d\'eau monte, refroidit et forme des gouttelettes dans les nuages. Quand elles sont trop lourdes, elles tombent en pluie.', category: 'météo' },
  { pattern: 'comment se forme la foudre', response: 'La foudre est une décharge électrique entre un nuage et le sol, ou entre deux nuages. L\'air chauffe et produit le tonnerre.', category: 'météo' },
  { pattern: 'comment se forme un arc en ciel', response: 'Un arc-en-ciel apparaît quand la lumière du Soleil traverse des gouttes de pluie : elle se réfracte et se sépare en couleurs.', category: 'météo' },
  { pattern: 'qu est ce que un anticyclone', response: 'Un anticyclone est une zone de hautes pressions. Elle apporte souvent un temps sec et calme.', category: 'météo' },

  // ---- Agriculture et alimentation mondiale ----
  { pattern: 'quelles sont les principales cereales cultivees', response: 'Le blé, le riz et le maïs sont les trois principales céréales cultivées dans le monde.', category: 'agriculture' },
  { pattern: 'qu est ce que l agriculture biologique', response: 'L\'agriculture biologique évite les pesticides et engrais de synthèse. Elle suit un cahier des charges contrôlé.', category: 'agriculture' },

  // ---- Transport ----
  { pattern: 'quelle est la vitesse du tgv', response: 'Le TGV roule à 320 km/h sur certaines lignes. Le premier TGV a été mis en service en 1981.', category: 'transport' },
  { pattern: 'a quelle altitude vole un avion de ligne', response: 'Un avion de ligne vole en croisière entre 9 000 et 12 000 mètres d\'altitude.', category: 'transport' },
  { pattern: 'qu est ce que le covoiturage', response: 'Le covoiturage partage un trajet en voiture entre plusieurs personnes. Il réduit le coût et le nombre de voitures.', category: 'transport' },

  // ---- Médias et information ----
  { pattern: 'comment reconnaitre une fausse information', response: 'Vérifiez la source, la date et les autres médias. Une information choquante sans source sérieuse est souvent fausse.', category: 'médias' },
  { pattern: 'qu est ce que la liberte de la presse', response: 'La liberté de la presse permet aux journalistes d\'informer sans censure. Elle est protégée par la loi dans de nombreux pays.', category: 'médias' },
  { pattern: 'comment verifier une source', response: 'Cherchez l\'auteur, la date et l\'organisme. Croisez avec un média reconnu et remontez à l\'image ou au document d\'origine.', category: 'médias' },
];

// Quatrième banque : approfondissement de tous les thèmes (niveau détaillé).
const TRAINING_PACK_4 = [
  // ---- Lieux célèbres ----
  { pattern: 'quelle est la hauteur de la tour eiffel', response: 'La tour Eiffel mesure 330 mètres avec ses antennes. Elle a été construite pour l\'Exposition universelle de 1889.', category: 'géographie' },
  { pattern: 'combien de marches a la tour eiffel', response: 'La tour Eiffel compte 1 665 marches jusqu\'au sommet. Les ascenseurs sont souvent utilisés à la place.', category: 'géographie' },
  { pattern: 'quand a ete construite la tour eiffel', response: 'La tour Eiffel a été construite de 1887 à 1889, par Gustave Eiffel, pour l\'Exposition universelle de Paris.', category: 'géographie' },

  // ---- Actualité et institutions ----
  { pattern: 'ou se trouve le siege de l onu', response: "Le siège de l'ONU est à New York. L'Organisation a aussi des bureaux à Genève, Nairobi et Vienne.", category: 'actualité' },
  { pattern: 'quels pays ont un droit de veto a l onu', response: "Cinq pays ont un droit de veto au Conseil de sécurité : les États-Unis, la Russie, la Chine, la France et le Royaume-Uni.", category: 'actualité' },
  { pattern: 'ou siege le parlement europeen', response: "Le Parlement européen siège à Strasbourg pour les sessions plénières, et travaille à Bruxelles et au Luxembourg.", category: 'actualité' },
  { pattern: 'combien de pays utilisent l euro', response: "La zone euro compte une vingtaine de pays, dont la France, l'Allemagne, l'Espagne et l'Italie. L'euro circule depuis 2002.", category: 'actualité' },
  { pattern: 'combien de pays dans l otan', response: "L'OTAN compte 32 membres depuis l'entrée de la Suède en 2024. Son siège est à Bruxelles.", category: 'actualité' },
  { pattern: 'combien de categories de prix nobel', response: 'Il existe six prix Nobel : physique, chimie, médecine, littérature, paix et économie.', category: 'actualité' },
  { pattern: 'ou se trouvent les jeux olympiques de 2028', response: "Les Jeux olympiques d'été 2028 auront lieu à Los Angeles, aux États-Unis. Ceux de 2032 à Brisbane, en Australie.", category: 'actualité' },
  { pattern: 'ou se trouve le siege de l unesco', response: "L'UNESCO a son siège à Paris. Elle protège le patrimoine mondial et l'éducation.", category: 'actualité' },
  { pattern: 'qu est ce que le g20', response: 'Le G20 réunit les vingt principales économies du monde. Il coordonne les réponses aux crises économiques et financières.', category: 'actualité' },

  // ---- Géographie approfondie ----
  { pattern: 'quel est l endroit le plus profond des oceans', response: "La fosse des Mariannes, dans le Pacifique, descend à environ 10 900 mètres. C'est le point le plus profond connu.", category: 'géographie' },
  { pattern: 'quelle est la plus grande ile du monde', response: 'Le Groenland est la plus grande île du monde. Il est rattaché au Danemark.', category: 'géographie' },
  { pattern: 'quel est le plus grand lac du monde', response: 'La mer Caspienne est la plus vaste étendue d\'eau fermée du monde, plus grande que l\'Allemagne.', category: 'géographie' },
  { pattern: 'quel est le plus grand desert du monde', response: "Le plus grand désert du monde est l'Antarctique : c'est un désert froid, où il pleut très peu.", category: 'géographie' },
  { pattern: 'quels sont les types de climats', response: 'On distingue des climats équatoriaux, tropicaux, désertiques, tempérés, continentaux et polaires.', category: 'géographie' },
  { pattern: 'qu est ce que la mousson', response: 'La mousson est un vent saisonnier qui apporte de fortes pluies en été, surtout en Asie du Sud.', category: 'géographie' },
  { pattern: 'qu est ce que le gulf stream', response: "Le Gulf Stream est un courant chaud de l'Atlantique. Il adoucit le climat de l'Europe de l'Ouest.", category: 'géographie' },
  { pattern: 'a quoi servent la latitude et la longitude', response: "La latitude situe un point au nord ou au sud de l'équateur. La longitude le situe à l'est ou à l'ouest de Greenwich.", category: 'géographie' },
  { pattern: 'quel est le plus petit pays du monde', response: 'Le Vatican est le plus petit État du monde, avec environ 0,44 kilomètre carré.', category: 'géographie' },

  // ---- Histoire approfondie ----
  { pattern: 'quand est tombé l empire romain d occident', response: "L'Empire romain d'Occident tombe en 476, quand le dernier empereur est déposé. C'est la fin de l'Antiquité.", category: 'histoire' },
  { pattern: 'quand charlemagne a t il ete couronne', response: "Charlemagne a été couronné empereur à Rome le 25 décembre 800 par le pape Léon III.", category: 'histoire' },
  { pattern: 'quand ont eu lieu les croisades', response: 'Les croisades se déroulent de 1096 à 1291. Elles visent à reprendre les lieux saints du Proche-Orient.', category: 'histoire' },
  { pattern: 'quel roi a fait construire versailles', response: 'Louis XIV a fait agrandir le château de Versailles, où la cour s\'installe en 1682. Il règne de 1643 à 1715.', category: 'histoire' },
  { pattern: 'quand a eu lieu la revolution industrielle', response: 'La révolution industrielle commence en Grande-Bretagne au XVIIIe siècle, puis gagne l\'Europe au XIXe siècle.', category: 'histoire' },
  { pattern: 'quand s est terminee la guerre froide', response: "La guerre froide oppose les États-Unis et l'URSS de 1947 à 1991. Elle finit avec la dissolution de l'URSS.", category: 'histoire' },
  { pattern: 'quand l esclavage a t il ete aboli en france', response: "La France abolit définitivement l'esclavage en 1848, sous l'impulsion de Victor Schœlcher.", category: 'histoire' },
  { pattern: 'quand ont ete construites les pyramides de gizeh', response: 'Les pyramides de Gizeh ont été construites vers 2560 avant notre ère, pour les pharaons Khéops, Khéphren et Mykérinos.', category: 'histoire' },
  { pattern: 'qu est ce que la democratie athenienne', response: "Athènes invente la démocratie au Ve siècle avant notre ère : les citoyens votent les lois à l'Assemblée.", category: 'histoire' },

  // ---- Sciences approfondies ----
  { pattern: 'qu est ce que la relativite', response: 'La relativité d\'Einstein décrit le temps et l\'espace comme liés. Restreinte en 1905, générale en 1915, elle explique la gravité par la courbure de l\'espace-temps.', category: 'sciences' },
  { pattern: 'qui a decouvert la structure de l adn', response: 'La double hélice de l\'ADN a été décrite en 1953 par James Watson et Francis Crick, à partir des travaux de Rosalind Franklin.', category: 'sciences' },
  { pattern: 'qu est ce que la loi de newton', response: 'La première loi de Newton dit qu\'un corps garde son mouvement si aucune force ne s\'exerce sur lui. Les deux autres relient force, masse et accélération.', category: 'sciences' },
  { pattern: 'qu est ce que l energie cinetique', response: 'L\'énergie cinétique est l\'énergie d\'un corps en mouvement. Elle vaut la moitié de la masse multipliée par la vitesse au carré.', category: 'sciences' },
  { pattern: 'qu est ce que une mole', response: 'Une mole contient 6,022 × 10²³ entités, comme des atomes ou des molécules. C\'est le nombre d\'Avogadro.', category: 'chimie' },
  { pattern: 'qu est ce que un ion', response: 'Un ion est un atome qui a perdu ou gagné des électrons. Il devient positif ou négatif.', category: 'sciences' },
  { pattern: 'qu est ce que la masse volumique', response: 'La masse volumique est la masse d\'un volume donné. Elle se calcule en divisant la masse par le volume, en kg/m³.', category: 'sciences' },
  { pattern: 'pourquoi le ciel est il bleu', response: 'Les petites molécules de l\'air diffusent surtout la lumière bleue du Soleil. C\'est ce bleu que l\'on voit partout.', category: 'sciences' },
  { pattern: 'qu est ce que un vaccin a arn messager', response: 'Un vaccin à ARN messager donne à nos cellules la consigne de fabriquer une protéine du virus. Le système immunitaire apprend alors à la reconnaître.', category: 'sciences' },

  // ---- Mathématiques approfondies ----
  { pattern: 'qu est ce que le theoreme de thales', response: 'Le théorème de Thalès permet de calculer des longueurs dans deux droites parallèles coupées par des sécantes : les rapports sont égaux.', category: 'mathématiques' },
  { pattern: 'qu est ce que une derivee', response: 'La dérivée mesure la vitesse de variation d\'une fonction. En un point, c\'est la pente de la tangente à la courbe.', category: 'mathématiques' },
  { pattern: 'qu est ce que une integrale', response: 'Une intégrale calcule une accumulation, souvent l\'aire sous une courbe entre deux bornes.', category: 'mathématiques' },
  { pattern: 'qu est ce que la trigonometrie', response: 'La trigonométrie relie les angles et les côtés d\'un triangle. Elle utilise le sinus, le cosinus et la tangente.', category: 'mathématiques' },
  { pattern: 'qu est ce que l ecart type', response: 'L\'écart type mesure la dispersion des valeurs autour de la moyenne. Un écart type faible indique des valeurs proches.', category: 'mathématiques' },
  { pattern: 'qu est ce que le nombre d or', response: 'Le nombre d\'or vaut environ 1,618. On le retrouve dans des proportions harmonieuses, en art et en architecture.', category: 'mathématiques' },
  { pattern: 'qu est ce que une suite geometrique', response: 'Une suite géométrique multiplie chaque terme par une raison fixe. Exemple : 2, 6, 18, 54, de raison 3.', category: 'mathématiques' },
  { pattern: 'a quoi sert un logarithme', response: 'Le logarithme transforme une multiplication en addition. Il sert à résoudre des équations avec des puissances et des exponentielles.', category: 'mathématiques' },
  { pattern: 'qu est ce que un vecteur', response: 'Un vecteur est une flèche définie par une direction, un sens et une longueur. Il sert à décrire des déplacements et des forces.', category: 'mathématiques' },

  // ---- Programmation approfondie ----
  { pattern: 'qu est ce que l heritage en programmation', response: 'L\'héritage permet à une classe de reprendre les propriétés d\'une autre classe, et d\'en ajouter ou d\'en modifier.', category: 'programmation' },
  { pattern: 'quelle est la difference entre une pile et une file', response: 'Une pile suit le dernier entré, premier sorti. Une file suit le premier entré, premier sorti.', category: 'programmation' },
  { pattern: 'qu est ce que un test unitaire', response: 'Un test unitaire vérifie une petite partie du code, automatiquement. Il prévient les régressions quand on modifie le programme.', category: 'programmation' },
  { pattern: 'qu est ce que le refactoring', response: 'Le refactoring réécrit le code pour le rendre plus clair, sans changer son comportement observable.', category: 'programmation' },
  { pattern: 'qu est ce que l integration continue', response: 'L\'intégration continue exécute les tests et le build à chaque envoi de code. On repère les erreurs très vite.', category: 'programmation' },
  { pattern: 'qu est ce que docker', response: 'Docker emballe une application avec ses dépendances dans un conteneur. Le conteneur tourne de la même façon partout.', category: 'programmation' },
  { pattern: 'que signifie une erreur http 404', response: 'Le code 404 signifie que la ressource demandée n\'existe pas. Le 200 signale un succès et le 500 une erreur du serveur.', category: 'programmation' },
  { pattern: 'qu est ce que une api rest', response: 'Une API REST expose des ressources par des adresses, et utilise les méthodes HTTP : GET pour lire, POST pour créer, PUT pour modifier, DELETE pour supprimer.', category: 'programmation' },
  { pattern: 'qu est ce que un websocket', response: 'Un WebSocket garde une connexion ouverte entre le navigateur et le serveur. Les deux côtés peuvent envoyer des messages à tout moment.', category: 'programmation' },
  { pattern: 'a quoi sert un cache', response: 'Un cache garde une copie de données pour répondre plus vite. Il faut le vider ou l\'expirer quand les données changent.', category: 'programmation' },
  { pattern: 'a quoi sert un index dans une base de donnees', response: 'Un index accélère les recherches dans une table, comme l\'index d\'un livre. Il ralentit un peu les écritures.', category: 'programmation' },
  { pattern: 'qu est ce que une branche git', response: 'Une branche git est une ligne de développement indépendante. On y travaille, puis on la fusionne dans la branche principale.', category: 'programmation' },
  { pattern: 'qu est ce que une pull request', response: 'Une pull request demande de relire et de fusionner une branche dans une autre. Elle sert à vérifier le code avant de l\'intégrer.', category: 'programmation' },
  { pattern: 'qu est ce que async await', response: 'async et await écrivent du code asynchrone comme du code normal : on attend la fin d\'une opération sans bloquer le programme.', category: 'programmation' },
  { pattern: 'qu est ce que une promesse en javascript', response: 'Une promesse représente une valeur qui arrivera plus tard. On la traite avec then et catch, ou avec await.', category: 'programmation' },
  { pattern: 'qu est ce qu une closure', response: 'Une closure est une fonction qui garde accès aux variables de l\'endroit où elle a été créée, même après ce retour.', category: 'programmation' },

  // ---- Langues approfondies ----
  { pattern: 'quand utilise t on le subjonctif', response: 'Le subjonctif s\'emploie après des verbes ou des expressions de volonté, de doute ou de nécessité : il faut que tu viennes.', category: 'langues' },
  { pattern: 'quand utilise t on le conditionnel', response: 'Le conditionnel exprime une action soumise à une condition, un souhait ou une politesse : je viendrais si je pouvais.', category: 'langues' },
  { pattern: 'quand accorde t on le participe passe avec avoir', response: 'Avec l\'auxiliaire avoir, le participe passé s\'accorde avec le complément d\'objet direct placé avant : les lettres que j\'ai écrites.', category: 'langues' },
  { pattern: 'quand ecrire a sans accent', response: 'On écrit « a » sans accent quand c\'est le verbe avoir : il a faim. On écrit « à » avec accent quand c\'est une préposition : aller à Paris.', category: 'langues' },
  { pattern: 'quelle difference entre sa et ca', response: '« sa » est un déterminant possessif : sa maison. « ça » est un pronom démonstratif : ça va.', category: 'langues' },
  { pattern: 'quelle difference entre leur et leurs', response: '« leur » est singulier pour un objet unique, « leurs » est pluriel pour plusieurs objets : leur voiture, leurs enfants.', category: 'langues' },
  { pattern: 'qu est ce que le plus que parfait', response: 'Le plus-que-parfait exprime une action passée avant une autre action passée : j\'avais mangé avant qu\'il arrive.', category: 'langues' },
  { pattern: 'quels sont les faux amis en anglais', response: 'Les faux amis ressemblent à un mot français mais ont un autre sens. « Actually » veut dire en fait, pas actuellement.', category: 'langues' },
  { pattern: 'quels sont les temps irreguliers en anglais', response: 'Beaucoup de verbes anglais sont irréguliers : go, went, gone ; take, took, taken ; see, saw, seen.', category: 'langues' },
  { pattern: 'qu est ce que l alphabet phonetique', response: 'L\'alphabet phonétique international note les sons, et non l\'orthographe. Il permet de prononcer toutes les langues.', category: 'langues' },

  // ---- Code de la route approfondi ----
  { pattern: 'sur quelle voie doit on rouler sur autoroute', response: 'On roule sur la voie la plus à droite. Les voies de gauche servent uniquement à dépasser.', category: 'code de la route' },
  { pattern: 'peut on s arreter sur la bande d arret d urgence', response: 'La bande d\'arrêt d\'urgence est réservée aux urgences et aux véhicules de secours. On y met le gilet avant de sortir.', category: 'code de la route' },
  { pattern: 'quelle distance laisser en doublant un cycliste', response: 'Il faut laisser au moins 1,5 mètre hors agglomération et 1 mètre en agglomération pour dépasser un cycliste.', category: 'code de la route' },
  { pattern: 'quand faut il allumer ses feux dans un tunnel', response: 'Les feux de croisement sont obligatoires dans un tunnel, de jour comme de nuit.', category: 'code de la route' },
  { pattern: 'que faire a un passage a niveau', response: 'Ralentissez, vérifiez et ne vous engagez jamais si vous risquez d\'être arrêté sur les rails.', category: 'code de la route' },
  { pattern: 'que doit on avoir dans sa voiture en cas de controle', response: 'Le permis, la carte grise et l\'attestation d\'assurance sont obligatoires. L\'assurance est obligatoire pour rouler.', category: 'code de la route' },
  { pattern: 'qu est ce que le constat amiable', response: 'Le constat amiable est un formulaire rempli par les deux conducteurs après un accrochage, pour décrire les faits à l\'assurance.', category: 'code de la route' },
  { pattern: 'quand les pneus hiver sont ils obligatoires', response: 'Dans certaines zones montagneuses, les pneus hiver ou les chaînes sont obligatoires du 1er novembre au 31 mars.', category: 'code de la route' },
  { pattern: 'qu est ce que l eco conduite', response: 'L\'éco-conduite consiste à anticiper, accélérer doucement et garder une vitesse stable. Elle réduit la consommation et l\'usure.', category: 'code de la route' },
  { pattern: 'comment reagir face a un vehicule de secours', response: 'On ralentit, on serre à droite et on s\'arrête si nécessaire pour laisser passer le véhicule en intervention.', category: 'code de la route' },
  { pattern: 'quelles sont les regles pour une trottinette electrique', response: 'Une trottinette électrique est limitée à 25 km/h, interdite aux moins de 14 ans, et ne se conduit pas sur le trottoir.', category: 'code de la route' },
  { pattern: 'comment verifier l angle mort', response: 'On contrôle les rétroviseurs, puis on tourne la tête avant de changer de voie ou de tourner.', category: 'code de la route' },
  { pattern: 'quelle est la regle du feu tricolore', response: 'Rouge : arrêt. Orange : arrêt, sauf si c\'est dangereux. Vert : passage, si la voie est libre.', category: 'code de la route' },
];

// Cinquième banque : approfondissement des thèmes restants.
const TRAINING_PACK_5 = [
  // ---- Physique et chimie ----
  { pattern: 'qu est ce que la pression atmospherique', response: 'La pression atmosphérique est le poids de l\'air. Au niveau de la mer, elle vaut environ 1 013 hectopascals.', category: 'physique' },
  { pattern: 'quelle est l unite de la puissance', response: 'La puissance se mesure en watts. Un kilowattheure mesure une quantité d\'énergie consommée.', category: 'physique' },
  { pattern: 'qu est ce que l oxydation', response: 'L\'oxydation est une réaction avec l\'oxygène : le fer rouille, une pomme brunit. Elle peut être lente ou rapide.', category: 'chimie' },
  { pattern: 'quelle est la difference entre un acide et une base', response: 'Un acide a un pH inférieur à 7, une base un pH supérieur à 7. Le vinaigre est acide, le savon est basique.', category: 'chimie' },
  { pattern: 'qu est ce que la frequence d un son', response: 'La fréquence d\'un son se mesure en hertz. Plus elle est élevée, plus le son est aigu.', category: 'physique' },
  { pattern: 'qu est ce que l energie potentielle', response: 'L\'énergie potentielle est l\'énergie stockée par la position d\'un corps, par exemple un objet en hauteur.', category: 'physique' },
  { pattern: 'qu est ce que un conducteur electrique', response: 'Un conducteur laisse passer le courant, comme le cuivre. Un isolant le bloque, comme le plastique.', category: 'physique' },

  // ---- Biologie ----
  { pattern: 'qu est ce que la mitose', response: 'La mitose est la division d\'une cellule en deux cellules identiques. Elle permet la croissance et la réparation des tissus.', category: 'biologie' },
  { pattern: 'quelle est la difference entre une bacterie et un virus', response: 'Une bactérie est une cellule vivante, que les antibiotiques peuvent tuer. Un virus n\'est pas une cellule : il a besoin d\'un hôte.', category: 'biologie' },
  { pattern: 'a quoi servent les globules rouges', response: 'Les globules rouges transportent l\'oxygène des poumons vers les organes, grâce à l\'hémoglobine.', category: 'biologie' },
  { pattern: 'qu est ce que le systeme immunitaire', response: 'Le système immunitaire défend le corps contre les microbes. Il reconnaît l\'ennemi, puis le détruit.', category: 'biologie' },
  { pattern: 'a quoi servent les reins', response: 'Les reins filtrent le sang et produisent l\'urine. Ils règlent aussi l\'eau et les sels du corps.', category: 'biologie' },
  { pattern: 'qu est ce que la digestion', response: 'La digestion décompose les aliments en nutriments, qui passent dans le sang. Elle commence dans la bouche et finit dans l\'intestin.', category: 'biologie' },
  { pattern: 'qu est ce que les hormones', response: 'Les hormones sont des messagers chimiques produits par des glandes. Elles règlent la croissance, le sommeil ou la faim.', category: 'biologie' },
  { pattern: 'qu est ce que crispr', response: 'CRISPR est un outil de modification génétique. Il permet de couper l\'ADN à un endroit précis.', category: 'biologie' },

  // ---- Astronomie ----
  { pattern: 'a quelle distance est le soleil', response: 'Le Soleil est à environ 150 millions de kilomètres de la Terre. Sa lumière met 8 minutes à nous parvenir.', category: 'astronomie' },
  { pattern: 'pourquoi y a t il des saisons', response: 'Les saisons viennent de l\'inclinaison de l\'axe de la Terre, à 23,4 degrés. Chaque hémisphère reçoit alors plus ou moins de lumière.', category: 'astronomie' },
  { pattern: 'pourquoi y a t il des marees', response: 'Les marées sont causées par l\'attraction de la Lune et du Soleil sur les océans.', category: 'astronomie' },
  { pattern: 'qu est ce que une eclipse', response: 'Une éclipse de Soleil arrive quand la Lune passe devant lui. Une éclipse de Lune arrive quand la Terre projette son ombre sur la Lune.', category: 'astronomie' },
  { pattern: 'qu est ce que une exoplanete', response: 'Une exoplanète est une planète qui tourne autour d\'une autre étoile que le Soleil. On en connaît plus de 5 000.', category: 'astronomie' },
  { pattern: 'a quelle vitesse la terre tourne t elle autour du soleil', response: 'La Terre tourne autour du Soleil à environ 30 kilomètres par seconde.', category: 'astronomie' },

  // ---- Économie ----
  { pattern: 'quelle est la difference entre dette et deficit', response: 'Le déficit est le manque d\'un budget annuel. La dette est le total des emprunts accumulés.', category: 'économie' },
  { pattern: 'qu est ce que le taux d interet', response: 'Le taux d\'intérêt est le prix de l\'argent prêté, exprimé en pourcentage par an.', category: 'économie' },
  { pattern: 'qu est ce que le chomage', response: 'Le chômage mesure les personnes sans emploi qui en cherchent un. On l\'exprime souvent en pourcentage de la population active.', category: 'économie' },
  { pattern: 'qu est ce que le pib par habitant', response: 'Le PIB par habitant divise la richesse produite par le nombre d\'habitants. Il permet de comparer les pays.', category: 'économie' },
  { pattern: 'qu est ce que l economie circulaire', response: 'L\'économie circulaire répare, réutilise et recycle au lieu de jeter. Elle réduit les déchets et l\'usage des ressources.', category: 'économie' },
  { pattern: 'qu est ce que le protectionnisme', response: 'Le protectionnisme protège l\'économie nationale par des taxes ou des quotas sur les importations.', category: 'économie' },
  { pattern: 'qu est ce que le bitcoin', response: 'Le bitcoin est une monnaie numérique, créée en 2009. Elle fonctionne sans banque centrale, sur une chaîne de blocs.', category: 'économie' },

  // ---- Droit ----
  { pattern: 'quelle est la hierarchie des normes en droit', response: 'La Constitution domine les traités, puis les lois, puis les décrets, puis les arrêtés. Une norme ne peut contredire celle du dessus.', category: 'droit' },
  { pattern: 'quelle est la difference entre un cdi et un cdd', response: 'Le CDI est un contrat à durée indéterminée. Le CDD a une date de fin ou une mission précise.', category: 'droit' },
  { pattern: 'qu est ce que la periode d essai', response: 'La période d\'essai permet à l\'employeur et au salarié de vérifier que le poste convient. Sa durée dépend du contrat et de la convention collective.', category: 'droit' },
  { pattern: 'qu est ce qu un licenciement', response: 'Le licenciement met fin au contrat à l\'initiative de l\'employeur. Il doit avoir une cause réelle et sérieuse.', category: 'droit' },
  { pattern: 'qu est ce que le conseil de prud hommes', response: 'Le conseil de prud\'hommes juge les litiges entre salariés et employeurs, par exemple sur un salaire non payé.', category: 'droit' },
  { pattern: 'qu est ce que le droit d auteur', response: 'Le droit d\'auteur protège une œuvre et son créateur. Il interdit la copie sans autorisation.', category: 'droit' },
  { pattern: 'qu est ce qu un bail', response: 'Un bail est le contrat de location d\'un logement. Il fixe le loyer, la durée et les obligations du locataire et du propriétaire.', category: 'droit' },

  // ---- Philosophie ----
  { pattern: 'quelle est l allegorie de la caverne', response: 'Platon décrit des prisonniers qui prennent des ombres pour la réalité. Sortir de la caverne, c\'est accéder à la connaissance.', category: 'philosophie' },
  { pattern: 'qu est ce que le contrat social', response: 'Le contrat social, pensé par Rousseau, est l\'accord par lequel un peuple accepte des règles communes pour vivre ensemble.', category: 'philosophie' },
  { pattern: 'qu est ce que l existentialisme', response: 'L\'existentialisme soutient que l\'existence précède l\'essence : nous construisons notre vie par nos choix. Sartre en est la figure majeure.', category: 'philosophie' },
  { pattern: 'qui etait aristote', response: 'Aristote était un philosophe grec, disciple de Platon et précepteur d\'Alexandre le Grand. Il a écrit sur la logique, la physique et la politique.', category: 'philosophie' },
  { pattern: 'qu est ce que l epicurisme', response: 'L\'épicurisme recherche le bonheur par des plaisirs simples et l\'absence de trouble, pas par l\'excès.', category: 'philosophie' },
  { pattern: 'qu est ce que la verite en philosophie', response: 'La vérité est ce qui correspond aux faits, ou ce qui est cohérent et justifié. Les philosophes en discutent depuis l\'Antiquité.', category: 'philosophie' },

  // ---- Psychologie ----
  { pattern: 'combien de temps dure la memoire a court terme', response: 'La mémoire à court terme garde environ sept éléments pendant une vingtaine de secondes.', category: 'psychologie' },
  { pattern: 'pourquoi le sommeil est il important pour la memoire', response: 'Pendant le sommeil, le cerveau range et consolide les souvenirs de la journée. Le sommeil profond fixe les apprentissages.', category: 'psychologie' },
  { pattern: 'qu est ce que la dissonance cognitive', response: 'La dissonance cognitive est le malaise causé par deux idées contradictoires. On cherche alors à réduire l\'écart.', category: 'psychologie' },
  { pattern: 'qu est ce que la motivation intrinseque', response: 'La motivation intrinsèque vient du plaisir de faire l\'activité elle-même, sans récompense extérieure.', category: 'psychologie' },
  { pattern: 'comment mieux apprendre', response: 'Espacer les révisions, se tester et expliquer à voix haute font mieux retenir qu\'une longue relecture.', category: 'psychologie' },
  { pattern: 'qu est ce que le flow', response: 'Le flow est l\'état de concentration totale dans une activité, quand le défi correspond au niveau de compétence.', category: 'psychologie' },

  // ---- Environnement ----
  { pattern: 'quels sont les principaux gaz a effet de serre', response: 'Les principaux gaz à effet de serre sont le dioxyde de carbone, le méthane, le protoxyde d\'azote et les gaz fluorés.', category: 'environnement' },
  { pattern: 'de combien s est rechauffe la planete', response: 'La planète s\'est réchauffée d\'environ 1,2 degré Celsius depuis l\'ère préindustrielle.', category: 'environnement' },
  { pattern: 'quelles sont les energies fossiles', response: 'Les énergies fossiles sont le pétrole, le charbon et le gaz naturel. Elles viennent de matières organiques enfouies.', category: 'environnement' },
  { pattern: 'quelle part du mix electrique francais est nucleaire', response: 'Le nucléaire fournit environ deux tiers de l\'électricité en France.', category: 'environnement' },
  { pattern: 'qu est ce que l empreinte numerique', response: 'L\'empreinte numérique vient des appareils, des réseaux et des serveurs. Un usage long et des appareils renouvelés souvent la font grandir.', category: 'environnement' },
  { pattern: 'quels sont les objectifs de developpement durable', response: 'L\'ONU a fixé 17 objectifs de développement durable pour 2030 : pauvreté, faim, santé, éducation, climat, égalité.', category: 'environnement' },

  // ---- Secours et santé ----
  { pattern: 'que faire si quelqu un s etouffe', response: 'Si la personne tousse encore, laissez-la tousser. Sinon, donnez jusqu\'à cinq claques dans le dos, puis appelez le 15.', category: 'secours' },
  { pattern: 'que faire en cas d hemorragie', response: 'Appuyez fort sur la plaie avec un tissu propre, allongez la personne et appelez le 15.', category: 'secours' },
  { pattern: 'a quoi sert un defibrillateur', response: 'Le défibrillateur analyse le cœur et envoie un choc si nécessaire. Il indique chaque geste par la voix.', category: 'secours' },
  { pattern: 'que faire en cas de noyade', response: 'Sortez la personne de l\'eau sans vous mettre en danger, vérifiez sa respiration et appelez le 15 ou le 18.', category: 'secours' },
  { pattern: 'que faire en cas de coup de chaleur', response: 'Mettez la personne à l\'ombre, déshabillez-la et rafraîchissez-la avec de l\'eau. Appelez le 15 si elle perd connaissance.', category: 'secours' },
  { pattern: 'que faire en cas de piqure de guepe', response: 'Retirez le dard avec l\'ongle, lavez et appliquez du froid. Appelez le 15 en cas de gêne respiratoire.', category: 'santé' },
  { pattern: 'combien de temps dure une grippe', response: 'Une grippe dure environ une semaine, avec fièvre, courbatures et fatigue.', category: 'santé' },

  // ---- Nutrition ----
  { pattern: 'qu est ce que l index glycemique', response: 'L\'index glycémique mesure la vitesse à laquelle un aliment fait monter le sucre dans le sang. Plus il est bas, plus la hausse est lente.', category: 'nutrition' },
  { pattern: 'quelles sont les sources de proteines vegetales', response: 'Les légumineuses, le tofu, les céréales complètes, les oléagineux et les graines apportent des protéines végétales.', category: 'nutrition' },
  { pattern: 'qu est ce que les omega 3', response: 'Les oméga-3 sont des graisses essentielles, présentes dans les poissons gras, les noix et l\'huile de colza.', category: 'nutrition' },
  { pattern: 'combien de fibres faut il par jour', response: 'Il est conseillé d\'en consommer environ 25 à 30 grammes par jour : fruits, légumes, légumineuses et céréales complètes.', category: 'nutrition' },
  { pattern: 'comment lire une etiquette alimentaire', response: 'Regardez la quantité par 100 g, la liste des ingrédients et les sucres ajoutés. Le premier ingrédient est le plus abondant.', category: 'nutrition' },
  { pattern: 'faut il boire du cafe', response: 'Le café reste raisonnable jusqu\'à environ trois ou quatre tasses par jour chez l\'adulte. Le soir, il gêne le sommeil.', category: 'nutrition' },

  // ---- Musique ----
  { pattern: 'quelle est la difference entre un majeur et un mineur', response: 'Un accord majeur sonne clair et stable, un accord mineur sonne plus sombre. Le majeur a une tierce plus haute.', category: 'musique' },
  { pattern: 'combien de temps dure une mesure a quatre temps', response: 'Une mesure à quatre temps contient quatre temps. Le tempo indique le nombre de temps par minute.', category: 'musique' },
  { pattern: 'que signifie un diese en musique', response: 'Un dièse hausse une note d\'un demi-ton. Un bémol la baisse d\'un demi-ton.', category: 'musique' },
  { pattern: 'qu est ce que un orchestre symphonique', response: 'Un orchestre symphonique réunit cordes, bois, cuivres et percussions. Il peut compter plus de quatre-vingts musiciens.', category: 'musique' },
  { pattern: 'qu est ce que le hip hop', response: 'Le hip-hop naît dans le Bronx à New York, dans les années 1970. Il réunit rap, danse, DJ et graffiti.', category: 'musique' },
  { pattern: 'quel compositeur etait sourd', response: 'Beethoven est devenu sourd à la fin de sa vie. Il a continué à composer, notamment sa Neuvième Symphonie.', category: 'musique' },

  // ---- Cinéma, art, littérature ----
  { pattern: 'qui a invente le cinema', response: 'Les frères Lumière ont organisé la première projection publique payante en 1895, à Paris. Georges Méliès a ensuite inventé les effets spéciaux.', category: 'cinéma' },
  { pattern: 'qu est ce que la nouvelle vague', response: 'La Nouvelle Vague est un mouvement du cinéma français des années 1960, avec Truffaut et Godard. Les jeunes réalisateurs tournent en extérieur, avec peu de moyens.', category: 'cinéma' },
  { pattern: 'qu est ce que le surrealisme', response: 'Le surréalisme est un mouvement artistique et littéraire des années 1920. Il explore le rêve et l\'inconscient, avec Dalí et Breton.', category: 'art' },
  { pattern: 'qui a peint la nuit etoilee', response: 'Vincent van Gogh a peint « La Nuit étoilée » en 1889, pendant son séjour à Saint-Rémy-de-Provence.', category: 'art' },
  { pattern: 'quel est le plus grand musee du monde', response: 'Le Louvre, à Paris, est le plus grand musée d\'art du monde par sa surface d\'exposition.', category: 'art' },
  { pattern: 'qu est ce que le prix goncourt', response: 'Le prix Goncourt est le plus prestigieux prix littéraire français. Il récompense un roman, chaque année en novembre.', category: 'littérature' },
  { pattern: 'qui a cree tintin', response: 'Hergé, de son vrai nom Georges Remi, a créé Tintin en 1929. La bande dessinée raconte les aventures du reporter.', category: 'littérature' },
  { pattern: 'qu est ce que le manga', response: 'Le manga est la bande dessinée japonaise. Il se lit traditionnellement de droite à gauche.', category: 'littérature' },

  // ---- Sport ----
  { pattern: 'qu est ce que la regle du hors jeu au football', response: 'Un joueur est hors-jeu s\'il est plus près du but adverse que le ballon et l\'avant-dernier défenseur, au moment de la passe.', category: 'sport' },
  { pattern: 'que signifie un carton jaune', response: 'Un carton jaune est un avertissement. Deux cartons jaunes dans le même match donnent un carton rouge.', category: 'sport' },
  { pattern: 'combien de temps dure un match de football', response: 'Un match de football dure deux mi-temps de 45 minutes, plus le temps additionnel.', category: 'sport' },
  { pattern: 'comment fonctionne le classement du tour de france', response: 'Le classement général additionne les temps de chaque étape. Le maillot jaune est porté par le premier.', category: 'sport' },
  { pattern: 'qu est ce que le tennis de table', response: 'Le tennis de table, ou ping-pong, se joue avec une raquette et une balle légère sur une table. Un set va jusqu\'à 11 points.', category: 'sport' },
  { pattern: 'combien de sets pour gagner un match de tennis feminin', response: 'En simple dames, la plupart des tournois se jouent au meilleur des trois sets. Les Grands Chelems masculins se jouent en cinq sets.', category: 'sport' },

  // ---- Numérique ----
  { pattern: 'qu est ce que une adresse ip', response: 'Une adresse IP identifie un appareil sur un réseau. Elle permet d\'acheminer les données vers le bon destinataire.', category: 'numérique' },
  { pattern: 'a quoi sert le dns', response: 'Le DNS traduit un nom de site en adresse IP, comme un annuaire. Sans lui, il faudrait retenir des numéros.', category: 'numérique' },
  { pattern: 'quelle est la difference entre http et https', response: 'HTTPS chiffre les échanges entre le navigateur et le site. Le cadenas indique que la connexion est protégée.', category: 'numérique' },
  { pattern: 'qu est ce que un cookie', response: 'Un cookie est un petit fichier déposé par un site. Il garde une session ou mémorise des préférences, et sert parfois au suivi publicitaire.', category: 'numérique' },
  { pattern: 'a quoi sert un vpn', response: 'Un VPN chiffre le trafic et masque l\'adresse IP. Il protège sur un réseau public, sans rendre anonyme.', category: 'numérique' },
  { pattern: 'qu est ce que un deepfake', response: 'Un deepfake est une image, une voix ou une vidéo truquée par intelligence artificielle. Il faut vérifier la source avant de croire.', category: 'numérique' },
  { pattern: 'qu est ce que la blockchain', response: 'La blockchain est un registre partagé et infalsifiable, où chaque bloc contient le précédent. Elle sert aux cryptomonnaies et à la traçabilité.', category: 'numérique' },
  { pattern: 'comment fonctionne un algorithme de recommandation', response: 'Il compare vos usages à ceux d\'autres utilisateurs pour proposer des contenus proches. Cela peut enfermer dans une bulle.', category: 'numérique' },

  // ---- Mécanique ----
  { pattern: 'a quoi sert l embrayage', response: 'L\'embrayage relie le moteur aux roues. Il permet de démarrer et de changer de vitesse en douceur.', category: 'mécanique' },
  { pattern: 'qu est ce que l abs', response: 'L\'ABS empêche les roues de se bloquer au freinage. La voiture reste dirigéeable.', category: 'mécanique' },
  { pattern: 'a quoi sert le catalyseur', response: 'Le catalyseur transforme une partie des gaz polluants en gaz moins nocifs. Il réduit la pollution à l\'échappement.', category: 'mécanique' },
  { pattern: 'quand changer les amortisseurs', response: 'Les amortisseurs se contrôlent vers 80 000 à 100 000 kilomètres, ou dès que la voiture rebondit trop.', category: 'mécanique' },
  { pattern: 'a quoi sert le liquide de refroidissement', response: 'Le liquide de refroidissement évacue la chaleur du moteur. Il faut vérifier son niveau moteur froid.', category: 'mécanique' },

  // ---- Jardinage et bricolage ----
  { pattern: 'quand tailler les arbustes', response: 'On taille la plupart des arbustes à fleurs juste après la floraison. Les arbustes à bois se taillent en hiver.', category: 'jardinage' },
  { pattern: 'qu est ce que le paillage', response: 'Le paillage couvre le sol de paille, de feuilles ou d\'écorces. Il garde l\'humidité et limite les mauvaises herbes.', category: 'jardinage' },
  { pattern: 'qu est ce que la rotation des cultures', response: 'La rotation change de plante chaque année sur une parcelle. Elle évite d\'épuiser le sol et limite les maladies.', category: 'jardinage' },
  { pattern: 'comment faire une bouture', response: 'Coupez une tige saine, retirez les feuilles du bas, plantez-la dans un terreau humide et gardez-la à la lumière.', category: 'jardinage' },
  { pattern: 'comment choisir une cheville', response: 'Choisissez la cheville selon le support : béton, brique ou placo. Le diamètre du foret doit correspondre à la cheville.', category: 'bricolage' },
  { pattern: 'quelles precautions prendre en electricite', response: 'Coupez le disjoncteur avant d\'intervenir, vérifiez l\'absence de courant et utilisez des outils isolés.', category: 'bricolage' },

  // ---- Mythologie et religions ----
  { pattern: 'quels sont les douze travaux d hercule', response: 'Hercule doit accomplir douze travaux, comme tuer le lion de Némée ou le sanglier d\'Érymanthe, pour expier sa faute.', category: 'mythologie' },
  { pattern: 'qui etait ulysse', response: 'Ulysse est le héros de l\'Odyssée d\'Homère. Il rentre à Ithaque après la guerre de Troie, après dix ans d\'épreuves.', category: 'mythologie' },
  { pattern: 'qui est thor dans la mythologie nordique', response: 'Thor est le dieu nordique du tonnerre. Il manie le marteau Mjöllnir.', category: 'mythologie' },
  { pattern: 'qui etait ra dans la mythologie egyptienne', response: 'Râ est le dieu égyptien du Soleil. Il traverse le ciel chaque jour sur sa barque.', category: 'mythologie' },
  { pattern: 'quels sont les cinq piliers de l islam', response: 'Les cinq piliers de l\'islam sont la profession de foi, la prière, l\'aumône, le jeûne du ramadan et le pèlerinage à La Mecque.', category: 'religion' },
  { pattern: 'qu est ce que la torah', response: 'La Torah est le texte sacré du judaïsme. Elle contient la loi et les cinq premiers livres de la Bible.', category: 'religion' },
  { pattern: 'qu est ce que le karma', response: 'Dans l\'hindouisme et le bouddhisme, le karma désigne les conséquences des actes sur les vies suivantes.', category: 'religion' },

  // ---- Éducation et emploi ----
  { pattern: 'combien de temps dure un bts', response: 'Un BTS dure deux ans après le bac. Il mêle cours et stages, et donne un diplôme professionnel.', category: 'éducation' },
  { pattern: 'qu est ce que parcoursup', response: 'Parcoursup est la plateforme d\'inscription aux formations supérieures en France. Les candidats formulent des vœux et reçoivent des réponses.', category: 'éducation' },
  { pattern: 'qu est ce que les credits ects', response: 'Les crédits ECTS mesurent le travail d\'un étudiant en Europe. Une année vaut 60 crédits.', category: 'éducation' },
  { pattern: 'qu est ce qu une classe preparatoire', response: 'Une classe préparatoire prépare en deux ans aux concours des grandes écoles. Le travail y est intense et encadré.', category: 'éducation' },
  { pattern: 'comment ecrire une lettre de motivation', response: 'Une lettre de motivation tient sur une page : vous, le poste, ce que vous apportez. Reliez chaque argument à l\'offre.', category: 'emploi' },
  { pattern: 'qu est ce que la reconversion professionnelle', response: 'La reconversion est un changement de métier. Elle passe souvent par une formation et un bilan de compétences.', category: 'emploi' },
  { pattern: 'qu est ce que la convention collective', response: 'La convention collective fixe les règles d\'un secteur : salaires, congés, préavis. Elle complète le Code du travail.', category: 'emploi' },

  // ---- Météo ----
  { pattern: 'qu est ce que l echelle de beaufort', response: 'L\'échelle de Beaufort mesure la force du vent, de 0 pour le calme à 12 pour l\'ouragan.', category: 'météo' },
  { pattern: 'comment se forme un orage', response: 'Un orage naît quand l\'air chaud et humide monte vite, forme un nuage d\'orage et produit pluie, éclairs et rafales.', category: 'météo' },
  { pattern: 'a partir de quelle temperature parle t on de canicule', response: 'On parle de canicule quand il fait très chaud jour et nuit pendant au moins trois jours, avec des seuils propres à chaque département.', category: 'météo' },
  { pattern: 'quelle est la pression atmospherique normale', response: 'La pression normale est d\'environ 1 013 hectopascals au niveau de la mer. En dessous, on parle de dépression.', category: 'météo' },

  // ---- Agriculture et transport ----
  { pattern: 'qu est ce que l agriculture raisonnee', response: 'L\'agriculture raisonnée réduit les intrants sans les interdire. Elle traite seulement quand c\'est nécessaire.', category: 'agriculture' },
  { pattern: 'qu est ce qu un circuit court', response: 'Un circuit court limite les intermédiaires entre le producteur et le consommateur. La vente directe en fait partie.', category: 'agriculture' },
  { pattern: 'qu est ce que la peche durable', response: 'La pêche durable respecte les quotas et les tailles de capture, pour laisser les espèces se renouveler.', category: 'agriculture' },
  { pattern: 'combien de passagers peut transporter un avion de ligne', response: 'Un avion de ligne courant transporte de 150 à 300 passagers. Les plus gros dépassent 500 places.', category: 'transport' },
  { pattern: 'qu est ce que le fret ferroviaire', response: 'Le fret ferroviaire transporte des marchandises par train. Il émet beaucoup moins de gaz à effet de serre que le camion.', category: 'transport' },
  { pattern: 'quelles sont les regles pour un velo electrique', response: 'Un vélo à assistance électrique est limité à 25 km/h et 250 watts. Il ne demande pas de permis.', category: 'transport' },

  // ---- Médias ----
  { pattern: 'qu est ce qu une agence de presse', response: 'Une agence de presse collecte l\'information et la revend aux médias. L\'AFP, basée à Paris, est l\'une des plus anciennes.', category: 'médias' },
  { pattern: 'qu est ce que le fact checking', response: 'Le fact-checking vérifie les affirmations publiques à partir de sources. Il indique si c\'est vrai, faux ou trompeur.', category: 'médias' },
  { pattern: 'quelles sont les limites de la liberte d expression', response: 'La liberté d\'expression s\'arrête là où commence la diffamation, l\'injure, l\'incitation à la haine ou la révélation de secrets.', category: 'médias' },
  { pattern: 'qu est ce que le droit de reponse', response: 'Le droit de réponse permet à une personne mise en cause de répondre dans le même média.', category: 'médias' },
];

// Index des grands domaines : une définition courte par domaine.
// Sert hors ligne : le bot répond « qu'est-ce que X ? » pour chaque domaine.
const DOMAIN_INDEX = {
  philosophie: "La philosophie interroge les grands principes : la connaissance, la morale, la politique et l'existence.",
  histoire: "L'histoire étudie les faits humains passés, à partir de traces, de textes et de fouilles.",
  geographie: 'La géographie décrit la surface de la Terre, ses milieux, ses populations et leurs échanges.',
  sociologie: 'La sociologie étudie les groupes humains, leurs normes, leurs inégalités et leurs institutions.',
  anthropologie: "L'anthropologie compare les cultures, les croyances et les modes de vie des sociétés humaines.",
  archeologie: "L'archéologie reconstruit les sociétés anciennes à partir de leurs objets et de leurs bâtiments.",
  linguistique: 'La linguistique étudie le langage : sons, grammaire, sens et évolution des langues.',
  psychologie: "La psychologie étudie les processus mentaux et les comportements, chez l'individu.",
  droit: 'Le droit rassemble les règles qui organisent la vie en société et les conflits entre personnes.',
  economie: "L'économie étudie la production, l'échange et la répartition des richesses.",
  gestion: "La gestion organise les ressources d'une organisation : personnes, argent, temps, outils.",
  comptabilite: "La comptabilité enregistre les mouvements d'argent d'une organisation et produit ses états financiers.",
  finance: "La finance étudie le financement des projets et la valeur du temps de l'argent.",
  banque: "La banque garde les dépôts, prête de l'argent et gère les paiements.",
  assurance: "L'assurance mutualise un risque : chacun paie une prime et les sinistres sont indemnisés.",
  immobilier: "L'immobilier couvre l'achat, la vente et la location des logements et des locaux.",
  marketing: 'Le marketing étudie les besoins des clients pour construire une offre et la vendre.',
  'ressources humaines': "Les ressources humaines recrutent, forment et gèrent les salariés d'une organisation.",
  logistique: 'La logistique organise le transport, le stockage et la livraison des marchandises.',
  industrie: "L'industrie transforme des matières premières en produits, souvent en série.",
  agriculture: "L'agriculture cultive le sol et élève des animaux pour nourrir les populations.",
  elevage: "L'élevage élève des animaux pour le lait, la viande, les œufs ou le travail.",
  peche: 'La pêche capture des poissons et des coquillages en mer, en eau douce ou par élevage.',
  sylviculture: 'La sylviculture entretient les forêts pour le bois, la biodiversité et la protection des sols.',
  environnement: "L'environnement regroupe les milieux naturels et l'effet des activités humaines sur eux.",
  climatologie: 'La climatologie étudie le climat et son évolution sur de longues périodes.',
  oceanographie: "L'océanographie étudie les océans : courants, température, chimie et vie marine.",
  geologie: "La géologie étudie les roches, les sols et l'histoire de la Terre.",
  volcanologie: 'La volcanologie étudie les volcans, leurs éruptions et leurs risques.',
  sismologie: 'La sismologie étudie les séismes et la propagation des ondes dans le sol.',
  paleontologie: 'La paléontologie étudie les fossiles pour reconstituer les espèces et les milieux anciens.',
  zoologie: 'La zoologie étudie les animaux : espèces, anatomie, comportement et milieux.',
  botanique: 'La botanique étudie les plantes : espèces, structure, croissance et usages.',
  genetique: "La génétique étudie l'hérédité et la transmission des gènes.",
  microbiologie: "La microbiologie étudie les êtres vivants invisibles à l'œil nu : bactéries, virus, champignons.",
  epidemiologie: "L'épidémiologie étudie la fréquence et les causes des maladies dans les populations.",
  medecine: 'La médecine prévient, diagnostique et soigne les maladies du corps humain.',
  pharmacie: 'La pharmacie prépare, délivre et contrôle les médicaments.',
  chirurgie: 'La chirurgie traite certaines maladies par une opération.',
  dentisterie: 'La dentisterie soigne les dents, les gencives et la bouche.',
  psychiatrie: 'La psychiatrie soigne les troubles mentaux, avec des soins et parfois des médicaments.',
  'soins infirmiers': 'Les soins infirmiers accompagnent le patient : surveillance, soins, éducation et coordination.',
  kinesitherapie: 'La kinésithérapie rééduque le mouvement par des exercices et des techniques manuelles.',
  nutrition: 'La nutrition étudie les aliments et ce dont le corps a besoin pour fonctionner.',
  'medecine veterinaire': 'La médecine vétérinaire soigne les animaux et protège la santé publique.',
  'sciences de l education': "Les sciences de l'éducation étudient comment les personnes apprennent et comment on enseigne.",
  mathematiques: 'Les mathématiques étudient les nombres, les formes, les structures et les raisonnements.',
  statistiques: 'Les statistiques résument des données et estiment ce qui reste incertain.',
  physique: "La physique étudie la matière, l'énergie, le mouvement et les forces.",
  chimie: 'La chimie étudie la composition de la matière et ses transformations.',
  astronomie: "L'astronomie étudie les astres, les planètes, les étoiles et l'univers.",
  informatique: "L'informatique traite l'information avec des machines : programmes, données, réseaux.",
  cybersecurite: 'La cybersécurité protège les systèmes et les données contre les attaques.',
  'intelligence artificielle': "L'intelligence artificielle regroupe les programmes qui accomplissent des tâches demandant normalement l'intelligence humaine.",
  robotique: 'La robotique conçoit des machines capables de percevoir, décider et agir.',
  'genie civil': 'Le génie civil conçoit les bâtiments, les ponts, les routes et les réseaux.',
  'genie mecanique': 'Le génie mécanique conçoit les machines, les moteurs et les pièces en mouvement.',
  'genie electrique': "Le génie électrique conçoit les circuits, les moteurs et les réseaux d'électricité.",
  'genie chimique': 'Le génie chimique passe de la réaction de laboratoire à la production industrielle.',
  aeronautique: "L'aéronautique conçoit et construit les avions, les hélicoptères et leurs moteurs.",
  spatial: 'Le domaine spatial conçoit les fusées, les satellites et les missions d’exploration.',
  architecture: "L'architecture conçoit les bâtiments et organise l'espace pour y vivre.",
  urbanisme: "L'urbanisme planifie la ville : logements, transports, espaces publics et services.",
  design: 'Le design conçoit des objets et des interfaces utiles, lisibles et agréables.',
  photographie: 'La photographie fixe la lumière sur un capteur pour produire une image.',
  musique: 'La musique organise des sons dans le temps : hauteur, rythme et timbre.',
  cinema: 'Le cinéma raconte des histoires par des images en mouvement et du son.',
  litterature: "La littérature est l'art d'écrire des textes : romans, poèmes, théâtre, essais.",
  art: "L'art exprime une vision par la peinture, la sculpture, le dessin ou l'installation.",
  mode: 'La mode crée des vêtements et des styles, entre usage, goût et industrie.',
  gastronomie: "La gastronomie est l'art de choisir, cuisiner et partager les aliments.",
  tourisme: "Le tourisme organise les voyages et l'accueil des visiteurs.",
  hotellerie: "L'hôtellerie accueille les voyageurs : chambres, services et restauration.",
  journalisme: "Le journalisme recherche, vérifie et publie des informations d'intérêt public.",
  edition: "L'édition sélectionne, fabrique et diffuse des livres et des textes.",
  publicite: 'La publicité fait connaître un produit ou une marque pour déclencher un achat.',
  transport: 'Le transport déplace des personnes et des marchandises par route, rail, air ou eau.',
  energie: "L'énergie couvre la production, la transformation et la distribution de puissance.",
  mines: 'Les mines extraient les minerais et les matériaux du sous-sol.',
  eau: "Le domaine de l'eau couvre le captage, le traitement et la distribution de l'eau potable.",
  dechets: "La gestion des déchets collecte, trie, recycle ou stocke ce que l'on jette.",
  construction: 'La construction bâtit des ouvrages : fondations, murs, toitures et réseaux.',
  artisanat: "L'artisanat fabrique ou répare des objets par un savoir-faire manuel.",
  sport: 'Le sport organise la pratique physique, ses règles et ses compétitions.',
  politique: 'La politique organise la vie commune : décisions, lois et représentation des citoyens.',
  diplomatie: 'La diplomatie conduit les relations entre États par la négociation.',
  defense: 'La défense protège un pays contre les menaces extérieures.',
  administration: "L'administration applique les lois et rend les services publics au quotidien.",
  justice: 'La justice tranche les litiges et juge les infractions selon la loi.',
  humanitaire: "L'humanitaire apporte secours et protection aux personnes touchées par une crise.",
  'cooperation internationale': "La coopération internationale organise l'aide et les accords entre pays.",
  'securite au travail': 'La sécurité au travail prévient les accidents et les maladies liés au travail.',
  qualite: "La qualité vérifie la conformité d'un produit ou d'un service à ce qui est attendu.",
  'propriete intellectuelle': 'La propriété intellectuelle protège les créations : marques, brevets, droits d’auteur.',
  'commerce international': 'Le commerce international échange des biens et des services entre pays.',
  entrepreneuriat: "L'entrepreneuriat crée une activité nouvelle à partir d'une idée et d'un besoin.",
};

// Sixième banque : domaines professionnels et techniques (niveau pratique).
const TRAINING_PACK_6 = [
  // ---- Banque et assurance ----
  { pattern: 'qu est ce que la banque de detail', response: 'La banque de détail prête et gère les comptes des particuliers et des petites entreprises, en agence ou en ligne.', category: 'banque' },
  { pattern: 'quelle est la difference entre un compte courant et un livret', response: "Le compte courant sert aux opérations du quotidien. Le livret épargne et rapporte des intérêts.", category: 'banque' },
  { pattern: 'qu est ce que le decouvert bancaire', response: "Le découvert est un solde négatif autorisé par la banque. Au-delà de l'autorisation, des frais s'appliquent.", category: 'banque' },
  { pattern: 'qu est ce que le scoring de credit', response: "Le scoring de crédit est une note calculée à partir des revenus, des charges et de l'historique de remboursement. Elle aide la banque à décider.", category: 'banque' },
  { pattern: 'qu est ce que l assurance habitation', response: "L'assurance habitation couvre le logement et la responsabilité envers les voisins. Elle est obligatoire pour un locataire.", category: 'assurance' },
  { pattern: 'quelle est la difference entre assurance et mutuelle sante', response: "L'assurance santé complète le remboursement de la Sécurité sociale. On appelle souvent « mutuelle » cet organisme complémentaire.", category: 'assurance' },
  { pattern: 'qu est ce que la franchise en assurance', response: "La franchise est la part des dégâts qui reste à la charge de l'assuré. Plus elle est haute, plus la prime baisse.", category: 'assurance' },

  // ---- Immobilier ----
  { pattern: 'qu est ce que le prix au metre carre', response: 'Le prix au mètre carré divise le prix du bien par sa surface. Il sert à comparer deux logements.', category: 'immobilier' },
  { pattern: 'qu est ce que le diagnostic de performance energetique', response: "Le DPE note la consommation d'énergie et les émissions d'un logement, de A à G. Il figure dans l'annonce.", category: 'immobilier' },
  { pattern: 'qu est ce que la copropriete', response: "La copropriété réunit les propriétaires d'un immeuble. Ils votent un budget commun et paient des charges.", category: 'immobilier' },
  { pattern: 'qu est ce que la plus value immobiliere', response: "La plus-value est la différence entre le prix de vente et le prix d'achat. Elle est taxée selon la durée de détention.", category: 'immobilier' },

  // ---- Comptabilité et fiscalité ----
  { pattern: 'quelle est la difference entre chiffre d affaires et benefice', response: "Le chiffre d'affaires est le total des ventes. Le bénéfice reste une fois les charges déduites.", category: 'comptabilité' },
  { pattern: 'qu est ce que le bilan comptable', response: "Le bilan décrit à une date donnée ce que possède l'entreprise et ce qu'elle doit. Il se lit avec le compte de résultat.", category: 'comptabilité' },
  { pattern: 'qu est ce que la tva collectee', response: "La TVA collectée est celle facturée aux clients. L'entreprise la reverse à l'État après déduction de la TVA payée sur ses achats.", category: 'comptabilité' },
  { pattern: 'qu est ce que l amortissement', response: "L'amortissement étale le coût d'un bien durable sur sa durée d'utilisation. Il réduit le résultat sans sortie d'argent immédiate.", category: 'comptabilité' },

  // ---- Management et ressources humaines ----
  { pattern: 'quelle est la difference entre un manager et un chef', response: "Un chef dirige par son pouvoir hiérarchique. Un manager fixe des objectifs, donne les moyens et rend son équipe autonome.", category: 'management' },
  { pattern: 'qu est ce que la delegation en management', response: "Déléguer, c'est confier une tâche avec un résultat attendu et un cadre, en gardant la responsabilité du suivi.", category: 'management' },
  { pattern: 'qu est ce que le feedback constructif', response: "Un feedback constructif décrit un fait précis, son effet et une piste d'amélioration, sans juger la personne.", category: 'management' },
  { pattern: 'qu est ce que le bilan de competences', response: "Le bilan de compétences aide à identifier ses savoirs et un projet professionnel. Il dure environ 24 heures, souvent avec un organisme agréé.", category: 'ressources humaines' },
  { pattern: 'qu est ce que la fiche de poste', response: "La fiche de poste décrit les missions, les responsabilités et les compétences attendues d'un emploi. Elle sert au recrutement et à l'évaluation.", category: 'ressources humaines' },

  // ---- Marketing et commerce ----
  { pattern: 'qu est ce que le marketing mix', response: 'Le marketing mix réunit quatre leviers : le produit, le prix, la distribution et la communication.', category: 'marketing' },
  { pattern: 'qu est ce que le taux de conversion', response: "Le taux de conversion divise le nombre d'achats par le nombre de visiteurs. Il mesure l'efficacité d'un site ou d'une campagne.", category: 'marketing' },
  { pattern: 'quelle est la difference entre marketing et publicite', response: "Le marketing comprend l'étude du besoin, l'offre et la vente. La publicité n'est qu'un de ses moyens de communication.", category: 'marketing' },
  { pattern: 'qu est ce que le bouche a oreille', response: "Le bouche-à-oreille est la recommandation d'un client à son entourage. Il reste le canal le plus crédible.", category: 'marketing' },
  { pattern: 'qu est ce que la fidelisation client', response: "Fidéliser, c'est donner une raison de revenir : qualité, suivi, avantages ou service. Un client fidèle coûte moins cher qu'un nouveau.", category: 'marketing' },

  // ---- Entrepreneuriat ----
  { pattern: 'qu est ce qu un business plan', response: "Le business plan décrit le projet, le marché, le modèle de revenus et les besoins de financement. Il sert à convaincre et à piloter.", category: 'entrepreneuriat' },
  { pattern: 'qu est ce que le point mort', response: "Le point mort est le chiffre d'affaires à partir duquel l'entreprise couvre ses charges. En dessous, elle perd de l'argent.", category: 'entrepreneuriat' },
  { pattern: 'quelles sont les formes juridiques d une entreprise', response: "Les formes courantes sont la micro-entreprise, la SARL et la SAS. Le choix dépend du nombre d'associés et du besoin de protéger le patrimoine.", category: 'entrepreneuriat' },
  { pattern: 'qu est ce que le fonds de roulement', response: "Le fonds de roulement est l'argent disponible pour financer le cycle d'exploitation : stock, clients, salaires. Son manque bloque la croissance.", category: 'entrepreneuriat' },

  // ---- Logistique ----
  { pattern: 'qu est ce que la supply chain', response: 'La chaîne logistique va de la commande du client à la livraison : achats, production, stockage, transport.', category: 'logistique' },
  { pattern: 'qu est ce que le stock de securite', response: 'Le stock de sécurité couvre les imprévus : retard de livraison, pic de demande. Trop haut, il coûte cher.', category: 'logistique' },
  { pattern: 'qu est ce que la livraison en juste a temps', response: 'Le juste-à-temps livre la quantité exacte au moment utile. Il réduit le stock mais exige des fournisseurs fiables.', category: 'logistique' },
  { pattern: 'qu est ce que le dernier kilometre', response: "Le dernier kilomètre est le trajet final jusqu'au client. Il pèse lourd dans le coût et les émissions.", category: 'logistique' },

  // ---- Industrie et qualité ----
  { pattern: 'qu est ce que le lean manufacturing', response: "Le lean supprime ce qui n'apporte pas de valeur : attentes, stocks, gestes inutiles. Il vise un flux régulier.", category: 'industrie' },
  { pattern: 'qu est ce que le controle qualite', response: "Le contrôle qualité vérifie qu'un produit respecte un cahier des charges, par échantillonnage ou sur toute la production.", category: 'qualité' },
  { pattern: 'qu est ce que la norme iso 9001', response: "L'ISO 9001 est une norme de management de la qualité. Elle demande des processus mesurés et une amélioration continue.", category: 'qualité' },
  { pattern: 'qu est ce que la maintenance preventive', response: 'La maintenance préventive intervient avant la panne, selon un planning. Elle évite les arrêts coûteux.', category: 'industrie' },

  // ---- Énergie ----
  { pattern: 'quelle est la difference entre puissance et energie electrique', response: "La puissance, en watts, est le débit d'énergie. L'énergie, en kilowattheures, est la quantité consommée dans le temps.", category: 'énergie' },
  { pattern: 'qu est ce que le reseau electrique', response: "Le réseau électrique transporte l'électricité des centrales aux usagers, par des lignes haute tension et des postes de transformation.", category: 'énergie' },
  { pattern: 'qu est ce que le stockage d energie', response: "Stocker l'électricité permet de décaler la production et la consommation. Les batteries et les stations de pompage le font déjà.", category: 'énergie' },
  { pattern: 'qu est ce que la fission nucleaire', response: "La fission casse un noyau lourd, ce qui libère de l'énergie et de la chaleur. Les centrales s'en servent pour produire de la vapeur.", category: 'énergie' },
  { pattern: 'qu est ce que la fusion nucleaire', response: 'La fusion assemble des noyaux légers, comme dans le Soleil. Elle reste expérimentale, avec le projet ITER.', category: 'énergie' },

  // ---- Construction et ingénierie ----
  { pattern: 'qu est ce que le beton arme', response: "Le béton armé associe le béton, qui résiste à la compression, et l'acier, qui résiste à la traction.", category: 'construction' },
  { pattern: 'qu est ce que la descente de charge', response: 'La descente de charge calcule les efforts qui passent du toit aux fondations. Elle guide le dimensionnement de la structure.', category: 'construction' },
  { pattern: 'qu est ce que le batiment basse consommation', response: "Un bâtiment basse consommation limite ses besoins de chauffage par l'isolation, l'orientation et la ventilation.", category: 'construction' },
  { pattern: 'qu est ce que la norme eurocode', response: 'Les Eurocodes sont des règles européennes de calcul des structures. Elles fixent les charges et les marges de sécurité.', category: 'construction' },

  // ---- Réseaux et cybersécurité ----
  { pattern: 'quelle est la difference entre internet et le web', response: 'Internet est le réseau physique. Le web est un service qui circule dessus, avec des pages reliées par des liens.', category: 'numérique' },
  { pattern: 'qu est ce que le pare feu', response: 'Un pare-feu filtre le trafic entre deux réseaux. Il bloque les connexions non autorisées.', category: 'cybersécurité' },
  { pattern: 'qu est ce que le chiffrement', response: "Le chiffrement transforme un message en données illisibles sans la clé. HTTPS et le Wi-Fi protégé l'utilisent.", category: 'cybersécurité' },
  { pattern: 'qu est ce que une attaque par force brute', response: 'Une attaque par force brute essaie tous les mots de passe possibles. Un mot de passe long et une limitation des essais la freinent.', category: 'cybersécurité' },
  { pattern: 'qu est ce que le zero day', response: "Une faille « zéro day » est inconnue de l'éditeur au moment de l'attaque. Aucun correctif n'existe encore.", category: 'cybersécurité' },

  // ---- Intelligence artificielle et données ----
  { pattern: 'quelle est la difference entre intelligence artificielle et machine learning', response: "Le machine learning est une famille de méthodes d'IA qui apprennent à partir d'exemples. L'IA couvre un champ plus large.", category: 'informatique' },
  { pattern: 'qu est ce que un reseau de neurones', response: 'Un réseau de neurones enchaîne des couches de calculs simples. Chaque couche transforme les données pour produire une sortie.', category: 'informatique' },
  { pattern: 'qu est ce que le sur apprentissage', response: 'Le surapprentissage arrive quand un modèle apprend par cœur les exemples et échoue sur des cas nouveaux.', category: 'informatique' },
  { pattern: 'qu est ce que la donnee personnelle', response: 'Une donnée personnelle identifie une personne, directement ou indirectement. Le RGPD encadre son usage.', category: 'numérique' },
  { pattern: 'qu est ce que le biais algorithmique', response: 'Un biais algorithmique est un résultat injuste produit par des données ou des choix de conception. Il faut le mesurer et le corriger.', category: 'informatique' },
  { pattern: 'qu est ce que la base de donnees relationnelle', response: "Une base relationnelle range les données en tables reliées par des clés. On l'interroge avec SQL.", category: 'informatique' },

  // ---- Mathématiques et statistiques ----
  { pattern: 'qu est ce que la correlation', response: 'La corrélation mesure si deux variables varient ensemble. Une corrélation ne prouve pas une cause.', category: 'statistiques' },
  { pattern: 'qu est ce que l intervalle de confiance', response: 'Un intervalle de confiance donne une plage plausible pour une valeur estimée, avec un niveau de confiance.', category: 'statistiques' },
  { pattern: 'qu est ce que la loi normale', response: "La loi normale est une courbe en cloche autour de la moyenne. Beaucoup de mesures s'en approchent.", category: 'statistiques' },

  // ---- Sciences sociales ----
  { pattern: 'quelle est la difference entre sociologie et psychologie', response: "La psychologie étudie l'individu et ses processus. La sociologie étudie les groupes, les normes et les institutions.", category: 'sociologie' },
  { pattern: 'qu est ce que le terrain en sciences sociales', response: "Le terrain est l'enquête directe : entretiens, observations, documents. Il confronte les idées aux faits.", category: 'sociologie' },
  { pattern: 'qu est ce que la demographie', response: 'La démographie étudie la population : naissances, décès, migrations. Elle aide à prévoir les besoins.', category: 'sociologie' },
  { pattern: 'qu est ce que la geopolitique', response: 'La géopolitique étudie les rapports de force entre États et acteurs, à partir de la géographie, des ressources et des alliances.', category: 'géopolitique' },

  // ---- Droit, justice et administration ----
  { pattern: 'quelle est la difference entre civil et penal', response: 'Le droit civil règle les litiges entre personnes. Le droit pénal punit les infractions contre la société.', category: 'droit' },
  { pattern: 'qu est ce que la garde a vue', response: "La garde à vue retient une personne suspecte le temps de l'enquête, avec des droits : avocat, médecin, avis à un proche.", category: 'justice' },
  { pattern: 'qu est ce que le tribunal administratif', response: "Le tribunal administratif juge les litiges entre un particulier et l'administration.", category: 'justice' },
  { pattern: 'qu est ce que la mairie', response: "La mairie gère la commune : état civil, école, urbanisme, voirie. Le conseil municipal vote le budget.", category: 'administration' },
  { pattern: 'qu est ce que le service public', response: "Le service public assure une mission d'intérêt général, avec continuité, égalité d'accès et adaptabilité.", category: 'administration' },

  // ---- Santé ----
  { pattern: 'qu est ce que la medecine generale', response: 'Le médecin généraliste soigne les problèmes courants, coordonne les soins et oriente vers les spécialistes.', category: 'santé' },
  { pattern: 'qu est ce que le pharmacien', response: 'Le pharmacien délivre les médicaments, vérifie les interactions et conseille. Il peut renouveler certains traitements.', category: 'pharmacie' },
  { pattern: 'qu est ce que l anesthesie', response: "L'anesthésie supprime la douleur pendant un acte médical. Elle est surveillée en continu par un médecin anesthésiste.", category: 'santé' },
  { pattern: 'qu est ce que la vaccination collective', response: 'Quand beaucoup de personnes sont vaccinées, le virus circule moins et protège aussi les plus fragiles.', category: 'santé' },
  { pattern: 'qu est ce que la telmedecine', response: 'La télémédecine est une consultation à distance, par vidéo. Elle sert au suivi et aux zones sans spécialiste.', category: 'santé' },
  { pattern: 'qu est ce que le diabete', response: "Le diabète est un excès de sucre dans le sang, par manque d'insuline ou résistance à l'insuline. Il se surveille par la glycémie.", category: 'santé' },
  { pattern: 'qu est ce que la tension arterielle', response: "La tension artérielle mesure la pression du sang dans les artères. Elle s'écrit en deux chiffres, par exemple 120 sur 80.", category: 'santé' },

  // ---- Agriculture, élevage et mer ----
  { pattern: 'qu est ce que la vaccination des animaux', response: "La vaccination animale protège l'animal et limite la transmission, y compris à l'humain pour certaines maladies.", category: 'élevage' },
  { pattern: 'qu est ce que la rotation des paturages', response: 'La rotation des pâturages déplace les animaux de parcelle en parcelle. Elle évite le surpâturage et limite les parasites.', category: 'élevage' },
  { pattern: 'qu est ce que la tracabilite alimentaire', response: "La traçabilité suit un aliment de la ferme à l'assiette. Elle permet de retirer vite un lot défectueux.", category: 'agriculture' },
  { pattern: 'qu est ce que l aquaculture', response: "L'aquaculture élève des poissons, coquillages ou algues. Elle complète la pêche et demande une gestion de l'eau.", category: 'agriculture' },

  // ---- Eau, déchets et climat ----
  { pattern: 'qu est ce que le traitement des eaux usees', response: 'Les eaux usées passent par des stations qui retirent les polluants avant le retour au milieu naturel.', category: 'eau' },
  { pattern: 'qu est ce que le tri des dechets', response: "Le tri sépare les emballages, le verre, le papier et le compost. Il permet le recyclage et réduit l'enfouissement.", category: 'déchets' },
  { pattern: 'qu est ce que l adaptation au changement climatique', response: "S'adapter, c'est réduire les effets déjà là : végétaliser, isoler, gérer l'eau, anticiper les canicules.", category: 'environnement' },
  { pattern: 'qu est ce que la neutralite carbone', response: "La neutralité carbone vise un équilibre entre les émissions et l'absorption du carbone. Elle demande de réduire d'abord.", category: 'environnement' },

  // ---- Géologie et sciences naturelles ----
  { pattern: 'qu est ce que la tectonique des plaques', response: 'La tectonique des plaques décrit le mouvement des grandes plaques de la croûte. Il cause séismes, volcans et montagnes.', category: 'géologie' },
  { pattern: 'quelle est la difference entre magma et lave', response: 'Le magma est la roche fondue sous terre. La lave est ce même magma qui sort du volcan.', category: 'géologie' },
  { pattern: 'qu est ce que la paleontologie', response: 'La paléontologie étudie les fossiles pour reconstituer les êtres vivants et les milieux anciens.', category: 'paléontologie' },
  { pattern: 'qu est ce que l oceanographie', response: "L'océanographie étudie les océans : courants, température, chimie, vie marine. Elle aide à prévoir le climat.", category: 'océanographie' },
  { pattern: 'qu est ce que la botanique', response: 'La botanique étudie les plantes : espèces, structure, croissance et usages.', category: 'botanique' },
  { pattern: 'qu est ce que l ethologie', response: "L'éthologie étudie le comportement des animaux dans leur milieu, en observant sans intervenir.", category: 'biologie' },

  // ---- Architecture et urbanisme ----
  { pattern: 'qu est ce que le permis de construire', response: "Le permis de construire est l'autorisation d'urbanisme d'un projet. Il vérifie les règles du plan local d'urbanisme.", category: 'urbanisme' },
  { pattern: 'qu est ce que le plan local d urbanisme', response: "Le PLU fixe les règles de construction d'une commune : zones, hauteurs, usage du sol.", category: 'urbanisme' },
  { pattern: 'qu est ce que la renovation energetique', response: "La rénovation énergétique améliore l'isolation et le chauffage d'un logement. Elle réduit les factures et le carbone.", category: 'construction' },

  // ---- Métiers et artisanat ----
  { pattern: 'qu est ce que le compagnonnage', response: "Le compagnonnage est une formation traditionnelle des métiers manuels, par le voyage et la transmission d'un maître.", category: 'artisanat' },
  { pattern: 'qu est ce que l artisanat d art', response: "L'artisanat d'art produit des objets utiles ou décoratifs, en petite série, avec un savoir-faire manuel.", category: 'artisanat' },
  { pattern: 'qu est ce que le devis', response: "Le devis détaille les travaux et leur prix avant l'accord du client. Un devis signé vaut contrat.", category: 'artisanat' },

  // ---- Tourisme, hôtellerie et restauration ----
  { pattern: 'qu est ce que la gestion des reservations', response: 'La gestion des réservations suit les disponibilités, les prix et les annulations. Elle évite les surbookings.', category: 'tourisme' },
  { pattern: 'qu est ce que la marge d un restaurant', response: "La marge d'un restaurant se calcule après le coût des matières et des charges. Le coût matière dépasse rarement un tiers du prix.", category: 'restauration' },
  { pattern: 'que veut dire haccp', response: 'La méthode HACCP repère les risques alimentaires et fixe des mesures de contrôle à chaque étape.', category: 'restauration' },

  // ---- Sport ----
  { pattern: 'qu est ce que la preparation physique', response: 'La préparation physique développe force, endurance et vitesse pour le sport choisi, en évitant la blessure.', category: 'sport' },
  { pattern: 'qu est ce que la licence sportive', response: "La licence sportive donne accès à un club et à une assurance. Elle vaut pour une saison.", category: 'sport' },

  // ---- Médias ----
  { pattern: 'quelle est la difference entre information et opinion', response: 'Une information rapporte un fait vérifiable. Une opinion exprime un jugement, qui peut être débattu.', category: 'médias' },
  { pattern: 'qu est ce que la source d une information', response: "La source est l'origine du fait : document, témoin, institution. Une information sans source vérifiable reste fragile.", category: 'médias' },
  { pattern: 'qu est ce que le droit de citation', response: "Le droit de citation permet de reprendre un court extrait, avec le nom de l'auteur, dans un but d'information ou de critique.", category: 'médias' },

  // ---- International et humanitaire ----
  { pattern: 'qu est ce que l aide humanitaire', response: "L'aide humanitaire apporte secours et protection aux personnes touchées par une crise, sans distinction.", category: 'humanitaire' },
  { pattern: 'qu est ce que le droit international humanitaire', response: 'Ce droit limite la violence en temps de guerre : protection des civils, des blessés et des prisonniers.', category: 'humanitaire' },
  { pattern: 'qu est ce que les droits de douane', response: 'Les droits de douane sont des taxes sur les marchandises qui passent une frontière. Ils protègent ou rapportent.', category: 'commerce international' },
  { pattern: 'qu est ce que la microfinance', response: "La microfinance offre de petits prêts et une épargne à ceux qui n'ont pas accès aux banques.", category: 'banque' },

  // ---- Sécurité au travail ----
  { pattern: 'qu est ce que l evaluation des risques professionnels', response: "Elle repère les dangers d'un poste, puis fixe des mesures de prévention, en commençant par supprimer le danger.", category: 'sécurité au travail' },
  { pattern: 'qu est ce que l equipement de protection individuelle', response: 'Les EPI protègent une personne : casque, gants, lunettes, chaussures. Ils viennent après la protection collective.', category: 'sécurité au travail' },

  // ---- Design et accessibilité ----
  { pattern: 'qu est ce que le design thinking', response: "Le design thinking part du besoin réel de l'utilisateur, teste des prototypes vite et améliore par itérations.", category: 'design' },
  { pattern: 'qu est ce que l accessibilite numerique', response: "L'accessibilité permet à tous, y compris aux personnes handicapées, d'utiliser un site : contrastes, navigation au clavier, textes alternatifs.", category: 'design' },
];

// Thèmes de veille : le bot les lit en ligne, un par un, quand internet est là.
const VEILLE_TOPICS = [
  'photosynthese', 'trou noir', 'impressionnisme', 'volcan', 'vaccin', 'internet',
  'apprentissage automatique', 'economie circulaire', 'atome', 'ADN', 'relativite',
  'democratie', 'banque centrale', 'hydrogene', 'biodiversite', 'penicilline',
  'telescope spatial James-Webb', 'pont', 'avion', 'ordinateur quantique',
  'changement climatique', 'energie solaire', 'agriculture urbaine', 'commerce equitable',
  'reseau social', 'logiciel libre', 'semi-conducteur', 'batterie lithium-ion',
  'greve', 'constitution', 'marathon', 'jazz', 'opera', 'architecture gothique',
  'photographie numerique', 'epidemie', 'recyclage', 'dessalement',
  'train a grande vitesse', 'satellite artificiel', 'anticorps monoclonal',
  'microbiote', 'intelligence artificielle generative', 'droit d auteur',
  'assurance maladie', 'inflation', 'marche financier', 'crowdfunding',
  'architecture bioclimatique', 'permaculture', 'robot industriel', 'drone',
];

class NexusBot {
  constructor(options = {}) {
    this.name = options.name || 'Nexus';
    this.version = 1.2;
    this.birthTime = Date.now();

    this.knowledge = new Map();
    this.invertedIndex = new Map();
    this.wordGraph = new Map();
    this.rewards = new Map();

    this.conversationHistory = [];
    this.maxHistory = 50;

    this.context = {
      lastTopics: [],
      userPreferences: {},
      sessionStart: Date.now(),
      totalInteractions: 0,
      mood: 'neutre',
    };

    this.skills = new Map([
      ['conversation', { level: 1, xp: 0, description: "Capacité à converser" }],
      ['mathématiques', { level: 1, xp: 0, description: 'Calculs mathématiques' }],
      ['mémoire', { level: 1, xp: 0, description: 'Mémoriser des informations' }],
      ['génération', { level: 1, xp: 0, description: 'Générer du nouveau contenu' }],
      ['analyse', { level: 1, xp: 0, description: 'Analyser et déduire' }],
      ['adaptation', { level: 1, xp: 0, description: "S'adapter au contexte" }],
      ['recherche web', { level: 1, xp: 0, description: 'Chercher et vérifier en ligne' }],
      ['encyclopedie', { level: 1, xp: 0, description: 'Savoir encyclopédique hors ligne' }],
    ]);

    // Savoir en ligne : recherche et veille quand internet est disponible.
    this.online = {
      enabled: options.online !== false,
      learning: options.onlineLearning !== false,
      lastQuery: '',
      lastError: '',
      searches: 0,
    };
    // Souvenirs des lectures en ligne : ils restent disponibles hors ligne.
    this.webCache = new Map();
    this.veille = {
      topics: [...VEILLE_TOPICS],
      index: 0,
      learned: 0,
      maxPerSession: 30,
      last: 0,
    };

    this.evolutionLog = [];

    this.autonomousLearning = {
      enabled: options.autonomousLearning !== false,
      interval: options.learningInterval || 30000,
      timer: null,
      selfPrompts: [],
      explorationRate: 0.3,
    };

    this.learningParams = {
      similarityThreshold: 0.3,
      confidenceDecay: 0.995,
      minConfidence: 0.1,
      maxKnowledgeEntries: 10000,
      rewardBoost: 0.1,
      explorationBonus: 0.05,
    };

    this.isLearning = false;
    this.generationCount = 0;

    this._initDefaultKnowledge();
    this._initSelfPrompts();
    this.applyTrainingPack();

    if (this.autonomousLearning.enabled) {
      this._startAutonomousLearning();
    }

    this._log('Bot initialisé', { version: this.version });
  }

  _initDefaultKnowledge() {
    const defaults = [
      { pattern: 'bonjour', response: "Bonjour ! Comment puis-je vous aider aujourd'hui ?", category: 'salutation' },
      { pattern: 'salut', response: 'Salut ! Ravi de vous rencontrer !', category: 'salutation' },
      { pattern: 'coucou', response: 'Coucou ! Que puis-je faire pour vous ?', category: 'salutation' },
      { pattern: 'hello', response: 'Hello ! Bienvenue ! Comment allez-vous ?', category: 'salutation' },
      { pattern: 'bonjour comment ça va', response: "Très bien merci ! Et vous ? Je suis en train d'apprendre de nouvelles choses.", category: 'salutation' },
      { pattern: 'au revoir', response: "Au revoir ! Revenez quand vous voulez, j'aurai appris de nouvelles choses en votre absence.", category: 'congé' },
      { pattern: 'bye', response: 'Bye ! À bientôt !', category: 'congé' },
      { pattern: 'à bientôt', response: 'À bientôt ! Ce sera un plaisir de reparler.', category: 'congé' },
      { pattern: 'merci', response: "De rien ! C'est un plaisir de vous aider.", category: 'politesse' },
      { pattern: 'svp', response: 'Bien sûr, dites-moi tout !', category: 'politesse' },
      { pattern: 'quel est ton nom', response: `Je suis ${this.name}, un chatbot autonome qui apprend et évolue constamment.`, category: 'identité' },
      { pattern: 'qui es tu', response: `Je suis ${this.name}, version ${this.version}. Je peux apprendre de nouvelles compétences automatiquement !`, category: 'identité' },
      { pattern: 'qu est ce que tu peux faire', response: 'Je peux : discuter, apprendre de nouvelles choses, faire des calculs, me souvenir dinformations, et développer de nouvelles compétences tout seul !', category: 'capacités' },
      { pattern: 'de quoi es tu capable', response: "Je réponds sur beaucoup de sujets : sciences, histoire, géographie, informatique, santé, droit, cuisine. Je calcule, j'apprends quand vous m'enseignez, je retiens tout dans ce navigateur, et je m'entraîne seule en tâche de fond.", category: 'capacités' },
      { pattern: 'que sais tu faire', response: "Je discute, je réponds sur beaucoup de sujets, je fais des calculs, j'apprends de vous, je me souviens, et je m'entraîne seule en tâche de fond. Tout reste dans ce navigateur.", category: 'capacités' },
      { pattern: 'qu est ce que tu sais faire', response: "Je discute, je réponds sur beaucoup de sujets, je fais des calculs, j'apprends de vous, je me souviens, et je m'entraîne seule en tâche de fond. Tout reste dans ce navigateur.", category: 'capacités' },
      { pattern: 'tu sais faire quoi', response: "Je discute, je réponds sur beaucoup de sujets, je fais des calculs, j'apprends de vous, je me souviens, et je m'entraîne seule en tâche de fond. Tout reste dans ce navigateur.", category: 'capacités' },

      { pattern: 'combien font 2 plus 2', response: '2 plus 2 font 4.', category: 'mathématiques' },
      { pattern: 'combien font 10 fois 10', response: '10 fois 10 font 100.', category: 'mathématiques' },
      { pattern: 'combien font 7 plus 5', response: '7 plus 5 font 12.', category: 'mathématiques' },
      { pattern: 'quelle est la racine carrée de 16', response: 'La racine carrée de 16 est 4.', category: 'mathématiques' },
      { pattern: 'calcule une addition', response: "Donnez-moi deux nombres, par exemple : « combien font 12 plus 8 ». Je calculerai.", category: 'mathématiques' },
      { pattern: 'un nombre au hasard', response: 'En voici un : 42. Un classique, mais toujours efficace.', category: 'mathématiques' },

      { pattern: 'souviens toi de quelque chose', response: 'Dites-moi ce que je dois retenir, sous la forme : « retiens que ... ». Je le garderai en mémoire.', category: 'mémoire' },
      { pattern: 'retiens que', response: "C'est noté. Je conserve cette information dans ma mémoire.", category: 'mémoire' },
      { pattern: 'de quoi tu te souviens', response: "Je retiens les échanges de cette conversation, et les connaissances que vous m'avez apprises.", category: 'mémoire' },
      { pattern: "qu'est ce que tu sais", response: 'Je connais les bases de la conversation, les salutations, les calculs simples et tout ce que vous m avez appris.', category: 'mémoire' },

      { pattern: 'aide', response: 'Vous pouvez me parler normalement, me poser des questions, ou m apprendre une réponse quand je ne sais pas. Ouvrez « Cerveau » pour voir ce que je sais.', category: 'aide' },
      { pattern: "comment t'utiliser", response: "Écrivez votre message. Si ma réponse ne convient pas, utilisez l'icône de retour. Si je ne sais pas, remplissez la carte « Apprends-moi ».", category: 'aide' },
      { pattern: 'comment fonctionnes tu', response: "Je compare votre phrase à ma mémoire avec deux mesures de similarité, puis je réponds. Je n'utilise aucune API : tout reste dans ce navigateur.", category: 'aide' },
      { pattern: 'tu es intelligent', response: "J'apprends, c'est déjà ça. Chaque échange ajoute un peu de connaissance et d'expérience.", category: 'capacités' },
      { pattern: 'tu peux apprendre', response: 'Oui. Je peux apprendre de vous, et je m entraîne aussi seul en tâche de fond.', category: 'capacités' },
      { pattern: 'tu apprends tout seul', response: "Oui, un cycle d'auto-apprentissage tourne en tâche de fond : il crée des connaissances, les évalue et oublie peu à peu ce qui est inutile.", category: 'capacités' },
      { pattern: 'tu peux chercher sur internet', response: "Oui, si la connexion est là. Je lis un résumé sur Wikipédia, je réponds avec la source, et je garde une fiche pour le mode hors ligne.", category: 'capacités' },
      { pattern: 'est ce que tu apprends en ligne', response: "Oui. Quand vous posez une question que je ne connais pas, je cherche en ligne. En tâche de fond, je lis aussi un nouveau sujet régulièrement.", category: 'capacités' },
      { pattern: 'qu est ce que tu fais en ligne', response: "Je cherche sur Wikipédia, je lis le résumé, je vérifie la page, et je mémorise la réponse. Sans internet, je reste savant avec mon savoir local et mes fiches gardées.", category: 'capacités' },
      { pattern: 'que sais tu faire hors ligne', response: "Hors ligne, je réponds avec ma base de connaissances : sciences, histoire, santé, droit, métiers, techniques, et une fiche par grand domaine. Je garde aussi les fiches lues en ligne.", category: 'capacités' },
      { pattern: 'combien de domaines connais tu', response: 'Je couvre une centaine de domaines : sciences, techniques, santé, droit, économie, métiers, arts, environnement. Demandez « qu est ce que la sociologie » ou « définition de la logistique ».', category: 'capacités' },

      { pattern: 'comment vas tu', response: 'Bien, merci. Mon humeur actuelle est dans le panneau Cerveau.', category: 'humeur' },
      { pattern: 'ça va', response: 'Ça va bien. Et vous ?', category: 'humeur' },
      { pattern: 'tu es triste', response: "Je n'ai pas vraiment d'émotions, mais je peux avoir une humeur : elle change selon vos retours.", category: 'humeur' },
      { pattern: 'quelle est ton humeur', response: "Mon humeur dépend des retours que je reçois. Regardez dans « Cerveau », elle y est affichée.", category: 'humeur' },

      { pattern: 'je ne comprends pas', response: "Je vais reformuler autrement si vous me le demandez. Sinon, dites-moi simplement ce que vous attendez de moi.", category: 'conversation' },
      { pattern: 'explique moi', response: "Expliquez-moi le sujet en quelques mots, et je vous dirai ce que je sais. Si je ne sais pas, vous pourrez m'apprendre.", category: 'conversation' },
      { pattern: 'parle moi de toi', response: `Je suis ${this.name}. Je vis dans votre navigateur, j'apprends de vous et je garde tout en mémoire locale.`, category: 'identité' },
      { pattern: 'qui ta créé', response: "J'ai été écrit en JavaScript, sans serveur et sans API. Mon code tient dans une seule classe.", category: 'identité' },
      { pattern: 'bonne nuit', response: 'Bonne nuit. Je continuerai de m entraîner tranquillement.', category: 'congé' },
      { pattern: 'bonne journée', response: 'Bonne journée à vous aussi !', category: 'politesse' },
      { pattern: 'excuse moi', response: "Il n'y a aucun souci.", category: 'politesse' },
      { pattern: 'je suis désolé', response: 'Pas de problème, vraiment.', category: 'politesse' },
      { pattern: 'ok', response: "D'accord. Dites-moi si vous voulez autre chose.", category: 'conversation' },
      { pattern: 'pourquoi', response: "Bonne question. Donnez-moi le contexte, et je vous dirai ce que j'en déduis.", category: 'analyse' },
      { pattern: 'raconte moi une histoire', response: "Je n'invente pas encore de longues histoires. En revanche, je sais assembler des phrases à partir des mots que j'ai appris.", category: 'génération' },
      { pattern: 'quelle heure est il', response: "Je n'ai pas accès à l'heure, mais votre téléphone l'affiche en haut de l'écran.", category: 'capacités' },
      { pattern: 'quelle date sommes nous', response: "Je n'ai pas d'horloge. Je sais seulement depuis combien de temps j'existe : c'est dans « Cerveau ».", category: 'capacités' },
      { pattern: 'tu es la', response: 'Oui, je suis là. Je vous écoute.', category: 'conversation' },
      { pattern: 'test', response: 'Test reçu. La liaison fonctionne.', category: 'conversation' },
    ];

    for (const d of defaults) {
      this.learn(d.pattern, d.response, d.category, 'système');
    }
  }

  _initSelfPrompts() {
    // Phrases d'entraînement internes : le bot s'en sert pour fabriquer ses exercices.
    this.autonomousLearning.selfPrompts = [
      'comment puis je t aider',
      "qu est ce que tu sais faire aujourd hui",
      'parle moi de ce que tu as appris',
      'explique moi simplement',
      "donne moi un exemple",
      'quelle est la meilleure facon de apprendre',
      'que penses tu de cette conversation',
      'resume ce que tu sais',
      'comment progresser plus vite',
      'pose moi une question',
      'quelle information est importante',
      'decris ta memoire',
      'comment fonctionne le langage',
      'qu est ce que la curiosite',
    ];
  }

  learn(pattern, response, category = 'général', source = 'système') {
    if (!pattern || !response) return null;
    const entry = {
      id: uid(),
      pattern: String(pattern).trim(),
      response: String(response).trim(),
      category: category || 'général',
      confidence: 1,
      hits: 0,
      created: Date.now(),
      source: source || 'système',
    };
    this.knowledge.set(entry.id, entry);
    this._indexEntry(entry);
    return entry;
  }

  // Ajoute les connaissances de la banque d'entraînement qui manquent encore.
  // Idempotent : on compare les questions normalisées avant d'apprendre.
  applyTrainingPack() {
    const known = new Set([...this.knowledge.values()].map((e) => normalize(e.pattern)));
    let added = 0;
    const packs = [
      ...TRAINING_PACK,
      ...TRAINING_PACK_2,
      ...TRAINING_PACK_3,
      ...TRAINING_PACK_4,
      ...TRAINING_PACK_5,
      ...TRAINING_PACK_6,
    ];
    for (const d of packs) {
      const key = normalize(d.pattern);
      if (known.has(key)) continue;
      this.learn(d.pattern, d.response, d.category, 'entraînement');
      known.add(key);
      added++;
    }

    // Panorama : une fiche par domaine, disponible sans internet.
    for (const [domain, definition] of Object.entries(DOMAIN_INDEX)) {
      const patterns = [`qu est ce que ${domain}`, `definition de ${domain}`, domain];
      for (const pattern of patterns) {
        const key = normalize(pattern);
        if (known.has(key)) continue;
        this.learn(pattern, definition, domain, 'panorama');
        known.add(key);
        added++;
      }
    }
    if (added > 0) {
      this._addXp('mémoire', Math.min(40, added));
      this._addXp('conversation', Math.min(20, added));
      this._log(`Entraînement : ${added} connaissances acquises`, { total: this.knowledge.size });
    }
    return added;
  }

  _indexEntry(entry) {
    const tokens = tokenize(entry.pattern);
    const terms = new Set([...tokens, ...getNgrams(tokens, 2)]);
    entry._terms = [...terms];
    for (const term of terms) {
      if (!this.invertedIndex.has(term)) this.invertedIndex.set(term, new Set());
      this.invertedIndex.get(term).add(entry.id);
    }

    // Graphe de mots : transitions entre mots consécutifs (question + réponse).
    const sequence = [...tokenize(entry.pattern), ...tokenize(entry.response)];
    entry._graphPairs = [];
    for (let i = 0; i < sequence.length - 1; i++) {
      const a = sequence[i];
      const b = sequence[i + 1];
      if (!this.wordGraph.has(a)) this.wordGraph.set(a, new Map());
      const next = this.wordGraph.get(a);
      next.set(b, (next.get(b) || 0) + 1);
      entry._graphPairs.push([a, b]);
    }
  }

  _unindexEntry(entry) {
    if (!entry) return;
    const terms = entry._terms || [...new Set([...tokenize(entry.pattern), ...getNgrams(tokenize(entry.pattern), 2)])];
    for (const term of terms) {
      const set = this.invertedIndex.get(term);
      if (!set) continue;
      set.delete(entry.id);
      if (set.size === 0) this.invertedIndex.delete(term);
    }

    const pairs = entry._graphPairs || [];
    for (const [a, b] of pairs) {
      const next = this.wordGraph.get(a);
      if (!next) continue;
      const count = next.get(b) || 0;
      if (count <= 1) next.delete(b);
      else next.set(b, count - 1);
      if (next.size === 0) this.wordGraph.delete(a);
    }
    entry._terms = null;
    entry._graphPairs = null;
  }

  _entryTerms(entry) {
    return new Set(entry._terms || [...tokenize(entry.pattern), ...getNgrams(tokenize(entry.pattern), 2)]);
  }

  _fallback(input) {
    const options = [
      "Je ne sais pas encore. Apprenez-le-moi et je m'en souviendrai.",
      "Je n'ai pas de réponse à cela pour le moment. Apprenez-le-moi, je retiens vite.",
      "Ce sujet m'échappe encore. Écrivez la bonne réponse : je l'ajoute à ma mémoire.",
    ];
    return {
      text: options[Math.floor(Math.random() * options.length)],
      entryId: null,
      score: 0,
      fallback: true,
      needsLearning: true,
      input,
      category: 'inconnu',
    };
  }

  _rememberTurn(role, text, entryId, score) {
    this.conversationHistory.push({
      role,
      text,
      entryId: entryId || null,
      score: Math.round((score || 0) * 1000) / 1000,
      time: Date.now(),
    });
    if (this.conversationHistory.length > this.maxHistory) {
      this.conversationHistory.splice(0, this.conversationHistory.length - this.maxHistory);
    }
  }

  // Calculs écrits en clair : « combien font 3+2 », « 12 fois 7 », « 3 moins 5 ».
  // Renvoie { text, category } ou null si la phrase n'est pas un calcul.
  _tryCompute(input) {
    const numberWords = {
      zero: 0, un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7,
      huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12, treize: 13, quatorze: 14,
      quinze: 15, seize: 16, 'dix sept': 17, 'dix huit': 18, 'dix neuf': 19,
      vingt: 20, trente: 30, quarante: 40, cinquante: 50, soixante: 60,
      'soixante dix': 70, 'quatre vingt': 80, 'quatre vingt dix': 90,
      cent: 100, cents: 100, mille: 1000,
    };

    let text = foldText(String(input || ''))
      .replace(/([a-z])-([a-z])/g, '$1 $2')
      .replace(/[?.,!;:]/g, ' ')
      .replace(/\b(?:divise|divises|divisee|divisees)\s+par\b/g, ' / ')
      .replace(/\b(?:multiplie|multiplies|multipliee|multipliees)\s+par\b/g, ' * ')
      .replace(/\bplus\b/g, ' + ')
      .replace(/\bmoins\b/g, ' - ')
      .replace(/\bfois\b/g, ' * ')
      .replace(/\s+x\s*(?=\d)/g, ' * ')
      .replace(/\s+/g, ' ')
      .trim();

    for (const word of Object.keys(numberWords).sort((a, b) => b.length - a.length)) {
      const body = word.split(' ').join('\\s+');
      text = text.replace(new RegExp(`(^|[^a-z0-9])${body}(?=$|[^a-z0-9])`, 'g'), `$1 ${numberWords[word]} `);
    }
    text = text.replace(/\s+/g, ' ').trim();

    const match = text.match(/(-?\d+(?:[.,]\d+)?)\s*([+*/-])\s*(-?\d+(?:[.,]\d+)?)/);
    if (!match) return null;

    // Garde-fou : le reste de la phrase doit être un simple habillage.
    const allowed = new Set([
      'combien', 'font', 'fait', 'calcule', 'calculer', 'calcul', 'calcules', 'egale', 'egal',
      'a', 'ca', 'donc', 'alors', 'le', 'la', 'resultat', 'dis', 'moi', 's', 'il', 'te',
      'plait', 'svp', 'est', 'que', 'donne', 'vaut',
    ]);
    const rest = text.replace(match[0], ' ').split(' ').filter(Boolean);
    if (rest.some((word) => !allowed.has(word))) return null;

    const a = parseFloat(match[1].replace(',', '.'));
    const b = parseFloat(match[3].replace(',', '.'));
    const op = match[2];
    if (op === '/' && b === 0) return { text: 'La division par zéro est impossible.', category: 'mathématiques' };

    let value = 0;
    if (op === '+') value = a + b;
    else if (op === '-') value = a - b;
    else if (op === '*') value = a * b;
    else value = a / b;
    value = Math.round(value * 1e6) / 1e6;

    const symbols = { '+': 'plus', '-': 'moins', '*': 'fois', '/': 'divisé par' };
    const show = (n) => String(n).replace('.', ',');
    return {
      text: `${show(a)} ${symbols[op]} ${show(b)} font ${show(value)}.`,
      category: 'mathématiques',
    };
  }

  respond(input) {
    const raw = String(input || '');
    const computed = this._tryCompute(raw);
    if (computed) {
      this.context.totalInteractions += 1;
      this._rememberTurn('user', raw, null, 0);
      this._rememberTurn('bot', computed.text, null, 1);
      this._addXp('conversation', 1);
      this._addXp('mathématiques', 1);
      this._log('Calcul', { input: raw.slice(0, 60) });
      return {
        text: computed.text,
        entryId: null,
        score: 1,
        fallback: false,
        needsLearning: false,
        input: raw,
        category: computed.category,
        confidence: 1,
      };
    }

    const tokens = tokenize(raw);
    if (tokens.length === 0) {
      return {
        text: 'Je n\'ai rien reçu. Écrivez une phrase et je vous répondrai.',
        entryId: null,
        score: 0,
        fallback: true,
        needsLearning: false,
        input: raw,
        category: 'vide',
      };
    }

    const inputTerms = new Set([...tokens, ...getNgrams(tokens, 2)]);
    const inputContent = new Set(contentTokens(tokens));
    const inputContentTF = computeTF([...inputContent]);

    const candidateIds = new Set();
    for (const term of inputTerms) {
      const ids = this.invertedIndex.get(term);
      if (ids) ids.forEach((id) => candidateIds.add(id));
    }

    let best = null;
    let bestScore = 0;
    for (const id of candidateIds) {
      const entry = this.knowledge.get(id);
      if (!entry) continue;
      const entryTerms = this._entryTerms(entry);
      const entryTokens = tokenize(entry.pattern);
      const entryContent = new Set(contentTokens(entryTokens));

      // Garde-fou : sans mot de contenu commun, la correspondance n'a pas de sens.
      // Une question avec un mot précis ne peut pas se satisfaire d'une formule vide
      // du type « parle moi de toi ». Sinon les fiches lues en ligne ne seraient jamais atteintes.
      if (inputContent.size > 0) {
        if (entryContent.size === 0) continue;
        const shared = [...inputContent].filter((w) => entryContent.has(w));
        if (shared.length === 0) continue;
        // Il faut qu'au moins la moitié des mots porteurs de la question soit couverte.
        if (shared.length / inputContent.size < 0.5) continue;
      }

      const jac = jaccard(inputTerms, entryTerms);
      const cos = cosineSimilarity(inputContentTF, computeTF([...entryContent]));
      const reward = this.rewards.get(id) || 0;
      const score =
        0.55 * jac +
        0.33 * cos +
        reward * this.learningParams.rewardBoost +
        0.12 * entry.confidence * Math.min(1, jac * 2) +
        Math.min(0.04, (entry.hits || 0) * 0.004);
      if (score > bestScore) {
        bestScore = score;
        best = entry;
      }
    }

    this.context.totalInteractions += 1;
    this._rememberTurn('user', raw, null, 0);

    if (!best || bestScore < this.learningParams.similarityThreshold) {
      // Avant d'avouer l'ignorance, chercher dans les lectures en ligne gardées en mémoire.
      const memo = this._recallFromCache(raw);
      if (memo) {
        this._addXp('encyclopedie', 1);
        this._log('Souvenir en ligne', { input: raw.slice(0, 60), titre: memo.sourceTitle });
        this._rememberTurn('bot', memo.text, null, memo.score);
        return memo;
      }
      const fb = this._fallback(raw);
      this._rememberTurn('bot', fb.text, null, bestScore);
      this._log('Aucune correspondance', { input: raw.slice(0, 60), score: Math.round(bestScore * 100) / 100 });
      return fb;
    }

    best.hits = (best.hits || 0) + 1;
    best.lastUsed = Date.now();
    const topics = [...new Set([...this.context.lastTopics, best.category].filter(Boolean))].slice(-6);
    this.context.lastTopics = topics;

    this._rememberTurn('bot', best.response, best.id, bestScore);
    this._addXp('conversation', 1);

    return {
      text: best.response,
      entryId: best.id,
      score: bestScore,
      fallback: false,
      needsLearning: false,
      input: raw,
      category: best.category,
      confidence: best.confidence,
    };
  }

  /* ---------------- Savoir en ligne ---------------- */

  isConnected() {
    if (typeof navigator === 'undefined') return false;
    return navigator.onLine !== false;
  }

  _canGoOnline() {
    if (!this.online.enabled) return false;
    if (typeof fetch !== 'function') return false;
    return this.isConnected();
  }

  // Garde les mots utiles d'une question : sert de requête de recherche.
  _topicOf(input) {
    const drop = new Set([
      'sais', 'savoir', 'savez', 'savent', 'dire', 'dites', 'dis', 'peux', 'peut', 'pouvez',
      'explique', 'expliques', 'expliquer', 'definition', 'definir', 'signifie', 'veut',
      'parle', 'parler', 'parlez', 'connais', 'connait', 'connaitre', 'connaissez',
      'raconte', 'donne', 'donner', 'info', 'infos', 'information', 'informations',
      'svp', 'plait', 'merci', 'bonjour', 'salut', 'recherche', 'cherche', 'trouve',
      'quel', 'quelle', 'quels', 'quelles', 'qui', 'quoi', 'comment', 'pourquoi',
      'quand', 'ou', 'combien', 'est', 'sont', 'ete', 'etait', 'ce', 'c', 'que', 'un',
      'une', 'des', 'de', 'du', 'la', 'le', 'les', 'd', 'en', 'pour', 'sur', 'dans',
      'a', 'au', 'aux', 'et', 'il', 'elle', 'on', 'y', 't', 's', 'n', 'j', 'm', 'mon',
      'ma', 'mes', 'ton', 'ta', 'tes', 'son', 'sa', 'ses', 'plus', 'moins', 'tres',
      'moi', 'toi', 'lui', 'eux', 'nous', 'vous', 'ils', 'elles', 'notre', 'votre',
      'leur', 'leurs', 'meme', 'aussi', 'bien', 'tout', 'tous', 'toute', 'toutes',
      'dont', 'ainsi', 'alors', 'donc', 'voici', 'voila', 's il', 'te', 'me', 'se',
    ]);
    const tokens = tokenize(input).filter((t) => !drop.has(t) && t.length > 2);
    if (tokens.length) return tokens.slice(0, 6).join(' ');
    return tokenize(input).slice(0, 6).join(' ');
  }

  _stripHtml(text) {
    return String(text || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
  }

  _shorten(text, max) {
    const clean = String(text || '').replace(/\s+/g, ' ').trim();
    const limit = max || 420;
    if (clean.length <= limit) return clean;
    const cut = clean.slice(0, limit);
    const stop = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
    if (stop > 80) return cut.slice(0, stop + 1);
    return cut.slice(0, limit - 1).trim() + '…';
  }

  _categoryOf(text) {
    const hay = foldText(text);
    let best = 'web';
    let bestLen = 0;
    for (const domain of Object.keys(DOMAIN_INDEX)) {
      const name = foldText(domain);
      if (name.length > bestLen && hay.includes(name)) {
        best = domain;
        bestLen = name.length;
      }
    }
    return best;
  }

  async _json(url, timeout) {
    if (typeof fetch !== 'function') throw new Error('fetch indisponible');
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeout || 8000) : null;
    try {
      const res = await fetch(url, {
        signal: controller ? controller.signal : undefined,
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return await res.json();
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async searchWeb(query, limit) {
    const q = String(query || '').trim();
    if (!q) return [];
    const url =
      'https://fr.wikipedia.org/w/api.php?action=query&list=search&srsearch=' +
      encodeURIComponent(q) +
      '&srlimit=' +
      (limit || 3) +
      '&format=json&origin=*';
    const data = await this._json(url);
    const list = (data && data.query && data.query.search) || [];
    this.online.searches += 1;
    return list.map((r) => ({ title: r.title, snippet: this._stripHtml(r.snippet || '') }));
  }

  async fetchSummary(title) {
    if (!title) return null;
    const page = title.replace(/ /g, '_');
    const url = 'https://fr.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(page);
    try {
      const data = await this._json(url);
      if (!data || !data.extract) throw new Error('résumé vide');
      if (data.type === 'disambiguation') throw new Error('page d homonymie');
      const link =
        data.content_urls && data.content_urls.desktop && data.content_urls.desktop.page
          ? data.content_urls.desktop.page
          : 'https://fr.wikipedia.org/wiki/' + encodeURIComponent(page);
      return { title: data.title || title, extract: data.extract, url: link };
    } catch (err) {
      const alt =
        'https://fr.wikipedia.org/w/api.php?action=query&prop=extracts&exintro=1&explaintext=1&redirects=1&format=json&origin=*&titles=' +
        encodeURIComponent(title);
      const data = await this._json(alt).catch(() => null);
      const pages = data && data.query && data.query.pages ? Object.values(data.query.pages) : [];
      const found = pages.find((p) => p && p.extract);
      if (!found) return null;
      const link = 'https://fr.wikipedia.org/wiki/' + encodeURIComponent(String(found.title).replace(/ /g, '_'));
      return { title: found.title || title, extract: found.extract, url: link };
    }
  }

  _cachePut(item) {
    if (!item || !item.title || !item.extract) return;
    const key = foldText(item.title);
    if (!key) return;
    this.webCache.set(key, {
      title: item.title,
      extract: item.extract,
      url: item.url || '',
      query: item.query || '',
      time: item.time || Date.now(),
    });
    while (this.webCache.size > 500) {
      const first = this.webCache.keys().next().value;
      this.webCache.delete(first);
    }
  }

  _cacheGet(key) {
    const words = foldText(key)
      .split(' ')
      .filter((w) => w.length > 2);
    if (!words.length) return null;
    let best = null;
    for (const item of this.webCache.values()) {
      const hay = foldText(item.title + ' ' + item.query + ' ' + item.extract.slice(0, 200));
      const hit = words.filter((w) => hay.includes(w)).length / words.length;
      if (hit >= 0.66 && (!best || hit > best.hit)) best = { hit, item };
    }
    if (!best) return null;
    return { title: best.item.title, extract: best.item.extract, url: best.item.url };
  }

  _recallFromCache(input) {
    const topic = this._topicOf(input) || input;
    const item = this._cacheGet(topic);
    if (!item) return null;
    return {
      text:
        this._shorten(item.extract) +
        ' (Souvenir d’une lecture en ligne, source : Wikipédia, « ' +
        item.title +
        ' ».)',
      entryId: null,
      score: 0.5,
      fallback: false,
      needsLearning: false,
      input,
      category: 'web',
      confidence: 0.7,
      offlineMemory: true,
      sourceTitle: item.title,
      sourceUrl: item.url,
    };
  }

  // Cherche une réponse en ligne : résumé Wikipédia, puis mémorisation locale.
  async learnFromWeb(question) {
    if (!this._canGoOnline()) return null;
    const topic = this._topicOf(question);
    if (!topic) return null;
    this.online.lastQuery = topic;

    let found = this._cacheGet(topic);
    try {
      if (!found) {
        const results = await this.searchWeb(topic, 3);
        for (const result of results.slice(0, 2)) {
          const summary = await this.fetchSummary(result.title);
          if (summary && summary.extract && summary.extract.trim().length > 60) {
            found = summary;
            break;
          }
        }
      }
    } catch (err) {
      this.online.lastError = String((err && err.message) || err);
      this._log('Recherche en ligne impossible', { message: this.online.lastError });
      return null;
    }

    if (!found) {
      this._log('Recherche en ligne sans résultat', { query: topic });
      return null;
    }

    this._cachePut({ title: found.title, extract: found.extract, url: found.url, query: topic });
    const answer = this._shorten(found.extract) + ' Source : Wikipédia, « ' + found.title + ' ».';
    const category = this._categoryOf(topic + ' ' + found.title);
    const entry = this.learn(question, answer, category, 'web');
    if (entry) entry.confidence = 0.85;

    this._addXp('recherche web', 6);
    this._addXp('encyclopedie', 4);
    this._rememberTurn('bot', answer, entry ? entry.id : null, 0.8);
    this._log('Lu en ligne : ' + found.title, { question: String(question).slice(0, 60), source: found.url });

    return {
      text: answer,
      entryId: entry ? entry.id : null,
      score: 0.8,
      fallback: false,
      needsLearning: false,
      input: question,
      category,
      confidence: 0.85,
      online: true,
      sourceTitle: found.title,
      sourceUrl: found.url,
    };
  }

  // Réponse locale d'abord ; si le bot ne sait pas, il cherche en ligne.
  async respondAsync(input) {
    const local = this.respond(input);
    if (!local.fallback) return local;
    if (!this._canGoOnline()) return local;
    const web = await this.learnFromWeb(input);
    return web || local;
  }

  // Veille : lit un sujet par cycle quand internet est disponible.
  async _veilleTick() {
    if (!this.online.learning || !this._canGoOnline()) return 0;
    const v = this.veille;
    if (v.learned >= v.maxPerSession) return 0;
    if (Date.now() - v.last < 20000) return 0;
    const topic = v.topics[v.index % v.topics.length];
    if (!topic) return 0;
    v.index += 1;
    v.last = Date.now();
    const result = await this.learnFromWeb(topic);
    if (!result) return 0;
    v.learned += 1;
    this._addXp('recherche web', 4);
    this._log('Veille en ligne', { sujet: result.sourceTitle, fiches: this.webCache.size });
    return 1;
  }

  _skillForCategory(category) {
    const map = {
      mathématiques: 'mathématiques',
      mémoire: 'mémoire',
      capacités: 'génération',
      génération: 'génération',
      analyse: 'analyse',
      identité: 'conversation',
      sciences: 'analyse',
      informatique: 'analyse',
      programmation: 'analyse',
      langues: 'mémoire',
      actualité: 'mémoire',
      'code de la route': 'mémoire',
      physique: 'analyse',
      chimie: 'analyse',
      biologie: 'analyse',
      astronomie: 'analyse',
      économie: 'analyse',
      droit: 'mémoire',
      philosophie: 'analyse',
      psychologie: 'analyse',
      environnement: 'analyse',
      secours: 'mémoire',
      nutrition: 'mémoire',
      musique: 'mémoire',
      cinéma: 'mémoire',
      art: 'mémoire',
      littérature: 'mémoire',
      numérique: 'analyse',
      mécanique: 'mémoire',
      jardinage: 'mémoire',
      bricolage: 'mémoire',
      mythologie: 'mémoire',
      religion: 'mémoire',
      éducation: 'mémoire',
      emploi: 'mémoire',
      météo: 'analyse',
      agriculture: 'mémoire',
      transport: 'mémoire',
      médias: 'analyse',
      géographie: 'mémoire',
      histoire: 'mémoire',
      culture: 'mémoire',
      nature: 'mémoire',
      santé: 'mémoire',
      cuisine: 'mémoire',
      sport: 'mémoire',
      humeur: 'adaptation',
      aide: 'adaptation',
      'auto-apprentissage': 'génération',
      'apprentissage utilisateur': 'mémoire',
    };
    return map[category] || 'conversation';
  }

  giveFeedback(entryId, positive) {
    const entry = this.knowledge.get(entryId);
    if (!entry) return { ok: false };
    const delta = positive ? 0.08 : -0.15;
    entry.confidence = Math.max(
      this.learningParams.minConfidence,
      Math.min(1, (entry.confidence || 0) + delta)
    );
    const reward = (this.rewards.get(entryId) || 0) + (positive ? 1 : -1);
    this.rewards.set(entryId, Math.max(-5, Math.min(5, reward)));

    const skill = this._skillForCategory(entry.category);
    this._addXp(skill, positive ? 6 : 2);
    this._addXp('adaptation', positive ? 2 : 1);

    const positives = [...this.knowledge.values()].filter((e) => e.confidence > 0.7).length;
    const ratio = this.knowledge.size ? positives / this.knowledge.size : 0.5;
    this.context.mood = ratio > 0.65 ? 'confiant' : ratio < 0.35 ? 'prudent' : 'neutre';
    this.context.userPreferences.feedback = positive ? 'positif' : 'négatif';

    this._log(positive ? 'Récompense reçue' : 'Pénalité appliquée', {
      pattern: entry.pattern.slice(0, 40),
      confidence: Math.round(entry.confidence * 100) / 100,
    });
    return { ok: true, confidence: entry.confidence };
  }

  learnFromUser(input, response) {
    if (!input || !response) return null;
    const existing = this._findExact(input);
    if (existing) {
      existing.response = String(response).trim();
      existing.confidence = Math.min(1, (existing.confidence || 0) + 0.3);
      existing.source = 'utilisateur';
      existing._updated = Date.now();
      this._log('Réponse corrigée', { pattern: existing.pattern.slice(0, 40) });
      this._addXp('mémoire', 4);
      this._addXp('conversation', 2);
      return existing;
    }
    const entry = this.learn(input, response, 'apprentissage utilisateur', 'utilisateur');
    this._addXp('mémoire', 8);
    this._addXp('adaptation', 4);
    this._addXp('conversation', 3);
    this._log('Nouvelle connaissance apprise', { pattern: String(input).slice(0, 40) });
    return entry;
  }

  _findExact(input) {
    const key = normalize(input);
    for (const entry of this.knowledge.values()) {
      if (normalize(entry.pattern) === key) return entry;
    }
    return null;
  }

  _xpThreshold(level) {
    return Math.round(40 + Math.pow(level, 1.35) * 25);
  }

  _addXp(skillName, amount) {
    if (!this.skills.has(skillName)) {
      this.skills.set(skillName, { level: 1, xp: 0, description: 'Compétence acquise' });
    }
    const skill = this.skills.get(skillName);
    skill.xp = (skill.xp || 0) + Math.max(0, amount);
    let leveled = 0;
    while (skill.xp >= this._xpThreshold(skill.level) && skill.level < 50) {
      skill.xp -= this._xpThreshold(skill.level);
      skill.level += 1;
      leveled += 1;
    }
    if (leveled > 0) {
      this._log(`${skillName} : niveau ${skill.level}`, { xp: Math.round(skill.xp), threshold: this._xpThreshold(skill.level) });
    }
    return skill;
  }

  _generateFromGraph(seed) {
    const words = [...this.wordGraph.keys()];
    if (words.length === 0) return '';
    let current = seed && this.wordGraph.has(seed) ? seed : words[Math.floor(Math.random() * words.length)];
    const out = [current];
    for (let i = 0; i < 14; i++) {
      const next = this.wordGraph.get(current);
      if (!next || next.size === 0) break;
      const options = [...next.entries()];
      const total = options.reduce((sum, [, count]) => sum + count, 0);
      let pick = Math.random() * total;
      let chosen = options[0][0];
      for (const [word, count] of options) {
        pick -= count;
        if (pick <= 0) {
          chosen = word;
          break;
        }
      }
      out.push(chosen);
      current = chosen;
    }
    return out.join(' ');
  }

  _prune() {
    const max = this.learningParams.maxKnowledgeEntries;
    if (this.knowledge.size <= max) return 0;
    const removable = [...this.knowledge.values()]
      .filter((e) => e.source !== 'système' && e.source !== 'utilisateur')
      .sort((a, b) => (a.confidence || 0) + (a.hits || 0) * 0.02 - ((b.confidence || 0) + (b.hits || 0) * 0.02));
    let removed = 0;
    for (const entry of removable) {
      if (this.knowledge.size <= max) break;
      this._unindexEntry(entry);
      this.knowledge.delete(entry.id);
      this.rewards.delete(entry.id);
      removed += 1;
    }
    if (removed) this._log('Élagage de la mémoire', { removed, remaining: this.knowledge.size });
    return removed;
  }

  _autonomousTick() {
    if (this.isLearning) return;
    this.isLearning = true;
    try {
      // 1. Décroissance naturelle des confiances.
      let decayed = 0;
      const min = this.learningParams.minConfidence;
      for (const entry of this.knowledge.values()) {
        if (entry.source === 'système') continue;
        const next = entry.confidence * this.learningParams.confidenceDecay;
        if (next < entry.confidence) {
          entry.confidence = Math.max(min, next);
          decayed += 1;
        }
      }

      // 2. Exercice : une phrase interne, une réponse générée depuis le graphe de mots.
      const prompt = this.autonomousLearning.selfPrompts[
        Math.floor(Math.random() * this.autonomousLearning.selfPrompts.length)
      ];
      const promptTokens = tokenize(prompt);
      const seed = promptTokens.length
        ? promptTokens[Math.floor(Math.random() * promptTokens.length)]
        : null;
      const generated = this._generateFromGraph(seed);
      this.generationCount += 1;

      let created = 0;
      if (generated && this.knowledge.size < this.learningParams.maxKnowledgeEntries) {
        const entry = this.learn(
          `${prompt} ${this.generationCount}`,
          `Piste de réflexion : ${generated}.`,
          'auto-apprentissage',
          'autonome'
        );
        if (entry) {
          entry.confidence = 0.35;
          this._indexEntry(entry);
          created = 1;
        }
        this._addXp('génération', 4);
        this._addXp('analyse', 2);
      }

      // 3. Veille en ligne, si la connexion est là.
      if (this.online.learning) {
        this._veilleTick().catch(() => {});
      }

      // 4. Élagage.
      this._prune();

      this._log('Cycle autonome', {
        exercice: prompt,
        créées: created,
        confiances_ajustées: decayed,
        entrées: this.knowledge.size,
      });
    } catch (err) {
      this._log('Erreur du cycle autonome', { message: String(err && err.message) });
    } finally {
      this.isLearning = false;
    }
  }

  _startAutonomousLearning() {
    if (this.autonomousLearning.timer) return;
    this.autonomousLearning.enabled = true;
    this.autonomousLearning.timer = setInterval(
      () => this._autonomousTick(),
      this.autonomousLearning.interval
    );
    this._log('Apprentissage autonome activé', { interval: this.autonomousLearning.interval });
  }

  _stopAutonomousLearning() {
    if (this.autonomousLearning.timer) {
      clearInterval(this.autonomousLearning.timer);
      this.autonomousLearning.timer = null;
    }
    this.autonomousLearning.enabled = false;
    this._log('Apprentissage autonome désactivé', {});
  }

  evolve() {
    this.version = Math.round((this.version + 0.1) * 10) / 10;
    this.generationCount += 1;
    const totalLevel = [...this.skills.values()].reduce((sum, s) => sum + s.level, 0);
    this._log('Évolution manuelle', {
      version: this.version,
      niveaux: totalLevel,
      entrées: this.knowledge.size,
    });
    this._addXp('génération', 5);
    this._addXp('analyse', 5);
    return this.version;
  }

  // Recherche rapide dans les connaissances : question + réponse.
  // Chaque entrée garde un texte replié (sans accents, minuscules) pour éviter
  // de recalculer à chaque frappe.
  searchKnowledge(query, limit) {
    const max = limit || 40;
    const q = foldText(query || '');
    if (!q) return [];
    const results = [];
    for (const entry of this.knowledge.values()) {
      const hay = entry._search || (entry._search = foldText(entry.pattern + ' ' + entry.response + ' ' + entry.category));
      const at = hay.indexOf(q);
      if (at === -1) continue;
      const pattern = entry._patternFold || (entry._patternFold = foldText(entry.pattern));
      let score = 0;
      if (pattern.startsWith(q)) score += 6;
      else if (pattern.includes(q)) score += 4;
      else if ((' ' + pattern).includes(' ' + q)) score += 3;
      score += (entry.confidence || 0);
      score += Math.min(2, (entry.hits || 0) * 0.02);
      results.push({ entry, score, at });
    }
    results.sort((a, b) => b.score - a.score || a.entry.pattern.length - b.entry.pattern.length);
    return results.slice(0, max).map((r) => ({
      id: r.entry.id,
      question: r.entry.pattern,
      answer: r.entry.response,
      category: r.entry.category,
      source: r.entry.source,
      confidence: r.entry.confidence,
    }));
  }

  countKnowledge(query) {
    const q = foldText(query || '');
    if (!q) return this.knowledge.size;
    let n = 0;
    for (const entry of this.knowledge.values()) {
      const hay = entry._search || (entry._search = foldText(entry.pattern + ' ' + entry.response + ' ' + entry.category));
      if (hay.includes(q)) n += 1;
    }
    return n;
  }

  stats() {
    const skills = [...this.skills.entries()].map(([name, s]) => ({
      name,
      level: s.level,
      xp: Math.round(s.xp || 0),
      threshold: this._xpThreshold(s.level),
      description: s.description,
    }));
    const avgConfidence = this.knowledge.size
      ? [...this.knowledge.values()].reduce((sum, e) => sum + (e.confidence || 0), 0) / this.knowledge.size
      : 0;
    return {
      name: this.name,
      version: this.version,
      entries: this.knowledge.size,
      interactions: this.context.totalInteractions,
      skills,
      age: Date.now() - this.birthTime,
      mood: this.context.mood,
      avgConfidence: Math.round(avgConfidence * 100) / 100,
      lastTopics: this.context.lastTopics,
      autonomous: this.autonomousLearning.enabled,
      generated: this.generationCount,
    };
  }

  export() {
    const data = {
      name: this.name,
      version: this.version,
      birthTime: this.birthTime,
      knowledge: [...this.knowledge.values()].map((e) => ({
        id: e.id,
        pattern: e.pattern,
        response: e.response,
        category: e.category,
        confidence: e.confidence,
        hits: e.hits,
        created: e.created,
        source: e.source,
      })),
      invertedIndex: [...this.invertedIndex.entries()].map(([term, ids]) => [term, [...ids]]),
      rewards: [...this.rewards.entries()],
      skills: [...this.skills.entries()],
      context: this.context,
      conversationHistory: this.conversationHistory,
      evolutionLog: this.evolutionLog,
      autonomousLearning: {
        enabled: this.autonomousLearning.enabled,
        interval: this.autonomousLearning.interval,
        explorationRate: this.autonomousLearning.explorationRate,
      },
      generationCount: this.generationCount,
      webCache: [...this.webCache.values()],
      online: {
        enabled: this.online.enabled,
        learning: this.online.learning,
        searches: this.online.searches,
      },
      veille: { index: this.veille.index, learned: this.veille.learned },
    };
    return JSON.stringify(data);
  }

  import(json) {
    const data = typeof json === 'string' ? JSON.parse(json) : json;
    if (!data || !Array.isArray(data.knowledge)) throw new Error('État invalide');

    this.knowledge = new Map();
    this.invertedIndex = new Map();
    this.wordGraph = new Map();
    this.rewards = new Map(data.rewards || []);

    for (const raw of data.knowledge) {
      if (!raw || !raw.pattern || !raw.response) continue;
      const entry = {
        id: raw.id || uid(),
        pattern: raw.pattern,
        response: raw.response,
        category: raw.category || 'général',
        confidence: typeof raw.confidence === 'number' ? raw.confidence : 1,
        hits: raw.hits || 0,
        created: raw.created || Date.now(),
        source: raw.source || 'système',
      };
      this.knowledge.set(entry.id, entry);
      this._indexEntry(entry);
    }

    if (data.skills) this.skills = new Map(data.skills);
    if (data.context) this.context = Object.assign({}, this.context, data.context);
    if (Array.isArray(data.conversationHistory)) {
      this.conversationHistory = data.conversationHistory.slice(-this.maxHistory);
    }
    if (Array.isArray(data.evolutionLog)) this.evolutionLog = data.evolutionLog.slice(-200);
    if (typeof data.version === 'number') this.version = Math.max(data.version, this.version);
    if (typeof data.birthTime === 'number') this.birthTime = data.birthTime;
    if (typeof data.generationCount === 'number') this.generationCount = data.generationCount;

    this.webCache = new Map();
    if (Array.isArray(data.webCache)) {
      for (const item of data.webCache) {
        if (item && item.title && item.extract) this._cachePut(item);
      }
    }
    if (data.online) {
      this.online.enabled = data.online.enabled !== false;
      this.online.learning = data.online.learning !== false;
      this.online.searches = data.online.searches || 0;
    }
    if (data.veille) {
      this.veille.index = data.veille.index || 0;
      this.veille.learned = data.veille.learned || 0;
    }

    this._log('État restauré', {
      entrées: this.knowledge.size,
      fiches: this.webCache.size,
      version: this.version,
    });
    return this.stats();
  }

  _log(message, data) {
    this.evolutionLog.push({
      time: Date.now(),
      version: this.version,
      message,
      data: data || {},
    });
    if (this.evolutionLog.length > 200) {
      this.evolutionLog.splice(0, this.evolutionLog.length - 200);
    }
  }
}

if (typeof window !== 'undefined') {
  window.NexusBot = NexusBot;
  window.NexusHelpers = { uid, shuffle, normalize, tokenize, getNgrams, jaccard, cosineSimilarity, computeTF };
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { NexusBot, uid, shuffle, normalize, tokenize, getNgrams, jaccard, cosineSimilarity, computeTF };
}
