import type { KnowledgeArticle } from "./types";

export const KNOWLEDGE_ARTICLES_PART3: KnowledgeArticle[] = [
  {
    slug: "diwali-fireworks-pollution",
    category: "air-pollution",
    title: "Diwali Fireworks & Festival Particulate Spikes",
    subtitle: "How pyrotechnic smoke, metallic salts, and calm autumn meteorology create sharp nocturnal surges.",
    readTimeMinutes: 5,
    visualType: "particulate-scale",
    definition:
      "Firecracker combustion releases dense bursts of fine and ultrafine particulate matter (PM2.5), metallic salts used for colour, sulphur dioxide (SO₂), nitrogen oxides (NOₓ), and carbon monoxide directly at breathing height.",
    causes: [
      "Oxidizers and black-powder propellants burn rapidly to release high concentrations of ultrafine particulates and gaseous combustion by-products.",
      "Colouring compounds (barium, strontium, copper, potassium salts) volatilize into fine metal-rich aerosols.",
      "Diwali typically falls in late October or November when post-monsoon winds slow and shallow nocturnal temperature inversions trap surface smoke until mid-morning.",
    ],
    effects: [
      "Sharp, localized overnight spikes in PM2.5 and SO₂ that can persist through the next morning inside poorly ventilated urban neighborhoods.",
      "Elevated respiratory irritation for children, older adults, and people with asthma or cardiac sensitivities.",
      "Settling chemical ash deposits onto urban balconies, soil, and surface water.",
    ],
    examples: [
      "Even in cities outside northern India—such as Hyderabad, Bengaluru, or Pune—overnight firecracker density can create multi-hour street-level plumes that clear only after morning solar warming lifts the boundary layer.",
    ],
    practicalActions: [
      "Keep windows and balcony doors tightly closed during peak evening and midnight bursting hours.",
      "Run indoor HEPA filtration on medium/high in bedrooms and avoid burning additional indoor incense simultaneously.",
      "Observe local SPCB and municipal green-cracker time windows and protect vulnerable family members indoors.",
    ],
    sources: [
      { name: "CPCB India", note: "Pre- and post-Diwali ambient air quality monitoring assessments" },
      { name: "CSIR-NEERI", note: "Lower-emission pyrotechnic formulation studies" },
    ],
    relatedSlugs: ["winter-smog", "temperature-inversion", "pm25-and-pm10"],
    geminiPrompts: [
      "Why do Diwali fireworks spikes stay trapped overnight?",
      "What pollutants are released by firecrackers besides PM2.5?",
      "How should a family prepare their home before Diwali evening?",
    ],
  },
  {
    slug: "industrial-emissions-and-power",
    category: "air-pollution",
    title: "Industrial Emissions, Power Generation & Chemical Gases",
    subtitle: "Stack plumes from thermal power, brick kilns, manufacturing, and chemical units.",
    readTimeMinutes: 5,
    visualType: "governance-hierarchy",
    definition:
      "Stationary industrial sources—thermal power stations, smelters, cement plants, chemical units, and brick kilns—emit both primary particulates and reactive precursor gases (SO₂, NOₓ, VOCs, and heavy-metal traces).",
    causes: [
      "Coal combustion in power stations and captive industrial boilers without flue-gas desulphurization (FGD) or electrostatic precipitators (ESP).",
      "Chemical processing and solvent handling releasing volatile organic compounds (VOCs) and localized toxic vapours.",
      "Traditional clamp or fixed-chimney brick kilns burning coal or biomass on peri-urban fringes.",
    ],
    effects: [
      "Downwind plumes contribute to regional secondary PM2.5 (sulphates and nitrates) tens to hundreds of kilometers away.",
      "Elevated SO₂ and acid-forming gases damage nearby vegetation, soils, and human airways; toxic chemical releases pose acute local occupational and community hazards.",
    ],
    examples: [
      "Under India's Air Act 1981 and EPA 1986, continuous emission monitoring systems (CEMS) and SPCB consent conditions regulate stack particulates, SO₂, and NOₓ across major industrial categories.",
    ],
    practicalActions: [
      "Consult SPCB public portals if living downwind of industrial estates and report abnormal odours or visible dark stack smoke.",
      "Understand how wind direction on Vayura's Atmospheric Context card shifts industrial plume transport.",
    ],
    sources: [
      { name: "CPCB India", note: "Industry-specific emission standards & OCEMS guidelines" },
      { name: "MoEFCC", note: "Thermal power plant emission notifications" },
    ],
    relatedSlugs: ["sulphur-dioxide", "air-act-1981", "cpcb-and-spcbs"],
    geminiPrompts: [
      "What happens when industrial gases like SO2 and NOx travel downwind?",
      "What is industrial toxicity and how are industrial stacks regulated in India?",
      "How do cleaner brick kiln technologies like zig-zag kilns cut smoke?",
    ],
  },
  {
    slug: "vehicular-and-construction-dust",
    category: "air-pollution",
    title: "Vehicular Exhaust, Construction & Resuspended Road Dust",
    subtitle: "Why urban transport corridors and unpaved construction sites dominate city street air.",
    readTimeMinutes: 5,
    visualType: "particulate-scale",
    definition:
      "Urban street-level pollution blends combustion exhaust from engines (PM2.5, NO₂, CO, ultrafine soot) with mechanical dust kicked up from tires, brakes, road silt, and unshielded construction excavation.",
    causes: [
      "Older commercial diesel vehicles, congested stop-and-go idling, and cold starts emit elevated NOₓ and elemental carbon.",
      "Brake and tyre wear contribute non-exhaust metallic and rubber particulates even as tailpipes modernize under BS-VI standards.",
      "Uncovered soil transport trucks, cement mixing, and unpaved road shoulders create dense coarse PM10 plumes.",
    ],
    effects: [
      "Concentrates exposure directly at pedestrian, cyclist, school-zone, and ground-floor shop heights.",
      "Drives high morning and evening NO₂ peaks alongside sustained urban PM10.",
    ],
    examples: [
      "Infrastructure expansion corridors in rapidly growing Indian metros frequently show higher localized PM10 even during breezy afternoons unless water misting, windscreens, and covered haulage are enforced.",
    ],
    practicalActions: [
      "Walk or jog one block away from major arterial highways; pollutant concentrations drop noticeably within 50–100 meters of busy curbs.",
      "Switch car AC to recirculation mode inside tunnels or dense traffic jams.",
    ],
    sources: [
      { name: "NCAP / CPCB", note: "Urban source apportionment & C&D Dust Mitigation Guidelines" },
    ],
    relatedSlugs: ["nitrogen-dioxide", "pm25-and-pm10", "national-clean-air-programme"],
    geminiPrompts: [
      "How do vehicles cause both primary PM2.5 and secondary ozone?",
      "What construction dust control rules exist in Indian cities?",
      "Why does moving 100 meters away from a highway reduce exposure?",
    ],
  },
  {
    slug: "biomass-agricultural-waste-burning",
    category: "air-pollution",
    title: "Biomass, Agricultural Residue & Open Waste Burning",
    subtitle: "Incomplete open combustion emitting dense smoke, organic carbon, and toxic trace compounds.",
    readTimeMinutes: 5,
    visualType: "exposure-pyramid",
    definition:
      "Open burning of crop stubble, firewood, dry garden leaves, and mixed municipal plastic waste burns at relatively low temperatures with uneven oxygen—producing thick smoke rich in PM2.5, black carbon, CO, and toxic organics.",
    causes: [
      "Post-harvest crop residue clearing across narrow sowing windows in intensive agricultural belts.",
      "Residential solid-fuel cooking/heating without clean LPG or electric access.",
      "Convenience burning of urban leaf litter and mixed plastics along roadsides and vacant plots.",
    ],
    effects: [
      "Agricultural smoke plumes ride synoptic winds across entire river basins, raising regional PM2.5 baselines.",
      "Open plastic and mixed municipal waste burning emits hazardous dioxins, furans, and volatile irritants right inside residential neighborhoods.",
    ],
    examples: [
      "Under India's Solid Waste Management Rules framed under the Environment (Protection) Act, 1986, open burning of municipal solid waste is prohibited.",
    ],
    practicalActions: [
      "Compost dry leaves locally instead of burning garden waste.",
      "Support clean cooking transitions and report persistent neighborhood trash fires to municipal sanitation helplines.",
    ],
    sources: [
      { name: "MoEFCC / CPCB", note: "Solid Waste Management Rules & Crop Residue Management schemes" },
      { name: "UNEP / WHO", note: "Health and climate impacts of open waste & biomass burning" },
    ],
    relatedSlugs: ["winter-smog", "environment-protection-act-1986", "sustainable-urban-prevention"],
    geminiPrompts: [
      "What happens chemically when plastic and mixed waste are burned in the open?",
      "How far can agricultural residue smoke travel?",
      "What alternatives exist to crop stubble and garden leaf burning?",
    ],
  },
  {
    slug: "ecosystem-crop-soil-impacts",
    category: "weather-and-climate",
    title: "How Air Pollution Affects Ecosystems, Crops, Soil & Water",
    subtitle: "Beyond human lungs: acid deposition, ozone crop injury, eutrophication, and visibility.",
    readTimeMinutes: 5,
    visualType: "ozone-photochemistry",
    definition:
      "Airborne pollutants do not stay aloft indefinitely—they settle onto leaves, soils, lakes, and rivers via dry and wet deposition, altering plant physiology, soil chemistry, and aquatic balance.",
    causes: [
      "Sulphur dioxide (SO₂) and nitrogen oxides (NOₓ) oxidize into acidic rain and dry acidic aerosols.",
      "Ground-level ozone (O₃) enters plant stomata during daylight photosynthesis and oxidizes leaf tissue.",
      "Excess atmospheric nitrogen deposition washes into lakes and coastal waters.",
    ],
    effects: [
      "Crops: Tropospheric ozone damages wheat, rice, pulses, and soybean foliage, lowering grain yield and food nutrition.",
      "Soils & Water: Acid deposition leaches vital soil calcium/magnesium and acidifies sensitive streams; excess nitrogen triggers aquatic algal blooms (eutrophication).",
      "Ecosystems & Heritage: Particulate soot reduces sunlight reaching leaves and corrodes stone monuments via acidic surface films.",
    ],
    examples: [
      "Protecting monument surfaces like marble heritage sites and boosting staple crop resilience across the Indo-Gangetic Plain are core ecological reasons to curb SO₂, NOₓ, and soot.",
    ],
    practicalActions: [
      "Connect local clean-air advocacy to urban biodiversity, lake protection, and regional food security.",
    ],
    sources: [
      { name: "UNEP / WMO", note: "Tropospheric ozone crop loss & acid deposition science" },
    ],
    relatedSlugs: ["ground-level-ozone", "sulphur-dioxide", "rain-and-air-pollution"],
    geminiPrompts: [
      "How does ground-level ozone damage wheat and rice crops?",
      "Explain how air pollution ends up affecting soil and water quality",
      "How does acid deposition affect stone buildings and lakes?",
    ],
  },
];
