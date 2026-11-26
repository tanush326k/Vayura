import type { KnowledgeArticle } from "./types";

export const KNOWLEDGE_ARTICLES_PART2: KnowledgeArticle[] = [
  {
    slug: "weather-vs-climate",
    category: "weather-and-climate",
    title: "Weather vs. Climate",
    subtitle: "Understanding short-term atmospheric states versus multi-decade statistical patterns.",
    readTimeMinutes: 4,
    visualType: "weather-climate-scale",
    definition:
      "Weather describes the short-term state of the atmosphere at a specific time and place—temperature, humidity, wind, cloudiness, and rain over minutes to days. Climate is the long-term statistical distribution (averages, extremes, and variability) of weather over decades, typically 30 years or more.",
    causes: [
      "Weather is driven by fast-moving pressure systems, fronts, diurnal solar heating, and local topography.",
      "Climate is governed by solar radiation balance, Earth's axial tilt, ocean-atmosphere heat distribution, greenhouse gas concentrations, and land surface properties.",
    ],
    effects: [
      "Confusing a single cool week with climate cooling—or assuming climate only changes temperatures—obscures how rising baseline heat shifts the probability of extreme heatwaves, intense rainfall bursts, and stagnant air episodes.",
    ],
    examples: [
      "Checking whether it will rain or be hazy in Bengaluru this afternoon is weather; analyzing how Bengaluru's minimum night temperatures and monsoon onset patterns have shifted since 1980 is climate.",
    ],
    practicalActions: [
      "Use 48-hour forecasts for daily respiratory and travel choices, and climate literacy to support resilient urban cooling and clean-air planning.",
    ],
    sources: [
      { name: "World Meteorological Organization (WMO)", note: "Standard 30-year climate normal definitions" },
      { name: "IPCC", note: "Sixth Assessment Report climate system definitions" },
    ],
    relatedSlugs: ["greenhouse-gases-climate-change", "heatwaves-urban-heat-islands", "monsoons-atmospheric-circulation"],
    geminiPrompts: [
      "What is the difference between weather and climate with a simple analogy?",
      "How does climate change influence air pollution episodes?",
      "Give an example of weather vs climate in India",
    ],
  },
  {
    slug: "greenhouse-gases-climate-change",
    category: "weather-and-climate",
    title: "Greenhouse Gases & Climate Change",
    subtitle: "How radiative forcing links carbon emissions, warming, and air quality.",
    readTimeMinutes: 5,
    visualType: "weather-climate-scale",
    definition:
      "Greenhouse gases (GHGs)—principally carbon dioxide (CO₂), methane (CH₄), nitrous oxide (N₂O), and water vapour—allow incoming shortwave sunlight to warm Earth's surface while absorbing and re-radiating outgoing longwave infrared heat.",
    causes: [
      "Fossil fuel combustion (coal, oil, natural gas) for electricity, transport, and industry releases long-lived CO₂.",
      "Agriculture, livestock, wetlands, landfills, and fossil fuel extraction emit potent methane (CH₄).",
      "Black carbon (soot, a component of PM2.5) is a short-lived climate forcer that absorbs sunlight directly and darkens snow/ice.",
    ],
    effects: [
      "Long-term planetary warming increases extreme heat frequency, alters monsoon variability, and intensifies drought and wildfire risk.",
      "Warming air holds more water vapour (~7% more per °C), amplifying extreme downpours, while hotter summers accelerate ground-level ozone formation.",
    ],
    examples: [
      "Cutting fossil combustion and open waste burning delivers a double win: it lowers immediate health-harming PM2.5 and NO₂ while reducing greenhouse warming.",
    ],
    practicalActions: [
      "Favor clean public transit, energy efficiency, and clean electrification where available—actions that cut both local air pollution and climate-warming emissions.",
    ],
    sources: [
      { name: "IPCC", note: "Radiative forcing and short-lived climate forcers" },
      { name: "UNEP / CCAC", note: "Air quality and climate co-benefits" },
    ],
    relatedSlugs: ["weather-vs-climate", "heatwaves-urban-heat-islands", "ground-level-ozone"],
    geminiPrompts: [
      "Explain the greenhouse effect simply",
      "How are air pollution and climate change connected?",
      "What is black carbon and why does it affect both health and warming?",
    ],
  },
  {
    slug: "heatwaves-urban-heat-islands",
    category: "weather-and-climate",
    title: "Heatwaves & Urban Heat Islands",
    subtitle: "Why dense cities trap thermal energy and amplify ozone and energy demand.",
    readTimeMinutes: 5,
    visualType: "weather-climate-scale",
    definition:
      "An Urban Heat Island (UHI) occurs when metropolitan areas record significantly warmer air and surface temperatures—especially after sunset—than surrounding vegetated rural land. During regional heatwaves, UHI pushes urban thermal stress even higher.",
    causes: [
      "Asphalt roads, dark rooftops, and concrete buildings absorb daytime solar radiation and release stored heat slowly overnight.",
      "Reduced tree canopy and soil moisture limit natural evaporative cooling.",
      "Waste heat from air conditioners, traffic engines, and dense urban canyons traps warm air.",
    ],
    effects: [
      "Elevated nighttime temperatures prevent physiological recovery during multi-day heatwaves.",
      "Higher ambient temperatures accelerate photochemical reactions that form ground-level ozone (O₃) and increase peak cooling electricity demand.",
    ],
    examples: [
      "Tree-lined neighborhoods and urban lakes in cities such as Bengaluru, Pune, or Hyderabad routinely measure noticeably cooler evenings than dense concrete commercial districts.",
    ],
    practicalActions: [
      "Schedule outdoor tasks in early morning hours during heat advisories and hydrate consistently.",
      "Support cool roofs, permeable pavements, and native urban tree cover in neighborhood planning.",
    ],
    sources: [
      { name: "IMD", note: "Heatwave criteria for plains, coastal, and hill regions" },
      { name: "NDMA India", note: "Heat Action Plan guidelines" },
    ],
    relatedSlugs: ["ground-level-ozone", "weather-vs-climate", "sustainable-urban-prevention"],
    geminiPrompts: [
      "Why do cities stay hotter at night than surrounding villages?",
      "How do heatwaves worsen ground-level ozone pollution?",
      "Give an example of urban heat islands in Hyderabad",
    ],
  },
  {
    slug: "monsoons-atmospheric-circulation",
    category: "weather-and-climate",
    title: "Indian Monsoons & Atmospheric Circulation",
    subtitle: "Seasonal pressure reversals that govern rainfall, wind ventilation, and annual air quality.",
    readTimeMinutes: 5,
    visualType: "inversion-diagram",
    definition:
      "Monsoons are large-scale seasonal reversals in prevailing wind direction driven by differential heating between land masses and adjacent oceans. Across South Asia, the southwest summer monsoon (June–September) and northeast post-monsoon circulation shape both water security and seasonal air quality.",
    causes: [
      "In summer, intense heating over the Indian subcontinent and Tibetan plateau creates low surface pressure that draws moist maritime air from the Indian Ocean and Arabian Sea.",
      "As monsoon winds retreat in autumn, winds reverse toward cooler, drier continental high-pressure flow over northern plains—coinciding with calmer winds and winter inversions.",
    ],
    effects: [
      "Strong monsoon winds and frequent rainfall dilute and wash out particulate matter, producing India's cleanest seasonal air quality.",
      "Post-monsoon wind shifts and weakening vertical mixing set the stage for late-autumn and winter particulate spikes.",
    ],
    examples: [
      "Comparing July (monsoon) and November (post-monsoon stagnation) in northern Indian basins illustrates how atmospheric circulation controls air quality nearly as strongly as emission rates.",
    ],
    practicalActions: [
      "Understand seasonal transitions so indoor filtration and respiratory precautions are ready before post-monsoon stagnation begins.",
    ],
    sources: [
      { name: "India Meteorological Department (IMD)", note: "Southwest and Northeast Monsoon climatology" },
    ],
    relatedSlugs: ["rain-and-air-pollution", "winter-smog", "weather-vs-climate"],
    geminiPrompts: [
      "Why does Indian air quality improve dramatically during the monsoon?",
      "Explain how wind patterns reverse between monsoon and winter",
      "What happens during monsoon withdrawal that worsens pollution?",
    ],
  },
  {
    slug: "air-act-1981",
    category: "environmental-laws",
    title: "The Air (Prevention and Control of Pollution) Act, 1981",
    subtitle: "India's foundational statutory framework for controlling ambient air emissions.",
    readTimeMinutes: 5,
    visualType: "governance-hierarchy",
    definition:
      "Enacted by the Parliament of India in 1981 (following India's participation in the 1972 UN Stockholm Conference on the Human Environment), the Air Act provides the dedicated legal framework for preventing, controlling, and abating air pollution across India.",
    causes: [
      "Empowers State Governments, in consultation with State Pollution Control Boards (SPCBs), to declare 'Air Pollution Control Areas'.",
      "Requires industrial plants operating within control areas to obtain prior Consent to Establish (CTE) and Consent to Operate (CTO) from the SPCB.",
      "Assigns statutory powers and functions to the Central Pollution Control Board (CPCB) and SPCBs to set ambient air quality and emission standards, inspect premises, collect air samples, and issue binding directions.",
    ],
    effects: [
      "Establishes enforceable emission standards for industrial stacks and supports regulatory directives on fuel quality and industrial siting.",
      "Amendments (such as in 1987) expanded the Act's reach, strengthened penalties, and formally included noise within the definition of air pollutants.",
    ],
    examples: [
      "Before a manufacturing unit or thermal plant can legally operate in an Indian state, it must comply with SPCB consent conditions and emission limits framed under the Air Act.",
    ],
    practicalActions: [
      "Citizens can review public SPCB consent disclosures, ambient monitoring portals, and statutory grievance channels when local industrial emissions violate norms.",
    ],
    sources: [
      { name: "India Code / Legislative Department", note: "The Air (Prevention and Control of Pollution) Act, 1981" },
      { name: "CPCB & MoEFCC", note: "Statutory mandates and Air Pollution Control Area framework" },
    ],
    relatedSlugs: ["environment-protection-act-1986", "cpcb-and-spcbs", "national-clean-air-programme"],
    geminiPrompts: [
      "Explain the Air (Prevention and Control of Pollution) Act, 1981 simply",
      "What are Consent to Establish and Consent to Operate under Indian law?",
      "How does the Air Act 1981 relate to the Environment Protection Act 1986?",
    ],
  },
  {
    slug: "environment-protection-act-1986",
    category: "environmental-laws",
    title: "The Environment (Protection) Act, 1986",
    subtitle: "India's umbrella environmental legislation enabling standards, EIA, and emergency powers.",
    readTimeMinutes: 5,
    visualType: "governance-hierarchy",
    definition:
      "The Environment (Protection) Act, 1986 (EPA) is India's overarching umbrella environmental law enacted under Article 253 of the Constitution to protect and improve the environment and coordinate central and state authorities.",
    causes: [
      "Enacted in the wake of the 1984 Bhopal gas tragedy to close regulatory gaps across air, water, hazardous substances, and industrial safety.",
      "Grants the Central Government broad rule-making authority to set national environmental quality standards, regulate industrial locations, manage hazardous wastes, and issue binding directions including closure or stoppage orders.",
    ],
    effects: [
      "Serves as the legal parent statute for critical subordinate rules: Environment Impact Assessment (EIA) notifications, National Ambient Air Quality Standards (NAAQS), Municipal Solid Waste Management Rules, Construction & Demolition Waste Rules, and Plastic/E-waste rules.",
      "Enables targeted regional mechanisms and graded emergency response frameworks when ambient pollution reaches severe thresholds.",
    ],
    examples: [
      "India's Graded Response Action Plan (GRAP) for Delhi-NCR and national waste management regulations derive statutory backing from rules notified under the Environment (Protection) Act, 1986.",
    ],
    practicalActions: [
      "Understand that urban issues like open waste burning and unregulated construction dust are governed by specific waste and C&D rules issued under the EPA 1986.",
    ],
    sources: [
      { name: "India Code / MoEFCC", note: "The Environment (Protection) Act, 1986 and subordinate rules" },
    ],
    relatedSlugs: ["air-act-1981", "cpcb-and-spcbs", "monitoring-enforcement-public-role"],
    geminiPrompts: [
      "Why is the Environment (Protection) Act 1986 called an umbrella law?",
      "What rules and air quality standards are issued under EPA 1986?",
      "Explain how EPA 1986 helps regulate waste burning and construction dust",
    ],
  },
  {
    slug: "cpcb-and-spcbs",
    category: "environmental-laws",
    title: "Role of CPCB & State Pollution Control Boards (SPCBs)",
    subtitle: "How national standards and state-level enforcement operate together in India.",
    readTimeMinutes: 5,
    visualType: "governance-hierarchy",
    definition:
      "The Central Pollution Control Board (CPCB) is India's national statutory technical and regulatory body under the Ministry of Environment, Forest and Climate Change (MoEFCC), working alongside State Pollution Control Boards (SPCBs) and Pollution Control Committees (PCCs) in Union Territories.",
    causes: [
      "CPCB advises the Central Government, coordinates SPCBs, sets National Ambient Air Quality Standards (NAAQS), maintains the National Air Quality Index (NAQI) methodology, and operates national monitoring networks (NAMP and CAAQMS).",
      "SPCBs (such as Telangana SPCB, Maharashtra PCB, Karnataka SPCB) implement and enforce consent permissions, inspect industrial facilities, monitor state air quality, and execute regional action plans.",
    ],
    effects: [
      "Separates national scientific standardization (CPCB) from on-the-ground licensing, inspection, and enforcement (SPCBs/PCCs) across India's diverse industrial and urban geographies.",
    ],
    examples: [
      "The 0–500 CPCB NAQI scale implemented inside Vayura's calculation engine comes directly from CPCB's official National Air Quality Index methodology.",
    ],
    practicalActions: [
      "Consult your state SPCB portal or CPCB's official SAMEER/CCR platforms for physical CAAQMS station readings, while using Vayura's Open-Meteo model layer for seamless location coverage and 48-hour outlooks.",
    ],
    sources: [
      { name: "Central Pollution Control Board (CPCB)", note: "Statutory mandates under Water Act 1974 & Air Act 1981" },
    ],
    relatedSlugs: ["air-act-1981", "national-clean-air-programme", "aqi-vs-concentration"],
    geminiPrompts: [
      "What is the difference between CPCB and State Pollution Control Boards?",
      "What is the role of Telangana SPCB or Maharashtra PCB in urban air control?",
      "How does CPCB calculate the official National Air Quality Index?",
    ],
  },
  {
    slug: "national-clean-air-programme",
    category: "environmental-laws",
    title: "National Clean Air Programme (NCAP)",
    subtitle: "India's city-specific framework for multi-sector particulate reduction.",
    readTimeMinutes: 5,
    visualType: "governance-hierarchy",
    definition:
      "Launched by the Ministry of Environment, Forest and Climate Change (MoEFCC) in 2019, the National Clean Air Programme (NCAP) is a national, time-bound, city-centric strategy to curb particulate matter pollution across India's non-attainment cities.",
    causes: [
      "Recognized that urban air pollution stems from multiple overlapping sectors—road dust, transport, industry, construction, and biomass/waste burning—requiring coordinated municipal, state, and central action.",
      "Initially targeted a 20–30% reduction in PM2.5 and PM10 concentrations by 2024 against a 2017 baseline, later updated by MoEFCC toward a target of up to 40% reduction in particulate concentrations (or achieving NAAQS) by 2025–26.",
    ],
    effects: [
      "Requires participating cities to implement tailored City Action Plans covering mechanical road sweeping, green buffers, public transit expansion, C&D waste processing, and industrial fuel upgrades.",
      "Ties performance-linked central grants (including Fifteenth Finance Commission air-quality grants for Million-Plus cities) to measurable progress.",
    ],
    examples: [
      "Over 130 non-attainment and million-plus cities—including Delhi, Mumbai, Kolkata, Hyderabad, Bengaluru, Pune, and Ahmedabad—maintain NCAP-aligned action plans tracked on the PRANA portal.",
    ],
    practicalActions: [
      "Look up your city's NCAP Clean Air Action Plan via the MoEFCC PRANA portal to see local priorities—whether road dust, transport, or waste burning.",
    ],
    sources: [
      { name: "MoEFCC / CPCB", note: "National Clean Air Programme (2019) & PRANA Portal documentation" },
    ],
    relatedSlugs: ["cpcb-and-spcbs", "sustainable-urban-prevention", "pm25-and-pm10"],
    geminiPrompts: [
      "What is the National Clean Air Programme (NCAP) and how does it work?",
      "What are non-attainment cities under NCAP?",
      "How are cities like Hyderabad or Pune implementing clean air plans?",
    ],
  },
  {
    slug: "monitoring-enforcement-public-role",
    category: "environmental-laws",
    title: "Monitoring, Enforcement & Public Responsibility",
    subtitle: "Constitutional duties, continuous ground stations vs atmospheric models, and civic action.",
    readTimeMinutes: 4,
    visualType: "governance-hierarchy",
    definition:
      "Effective air governance pairs scientific monitoring and statutory enforcement with informed public participation. Article 51A(g) of the Constitution of India places a fundamental duty on every citizen to protect and improve the natural environment, while judicial interpretation of Article 21 affirms the right to a clean and healthy environment.",
    causes: [
      "Physical monitoring networks (CAAQMS continuous analyzers and NAMP manual stations) provide localized ground truth at specific station sites.",
      "Atmospheric models (such as Copernicus CAMS via Open-Meteo) provide continuous spatial coverage and multi-day forecasts where physical monitors are sparse—requiring clear labeling so modeled estimates are never mistaken for physical sensors.",
    ],
    effects: [
      "Transparent public data empowers schools, households, municipalities, and regulators to time interventions and verify emission reductions.",
    ],
    examples: [
      "Vayura demonstrates provenance transparency by explicitly labeling Copernicus CAMS outputs as atmospheric model estimates rather than physical CAAQMS station readings.",
    ],
    practicalActions: [
      "Always verify whether an air quality reading comes from a physical ground station or an atmospheric model estimate.",
      "Report illegal open garbage or leaf burning through municipal civic apps and engage constructively with local resident welfare associations.",
    ],
    sources: [
      { name: "Constitution of India", note: "Article 21 & Article 51A(g)" },
      { name: "CPCB", note: "CAAQMS & NAMP ambient monitoring guidelines" },
    ],
    relatedSlugs: ["air-act-1981", "environment-protection-act-1986", "sustainable-urban-prevention"],
    geminiPrompts: [
      "What is the difference between CAAQMS ground stations and Copernicus CAMS models?",
      "What are citizens' constitutional duties and rights regarding clean air in India?",
      "How can a neighborhood report or prevent open waste burning?",
    ],
  },
  {
    slug: "reducing-personal-exposure",
    category: "environmental-action",
    title: "Practical Ways to Reduce Air Pollution Exposure",
    subtitle: "Evidence-based timing, filtration, mask fit, and indoor hygiene choices.",
    readTimeMinutes: 5,
    visualType: "exposure-pyramid",
    definition:
      "While clean air requires systemic emission cuts, individuals and households can substantially lower personal inhaled pollutant dose during elevated AQI episodes through timing, filtration, and indoor source control.",
    causes: [
      "Ventilation timing: outdoor pollutant concentrations can swing dramatically across 24 hours due to boundary layer shifts and traffic peaks.",
      "Indoor concentration buildup: cooking aerosols, incense, and unsealed window drafts accumulate inside homes.",
    ],
    effects: [
      "Smart ventilation timing and HEPA air purification can meaningfully reduce indoor PM2.5 exposure without costly renovations.",
      "Note: houseplants offer comfort and minor aesthetic benefits, yet peer-reviewed engineering studies show realistic numbers of indoor plants do NOT replace mechanical HEPA filtration for particulate removal.",
    ],
    examples: [
      "On a 'Moderate' or 'Poor' day, shifting an outdoor run to the cleanest 48-hour forecast window and ventilating bedrooms for 20 minutes during midday mixing rather than 7 AM rush hour cuts peak exposure.",
    ],
    practicalActions: [
      "Use Vayura's 48-Hour Cleanest Window card before opening windows or exercising outdoors.",
      "Run a properly sized true-HEPA purifier (H13/H14) in bedrooms with doors closed during high-PM nights.",
      "Choose a snug N95/FFP2 respirator (no nose-bridge gaps) during severe episodes or roadside commuting.",
    ],
    sources: [
      { name: "WHO / EPA Indoor Air Guidance", note: "Filtration, source control, and respirator fit" },
      { name: "ICMR / CPCB Advisories", note: "Precautionary exposure reduction during high AQI" },
    ],
    relatedSlugs: ["indoor-outdoor-sources-dust", "pm25-and-pm10", "sustainable-urban-prevention"],
    geminiPrompts: [
      "Do indoor plants actually clean PM2.5 or is a HEPA purifier needed?",
      "What is the best time of day to open windows for fresh air?",
      "How should I protect children and older adults on a Poor AQI day?",
    ],
  },
  {
    slug: "sustainable-urban-prevention",
    category: "environmental-action",
    title: "Pollution Prevention: Transport, Waste & Community Action",
    subtitle: "Upstream actions that prevent emissions at neighborhood and city scale.",
    readTimeMinutes: 5,
    visualType: "exposure-pyramid",
    definition:
      "Pollution prevention stops pollutants from entering the air in the first place—far more effective and equitable than coping with dirty air downstream.",
    causes: [
      "Open burning of dry leaves, garden trimmings, plastics, and municipal waste releases toxic fine smoke and dioxins right at breathing height.",
      "Short solo motor trips, poorly maintained exhausts, and unpaved roadside dust multiply urban street-level emissions.",
    ],
    effects: [
      "Shifting neighborhood leaf litter from burning to composting, enforcing dust screens at construction sites, and prioritizing walking, cycling, and metro/bus transit measurably lowers hyperlocal smoke and NO₂.",
    ],
    examples: [
      "Residential societies adopting on-site leaf composting and EV/shared shuttle commuting remove local smoke spikes entirely during winter evenings.",
    ],
    practicalActions: [
      "Compost dry leaves instead of burning garden waste.",
      "Combine errands, carpool, or use public metro/bus corridors when practical.",
      "Maintain vehicle tyre pressure and emission checks (PUC), and switch off engines at long traffic signals.",
    ],
    sources: [
      { name: "CPCB / MoEFCC", note: "Solid Waste Management Rules & urban clean air best practices" },
    ],
    relatedSlugs: ["national-clean-air-programme", "indoor-outdoor-sources-dust", "reducing-personal-exposure"],
    geminiPrompts: [
      "Why is open leaf and plastic burning so harmful at neighborhood level?",
      "What community actions make the biggest impact on city air quality?",
      "How does public transit reduce both PM2.5 and NO₂ exposure?",
    ],
  },
];
