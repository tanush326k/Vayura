export type KnowledgeCategoryId =
  | "air-pollution"
  | "atmospheric-phenomena"
  | "weather-and-climate"
  | "environmental-laws"
  | "environmental-action";

export type KnowledgeVisualType =
  | "particulate-scale"
  | "fog-mist-haze"
  | "inversion-diagram"
  | "aqi-scale-chart"
  | "ozone-photochemistry"
  | "weather-climate-scale"
  | "governance-hierarchy"
  | "exposure-pyramid";

export interface KnowledgeCategoryMeta {
  id: KnowledgeCategoryId;
  label: string;
  shortLabel: string;
  description: string;
  accentBg: string;
  accentInk: string;
}

export interface KnowledgeArticle {
  slug: string;
  category: KnowledgeCategoryId;
  title: string;
  subtitle: string;
  readTimeMinutes: number;
  visualType: KnowledgeVisualType;
  definition: string;
  causes: string[];
  effects: string[];
  examples: string[];
  practicalActions: string[];
  sources: Array<{ name: string; note: string }>;
  relatedSlugs: string[];
  geminiPrompts: string[];
}
