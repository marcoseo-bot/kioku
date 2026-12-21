/* 書 Dictées — textes écrits pour l'appli (les faits cités sont vérifiés).
   « / » sépare les groupes de mots dictés. Audio : voix neuronale Piper « Siwis » (CC BY 4.0). */
(function () {
  const W = t => ["Wikipédia : " + t.replace(/_/g, " "), "https://fr.wikipedia.org/w/index.php?search=" + encodeURIComponent(t.replace(/_/g, " "))];
  const D = (i, l, t, text, notes, src) => ({ i, l, t, text, notes, src: src || [] });
  const list = [
  D("d01",1,"Le chat de Léa",
  "Léa a un petit chat gris. / Chaque matin, / il dort sur le rebord de la fenêtre. / Quand le soleil se lève, / il ouvre un œil / et regarde les oiseaux du jardin. / Le soir, / Léa lui donne du lait / et le chat ronronne de bonheur.",
  ["« œil » s'écrit avec le e dans l'o (œ).","« ronronne » : deux n.","« oiseaux » : pluriel en -x."]),
  D("d02",2,"Les cerisiers en fleurs",
  "Au printemps, / les Japonais attendent avec impatience / la floraison des cerisiers. / Les fleurs ne durent que quelques jours : / c'est pourquoi les familles et les amis / se réunissent sous les arbres / pour pique-niquer / et admirer les pétales roses. / Cette tradition, / appelée hanami, / existe depuis plus de mille ans.",
  ["« Japonais » prend une majuscule quand il désigne les habitants.","« pique-niquer » s'écrit avec un trait d'union.","« roses » s'accorde : ici c'est un adjectif de couleur issu d'un nom, mais il fait partie des exceptions qui s'accordent (rose, mauve, pourpre…).","« appelée » s'accorde avec « tradition »."],[W("Hanami")]),
  D("d03",2,"La tour Eiffel",
  "Construite pour l'Exposition universelle de 1889, / la tour Eiffel devait être démontée / au bout de vingt ans. / De nombreux artistes l'avaient trouvée laide / et avaient signé une protestation. / Elle a pourtant été sauvée, / notamment grâce aux expériences de radio / qu'on y a menées. / Aujourd'hui, / elle accueille des millions de visiteurs / chaque année.",
  ["« Construite » s'accorde avec « la tour ».","« l'avaient trouvée » : COD « l' » (la tour) placé avant → accord au féminin.","« qu'on y a menées » : COD « que » (les expériences) placé avant → accord.","« accueille » : u avant e après le c."],[W("Tour_Eiffel")]),
  D("d04",3,"Une journée d'automne",
  "Les feuilles que le vent avait arrachées / tourbillonnaient dans l'allée. / Quelques passants, / qu'on aurait crus pressés, / s'arrêtaient pourtant / pour les regarder tomber. / Les enfants s'étaient amusés à les ramasser / et les avaient rapportées à leurs parents, / fiers de leur récolte dorée. / Quelle que soit la saison, / la nature offre toujours un spectacle / à qui sait le voir.",
  ["« arrachées » et « rapportées » : COD placé avant (les feuilles) → accord.","« qu'on aurait crus pressés » : « que » = les passants, COD placé avant → crus au masculin pluriel.","« Quelle que soit » : en deux mots, « quelle » s'accorde avec « la saison ».","« s'étaient amusés » : verbe pronominal, accord avec le sujet."]),
  D("d05",3,"Les kanji",
  "Venus de Chine / il y a plus de quinze siècles, / les kanji ont été adaptés / à la langue japonaise. / Chaque caractère peut se lire / de plusieurs façons, / selon qu'on utilise la lecture chinoise / ou la lecture japonaise. / Les écoliers en apprennent / un peu plus de mille / avant d'entrer au collège.",
  ["« Venus » sans accent circonflexe (venir), à ne pas confondre avec la planète Vénus.","« mille » est invariable.","« plusieurs façons » : pluriel."],[W("Kanji"),W("Kyōiku_kanji")]),
  D("d06",4,"Le marché d'antan (dictée piège)",
  "Les quelque vingt marchands / qui s'étaient installés sur la place / avaient dressé leurs étals dès l'aube. / Quatre-vingts cageots de pommes / et deux cents bottes de radis / s'y côtoyaient joyeusement. / Les ménagères, / qu'on avait vues hésiter / devant les prix, / se sont finalement laissé convaincre / par un maraîcher aux yeux bleu clair. / Ces dames se sont succédé / jusqu'à midi et demi.",
  ["« quelque vingt » : quelque signifie « environ », c'est un adverbe invariable.","« Quatre-vingts » et « deux cents » prennent un s car ils ne sont pas suivis d'un autre nombre.","« qu'on avait vues hésiter » : ce sont les ménagères qui hésitent, donc accord.","« se sont laissé convaincre » : depuis les rectifications de 1990, « laissé » suivi d'un infinitif reste invariable.","« bleu clair » : couleur composée, invariable.","« se sont succédé » : on succède À quelqu'un, pas de COD, donc pas d'accord.","« midi et demi » : demi s'accorde avec midi (masculin)."],[["Académie française : accord de « laissé » + infinitif","https://www.academie-francaise.fr/questions-de-langue"]]),
  ];
  const K = window.KIOKU = window.KIOKU || {};
  K.dictees = (K.dictees || []).concat(list);
  K.dicteeSites = [
    ["Une dictée par jour", "https://unedicteeparjour.fr/", "Une dictée quotidienne gratuite, plusieurs niveaux."],
    ["Dictaly", "https://www.dictaly.com/", "Dictées gratuites du CP aux adultes (facile à « extrême »), lues phrase par phrase."]
  ];
})();
