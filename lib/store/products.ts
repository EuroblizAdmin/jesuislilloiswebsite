// Store catalogue for postcards & souvenirs.
// Prices are in euro cents. Each postcard has a matching 3D model in
// components/store/landmarks.tsx (keyed by `model`).

export type LandmarkModel =
  | "deesse"
  | "vieille-bourse"
  | "beffroi"
  | "monument-rihour"
  | "treille"
  | "tasty-table"
  | "giants"
  | "citadelle"
  | "porte-de-paris"
  | "opera"

export interface Postcard {
  id: string
  number: number
  model: LandmarkModel
  name_en: string
  name_fr: string
  place_en: string
  place_fr: string
  story_en: string
  story_fr: string
  /** Expedition slugs (content/expeditions/*) where this place is visited. */
  expeditions: string[]
  /** Postcard colourway: sky gradient top/bottom + accent. */
  palette: { skyTop: string; skyBottom: string; accent: string }
}

export const POSTCARD_PRICE_CENTS = 250
export const BOOKLET_PRICE_CENTS = 2000
export const BOOKLET_ID = "booklet-10"

export const postcards: Postcard[] = [
  {
    id: "la-deesse",
    number: 1,
    model: "deesse",
    name_en: "La Déesse",
    name_fr: "La Déesse",
    place_en: "Grand'Place",
    place_fr: "Grand'Place",
    story_en:
      "In 1792 the Austrian army besieged Lille for eight days. The city refused to surrender. The goddess on her column, holding a lit fuse, has watched over the Grand'Place ever since to remember that courage.",
    story_fr:
      "En 1792, l'armée autrichienne assiège Lille pendant huit jours. La ville refuse de se rendre. Depuis, la Déesse, mèche allumée à la main, veille sur la Grand'Place en souvenir de ce courage.",
    expeditions: ["vive-la-france", "walking-down-the-memory-lane-of-the-old-city"],
    palette: { skyTop: "#1f3b73", skyBottom: "#f2a65a", accent: "#d4a017" },
  },
  {
    id: "vieille-bourse",
    number: 2,
    model: "vieille-bourse",
    name_en: "The Old Stock Exchange",
    name_fr: "La Vieille Bourse",
    place_en: "Vieux-Lille",
    place_fr: "Vieux-Lille",
    story_en:
      "Built in 1652–53 as 24 identical houses around a courtyard, the Vieille Bourse is Flemish Renaissance at its most joyful. Today its arcades host second-hand booksellers and, on summer evenings, tango dancers.",
    story_fr:
      "Construite en 1652–53, la Vieille Bourse réunit 24 maisons identiques autour d'une cour. Un joyau de la Renaissance flamande, où bouquinistes et danseurs de tango se retrouvent sous les arcades.",
    expeditions: ["walking-down-the-memory-lane-of-the-old-city"],
    palette: { skyTop: "#5aa9e6", skyBottom: "#fbe3c0", accent: "#b5452f" },
  },
  {
    id: "beffroi",
    number: 3,
    model: "beffroi",
    name_en: "Lille, I Love You",
    name_fr: "Lille, je t'aime",
    place_en: "Belfry of the Town Hall",
    place_fr: "Beffroi de l'Hôtel de Ville",
    story_en:
      "At 104 metres, the UNESCO-listed belfry is the tallest civic belfry in Europe. From the top, all of Lille fits in one look — the perfect place to send love home.",
    story_fr:
      "Avec ses 104 mètres, le beffroi classé à l'UNESCO est le plus haut beffroi civil d'Europe. D'en haut, tout Lille tient dans un regard — l'endroit idéal pour envoyer de l'amour.",
    expeditions: ["lille-i-love-you"],
    palette: { skyTop: "#f78fb3", skyBottom: "#fde2e4", accent: "#e84a5f" },
  },
  {
    id: "monument-rihour",
    number: 4,
    model: "monument-rihour",
    name_en: "War Memorial",
    name_fr: "Monument aux morts",
    place_en: "Place Rihour",
    place_fr: "Place Rihour",
    story_en:
      "Carved into the stone of Place Rihour, Lille's War Memorial remembers the city's suffering in the World Wars. Every 8 May and 11 November, flowers and flags gather at its foot.",
    story_fr:
      "Sculpté dans la pierre de la place Rihour, le monument aux morts rappelle les souffrances de Lille pendant les guerres mondiales. Chaque 8 mai et 11 novembre, fleurs et drapeaux s'y rassemblent.",
    expeditions: ["vive-la-france"],
    palette: { skyTop: "#274c77", skyBottom: "#e7ecef", accent: "#c1121f" },
  },
  {
    id: "notre-dame-de-la-treille",
    number: 5,
    model: "treille",
    name_en: "Spooky Vieux-Lille",
    name_fr: "Vieux-Lille effrayant",
    place_en: "Notre-Dame-de-la-Treille",
    place_fr: "Notre-Dame-de-la-Treille",
    story_en:
      "Begun in 1854 and finished only in 1999, the cathedral watches over the cobbled lanes of Vieux-Lille. When the Toussaint fog rolls in, the old legends of the quarter come back to life.",
    story_fr:
      "Commencée en 1854 et achevée seulement en 1999, la cathédrale veille sur les ruelles pavées du Vieux-Lille. Quand le brouillard de la Toussaint tombe, les vieilles légendes du quartier reprennent vie.",
    expeditions: ["spooky-lille"],
    palette: { skyTop: "#14102b", skyBottom: "#5b3f8c", accent: "#f4a261" },
  },
  {
    id: "tasty-lille",
    number: 6,
    model: "tasty-table",
    name_en: "Tasty Lille",
    name_fr: "Lille savoureuse",
    place_en: "A Ch'ti table",
    place_fr: "Une table ch'ti",
    story_en:
      "Carbonnade flamande simmered in beer, a square of Maroilles, a gaufre fourrée and a local blonde. In the Nord, the magic happens around a shared table. Bon appétit !",
    story_fr:
      "Une carbonnade flamande mijotée à la bière, un carré de Maroilles, une gaufre fourrée et une blonde locale. Dans le Nord, la magie opère autour d'une table partagée. Bon appétit !",
    expeditions: ["tasty-lille"],
    palette: { skyTop: "#f4a259", skyBottom: "#fff1d6", accent: "#8c3b1f" },
  },
  {
    id: "giants",
    number: 7,
    model: "giants",
    name_en: "The Giants of the North",
    name_fr: "Les Géants du Nord",
    place_en: "Festival of Giants",
    place_fr: "Fête des Géants",
    story_en:
      "Lydéric and Phinaert, the legendary founders of Lille, dance through the streets as four-metre giants. The giants of the North are recognised by UNESCO as intangible heritage.",
    story_fr:
      "Lydéric et Phinaert, fondateurs légendaires de Lille, dansent dans les rues en géants de quatre mètres. Les géants du Nord sont inscrits au patrimoine immatériel de l'UNESCO.",
    expeditions: [],
    palette: { skyTop: "#48cae4", skyBottom: "#fff3b0", accent: "#d62828" },
  },
  {
    id: "citadelle",
    number: 8,
    model: "citadelle",
    name_en: "The Queen of Citadels",
    name_fr: "La Reine des Citadelles",
    place_en: "Citadelle de Lille",
    place_fr: "Citadelle de Lille",
    story_en:
      "Vauban drew this five-pointed star in 1667 for Louis XIV. It is still an active military base — and its moat-side park is where Lillois come to run, picnic and breathe.",
    story_fr:
      "Vauban dessina cette étoile à cinq branches en 1667 pour Louis XIV. Elle est toujours une base militaire active — et son parc, au bord des douves, est le poumon vert des Lillois.",
    expeditions: [],
    palette: { skyTop: "#6fbf73", skyBottom: "#e9f5db", accent: "#2d6a4f" },
  },
  {
    id: "porte-de-paris",
    number: 9,
    model: "porte-de-paris",
    name_en: "Porte de Paris",
    name_fr: "Porte de Paris",
    place_en: "Triumphal arch",
    place_fr: "Arc de triomphe",
    story_en:
      "Raised between 1685 and 1692 to celebrate Louis XIV's conquest of Lille, this triumphal arch was once a real city gate. Today it frames the belfry across the square.",
    story_fr:
      "Élevée entre 1685 et 1692 pour célébrer la conquête de Lille par Louis XIV, cette porte triomphale fut une vraie porte de la ville. Aujourd'hui, elle encadre le beffroi.",
    expeditions: [],
    palette: { skyTop: "#90e0ef", skyBottom: "#fef9ef", accent: "#c08552" },
  },
  {
    id: "opera",
    number: 10,
    model: "opera",
    name_en: "Opéra de Lille",
    name_fr: "Opéra de Lille",
    place_en: "Place du Théâtre",
    place_fr: "Place du Théâtre",
    story_en:
      "Inaugurated in 1923, the Opéra's golden-white façade faces the Vieille Bourse across Place du Théâtre. Apollo and the Muses crown the pediment above the arches.",
    story_fr:
      "Inauguré en 1923, l'Opéra fait face à la Vieille Bourse sur la place du Théâtre. Apollon et les Muses couronnent le fronton au-dessus des arcades.",
    expeditions: [],
    palette: { skyTop: "#3a0ca3", skyBottom: "#ffd6a5", accent: "#e9c46a" },
  },
]

export const postcardById = new Map(postcards.map((p) => [p.id, p]))

/** Valid cart / order item ids. */
export const productIds = [BOOKLET_ID, ...postcards.map((p) => p.id)] as const

export function unitPrice(id: string): number {
  return id === BOOKLET_ID ? BOOKLET_PRICE_CENTS : POSTCARD_PRICE_CENTS
}

export function formatPrice(cents: number, language: "en" | "fr"): string {
  return new Intl.NumberFormat(language === "fr" ? "fr-FR" : "en-IE", {
    style: "currency",
    currency: "EUR",
  }).format(cents / 100)
}
