/* ---------------------------------------------------------------------------
   Référentiel géographique du Bénin.

   Aucune API de type « Base Adresse Nationale » n'existe pour le Bénin : la
   BAN française ne couvre pas ce territoire. Le référentiel est donc embarqué
   ici, avec des identifiants stables (code pays ISO + département + commune).

   Niveaux : pays → département → commune → arrondissement → ville/localité →
   quartier. Les arrondissements ne sont renseignés que pour les communes où la
   liste officielle est connue ; ailleurs, la saisie reste guidée par la commune
   choisie. Le référentiel peut être complété sans changer les identifiants.
   --------------------------------------------------------------------------- */

export const COUNTRY = { code: "BJ", name: "Bénin" };

export const DEPARTMENTS = [
  {
    code: "BJ-AL",
    name: "Alibori",
    communes: [
      { code: "BJ-AL-BAN", name: "Banikoara" },
      { code: "BJ-AL-GOG", name: "Gogounou" },
      { code: "BJ-AL-KAN", name: "Kandi" },
      { code: "BJ-AL-KAR", name: "Karimama" },
      { code: "BJ-AL-MAL", name: "Malanville" },
      { code: "BJ-AL-SEG", name: "Ségbana" },
    ],
  },
  {
    code: "BJ-AT",
    name: "Atacora",
    communes: [
      { code: "BJ-AT-BOU", name: "Boukoumbé" },
      { code: "BJ-AT-COB", name: "Cobly" },
      { code: "BJ-AT-KER", name: "Kérou" },
      { code: "BJ-AT-KOU", name: "Kouandé" },
      { code: "BJ-AT-MAT", name: "Matéri" },
      { code: "BJ-AT-NAT", name: "Natitingou" },
      { code: "BJ-AT-PEH", name: "Péhunco" },
      { code: "BJ-AT-TAN", name: "Tanguiéta" },
      { code: "BJ-AT-TOU", name: "Toucountouna" },
    ],
  },
  {
    code: "BJ-AQ",
    name: "Atlantique",
    communes: [
      { code: "BJ-AQ-ABC", name: "Abomey-Calavi" },
      { code: "BJ-AQ-ALL", name: "Allada" },
      { code: "BJ-AQ-KPO", name: "Kpomassè" },
      { code: "BJ-AQ-OUI", name: "Ouidah" },
      { code: "BJ-AQ-SOA", name: "Sô-Ava" },
      { code: "BJ-AQ-TOF", name: "Toffo" },
      { code: "BJ-AQ-TOR", name: "Tori-Bossito" },
      { code: "BJ-AQ-ZE", name: "Zè" },
    ],
  },
  {
    code: "BJ-BO",
    name: "Borgou",
    communes: [
      { code: "BJ-BO-BEM", name: "Bembèrèkè" },
      { code: "BJ-BO-KAL", name: "Kalalé" },
      { code: "BJ-BO-NDA", name: "N'Dali" },
      { code: "BJ-BO-NIK", name: "Nikki" },
      { code: "BJ-BO-PAR", name: "Parakou" },
      { code: "BJ-BO-PER", name: "Pèrèrè" },
      { code: "BJ-BO-SIN", name: "Sinendé" },
      { code: "BJ-BO-TCH", name: "Tchaourou" },
    ],
  },
  {
    code: "BJ-CO",
    name: "Collines",
    communes: [
      { code: "BJ-CO-BAN", name: "Bantè" },
      { code: "BJ-CO-DAS", name: "Dassa-Zoumè" },
      { code: "BJ-CO-GLA", name: "Glazoué" },
      { code: "BJ-CO-OUE", name: "Ouèssè" },
      { code: "BJ-CO-SAVL", name: "Savalou" },
      { code: "BJ-CO-SAVE", name: "Savè" },
    ],
  },
  {
    code: "BJ-CF",
    name: "Couffo",
    communes: [
      { code: "BJ-CF-APL", name: "Aplahoué" },
      { code: "BJ-CF-DJA", name: "Djakotomey" },
      { code: "BJ-CF-DOG", name: "Dogbo" },
      { code: "BJ-CF-KLO", name: "Klouékanmè" },
      { code: "BJ-CF-LAL", name: "Lalo" },
      { code: "BJ-CF-TOV", name: "Toviklin" },
    ],
  },
  {
    code: "BJ-DO",
    name: "Donga",
    communes: [
      { code: "BJ-DO-BAS", name: "Bassila" },
      { code: "BJ-DO-COP", name: "Copargo" },
      { code: "BJ-DO-DJO", name: "Djougou" },
      { code: "BJ-DO-OUA", name: "Ouaké" },
    ],
  },
  {
    code: "BJ-LI",
    name: "Littoral",
    communes: [{ code: "BJ-LI-COT", name: "Cotonou" }],
  },
  {
    code: "BJ-MO",
    name: "Mono",
    communes: [
      { code: "BJ-MO-ATH", name: "Athiémé" },
      { code: "BJ-MO-BOP", name: "Bopa" },
      { code: "BJ-MO-COM", name: "Comè" },
      { code: "BJ-MO-GRA", name: "Grand-Popo" },
      { code: "BJ-MO-HOU", name: "Houéyogbé" },
      { code: "BJ-MO-LOK", name: "Lokossa" },
    ],
  },
  {
    code: "BJ-OU",
    name: "Ouémé",
    communes: [
      { code: "BJ-OU-ADJR", name: "Adjarra" },
      { code: "BJ-OU-ADJO", name: "Adjohoun" },
      { code: "BJ-OU-AGU", name: "Aguégués" },
      { code: "BJ-OU-AKP", name: "Akpro-Missérété" },
      { code: "BJ-OU-AVR", name: "Avrankou" },
      { code: "BJ-OU-BON", name: "Bonou" },
      { code: "BJ-OU-DAN", name: "Dangbo" },
      { code: "BJ-OU-PNO", name: "Porto-Novo" },
      { code: "BJ-OU-SEM", name: "Sèmè-Kpodji" },
    ],
  },
  {
    code: "BJ-PL",
    name: "Plateau",
    communes: [
      { code: "BJ-PL-ADJO", name: "Adja-Ouèrè" },
      { code: "BJ-PL-IFA", name: "Ifangni" },
      { code: "BJ-PL-KET", name: "Kétou" },
      { code: "BJ-PL-POB", name: "Pobè" },
      { code: "BJ-PL-SAK", name: "Sakété" },
    ],
  },
  {
    code: "BJ-ZO",
    name: "Zou",
    communes: [
      { code: "BJ-ZO-ABO", name: "Abomey" },
      { code: "BJ-ZO-AGB", name: "Agbangnizoun" },
      { code: "BJ-ZO-BOH", name: "Bohicon" },
      { code: "BJ-ZO-COV", name: "Covè" },
      { code: "BJ-ZO-DJI", name: "Djidja" },
      { code: "BJ-ZO-OUI", name: "Ouinhi" },
      { code: "BJ-ZO-ZAG", name: "Zagnanado" },
      { code: "BJ-ZO-ZAK", name: "Za-Kpota" },
      { code: "BJ-ZO-ZOG", name: "Zogbodomey" },
    ],
  },
];

/** Arrondissements connus, par code commune. Liste extensible. */
export const ARRONDISSEMENTS = {
  "BJ-LI-COT": [
    "1er arrondissement",
    "2e arrondissement",
    "3e arrondissement",
    "4e arrondissement",
    "5e arrondissement",
    "6e arrondissement",
    "7e arrondissement",
    "8e arrondissement",
    "9e arrondissement",
    "10e arrondissement",
    "11e arrondissement",
    "12e arrondissement",
    "13e arrondissement",
  ],
  "BJ-OU-PNO": [
    "1er arrondissement",
    "2e arrondissement",
    "3e arrondissement",
    "4e arrondissement",
    "5e arrondissement",
  ],
  "BJ-BO-PAR": ["1er arrondissement", "2e arrondissement", "3e arrondissement"],
  "BJ-AQ-ABC": [
    "Abomey-Calavi",
    "Akassato",
    "Glo-Djigbé",
    "Godomey",
    "Hêvié",
    "Kpanroun",
    "Ouèdo",
    "Togba",
    "Zinvié",
  ],
};

export const WEEK_DAYS = [
  "lundi",
  "mardi",
  "mercredi",
  "jeudi",
  "vendredi",
  "samedi",
  "dimanche",
];

export const ALL_COMMUNES = DEPARTMENTS.flatMap((department) =>
  department.communes.map((commune) => ({
    ...commune,
    departmentCode: department.code,
    departmentName: department.name,
  })),
);

export const communesOf = (departmentName) => {
  const department = DEPARTMENTS.find((item) => item.name === departmentName);
  return department ? department.communes : [];
};

export const departmentOfCommune = (communeName) =>
  DEPARTMENTS.find((department) =>
    department.communes.some((commune) => commune.name === communeName),
  ) || null;

export const arrondissementsOf = (communeName) => {
  const commune = ALL_COMMUNES.find((item) => item.name === communeName);
  return commune ? ARRONDISSEMENTS[commune.code] || [] : [];
};

export const citySuggestionsOf = (communeName) => {
  const department = departmentOfCommune(communeName);
  if (!department) return ALL_COMMUNES.map((commune) => commune.name);
  return department.communes.map((commune) => commune.name);
};

/** « lundi, mardi » à partir d'une liste de jours cochés. */
export const closedDaysToText = (days) => (Array.isArray(days) ? days.join(", ") : "");

export const textToClosedDays = (text) =>
  String(text || "")
    .split(",")
    .map((day) => day.trim().toLowerCase())
    .filter((day) => WEEK_DAYS.includes(day));