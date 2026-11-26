import { KNOWLEDGE_ARTICLES_PART1 } from "./articles-part1";
import { KNOWLEDGE_ARTICLES_PART2 } from "./articles-part2";
import { KNOWLEDGE_ARTICLES_PART3 } from "./articles-part3";
import type {
  KnowledgeArticle,
  KnowledgeCategoryId,
  KnowledgeCategoryMeta,
} from "./types";

export * from "./types";

export const KNOWLEDGE_CATEGORIES: KnowledgeCategoryMeta[] = [
  {
    id: "air-pollution",
    label: "Air Pollution & Pollutants",
    shortLabel: "Air Pollution",
    description:
      "Particulate matter (PM2.5, PM10), combustion gases, ground-level ozone, indoor sources, and AQI mathematics.",
    accentBg: "#E3EFEA",
    accentInk: "#0F5142",
  },
  {
    id: "atmospheric-phenomena",
    label: "Atmospheric Phenomena",
    shortLabel: "Atmosphere",
    description:
      "Fog vs. mist vs. haze, winter smog, temperature inversions, boundary layer height, humidity, wind, and rain washout.",
    accentBg: "#E6EFF2",
    accentInk: "#17545E",
  },
  {
    id: "weather-and-climate",
    label: "Weather & Climate Science",
    shortLabel: "Weather & Climate",
    description:
      "Timescales of weather vs. climate, greenhouse warming, urban heat islands, and South Asian monsoon circulation.",
    accentBg: "#F3EFE2",
    accentInk: "#785313",
  },
  {
    id: "environmental-laws",
    label: "Indian Environmental Laws & Governance",
    shortLabel: "Laws & Governance",
    description:
      "Air Act 1981, Environment (Protection) Act 1986, CPCB, State Pollution Control Boards, NCAP, and public duties.",
    accentBg: "#ECEBF3",
    accentInk: "#37306B",
  },
  {
    id: "environmental-action",
    label: "Environmental Action & Protection",
    shortLabel: "Action",
    description:
      "Evidence-based personal exposure reduction, household air hygiene, waste-burning prevention, and sustainable urban habits.",
    accentBg: "#EAECE7",
    accentInk: "#2C4C3E",
  },
];

export const ALL_KNOWLEDGE_ARTICLES: KnowledgeArticle[] = [
  ...KNOWLEDGE_ARTICLES_PART1,
  ...KNOWLEDGE_ARTICLES_PART2,
  ...KNOWLEDGE_ARTICLES_PART3,
];

export function getKnowledgeArticle(slug: string): KnowledgeArticle | undefined {
  return ALL_KNOWLEDGE_ARTICLES.find((a) => a.slug === slug);
}

export function getCategoryMeta(id: KnowledgeCategoryId): KnowledgeCategoryMeta {
  return (
    KNOWLEDGE_CATEGORIES.find((c) => c.id === id) ?? KNOWLEDGE_CATEGORIES[0]!
  );
}
