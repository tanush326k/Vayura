import type { KnowledgeArticle } from "./types";

export const KNOWLEDGE_ARTICLES_PART1: KnowledgeArticle[] = [
  {
    slug: "pm25-and-pm10",
    category: "air-pollution",
    title: "PM2.5 and PM10: Fine & Coarse Particulate Matter",
    subtitle: "Why particle diameter determines how deeply airborne matter travels into the body.",
    readTimeMinutes: 5,
    visualType: "particulate-scale",
    definition:
      "Particulate matter (PM) refers to microscopic solid particles and liquid droplets suspended in air. PM10 includes inhalable particles with aerodynamic diameters of 10 micrometers (µm) or smaller, while PM2.5 refers to fine particles 2.5 µm or smaller—roughly 20 to 30 times narrower than a single strand of human hair.",
    causes: [
      "Primary emissions: vehicle exhaust, diesel combustion, construction dust, unpaved road resuspension, biomass burning, and industrial boilers.",
      "Secondary formation: chemical reactions in the atmosphere converting sulphur dioxide (SO₂), nitrogen oxides (NOₓ), ammonia, and volatile organic compounds into fine sulphate and nitrate aerosols.",
      "Regional transport: agricultural residue burning and wind-blown mineral dust carried across hundreds of kilometers.",
    ],
    effects: [
      "PM10 tends to deposit in the upper airways, nose, and throat, causing irritation, coughing, and mucus production.",
      "PM2.5 penetrates deep into pulmonary alveoli and can cross into systemic circulation, elevating cardiovascular and respiratory risk over short- and long-term exposure.",
      "Fine particulates also scatter sunlight efficiently, reducing atmospheric visibility and driving haze.",
    ],
    examples: [
      "In northern and central Indian cities during autumn and winter, calm winds and biomass smoke frequently elevate PM2.5 above CPCB 'Satisfactory' levels (60 µg/m³ 24-hour standard).",
      "In arid western corridors and construction-heavy urban zones, coarse mineral dust frequently pushes PM10 disproportionately higher than PM2.5.",
    ],
    practicalActions: [
      "Check both PM2.5 and PM10 trajectories in the 48-hour forecast before scheduling vigorous outdoor runs.",
      "Use properly fitted N95 or FFP2 respirators when ambient fine particulates reach Poor or worse categories.",
      "Keep indoor windows sealed during rush-hour spikes and operate HEPA filtration or damp-mopping to limit dust resuspension.",
    ],
    sources: [
      { name: "Central Pollution Control Board (CPCB)", note: "Indian National Ambient Air Quality Standards (NAAQS) & NAQI framework" },
      { name: "World Health Organization (WHO)", note: "Global Air Quality Guidelines for particulate matter" },
    ],
    relatedSlugs: ["aqi-vs-concentration", "winter-smog", "indoor-outdoor-sources-dust"],
    geminiPrompts: [
      "Explain the difference between PM2.5 and PM10 simply",
      "Give me an example of PM2.5 vs PM10 patterns in Hyderabad",
      "What does elevated PM2.5 mean for daily outdoor activities?",
    ],
  },
  {
    slug: "nitrogen-dioxide",
    category: "air-pollution",
    title: "Nitrogen Dioxide (NO₂)",
    subtitle: "High-temperature combustion gas linking urban traffic corridors to secondary ozone.",
    readTimeMinutes: 4,
    visualType: "ozone-photochemistry",
    definition:
      "Nitrogen dioxide (NO₂) is a reddish-brown reactive gas belonging to the nitrogen oxides (NOₓ) family. It forms primarily when atmospheric nitrogen and oxygen react inside high-temperature combustion engines, power plants, and industrial burners.",
    causes: [
      "Internal combustion road traffic, particularly diesel commercial fleets and congested urban corridors.",
      "Thermal power generation, industrial furnaces, and backup diesel generators.",
      "Indoor unvented gas stoves and space heaters.",
    ],
    effects: [
      "Irritates the lining of airways, increasing airway inflammation and sensitivity to allergens and respiratory infections.",
      "Acts as a key chemical precursor to both ground-level ozone (O₃) and secondary nitrate PM2.5.",
      "Contributes to acid deposition and urban brown haze.",
    ],
    examples: [
      "Urban roadside corridors typically exhibit bimodal NO₂ peaks matching morning and evening commuter rush hours.",
      "During calm winter evenings, shallow boundary layers trap tailpipe NO₂ close to street level.",
    ],
    practicalActions: [
      "Choose quieter residential side streets over arterial highways when walking or cycling.",
      "Ensure kitchen exhaust hoods vent outdoors when cooking on gas burners.",
      "Avoid lingering behind idling commercial vehicles in enclosed parking or traffic bottlenecks.",
    ],
    sources: [
      { name: "CPCB India", note: "24-hour NAAQS benchmark of 80 µg/m³ for NO₂" },
      { name: "Copernicus Atmosphere Monitoring Service (CAMS)", note: "Tropospheric NO₂ chemical modeling" },
    ],
    relatedSlugs: ["ground-level-ozone", "pm25-and-pm10", "air-act-1981"],
    geminiPrompts: [
      "How does traffic NO₂ create ground-level ozone later in the day?",
      "Explain why NO₂ spikes during morning and evening rush hour",
      "Compare NO₂ exposure indoors from gas stoves vs outdoor traffic",
    ],
  },
  {
    slug: "sulphur-dioxide",
    category: "air-pollution",
    title: "Sulphur Dioxide (SO₂)",
    subtitle: "Industrial combustion tracer and driver of secondary sulphate aerosols.",
    readTimeMinutes: 4,
    visualType: "particulate-scale",
    definition:
      "Sulphur dioxide (SO₂) is a colourless, sharp-smelling gas released when fuels or ores containing sulphur—principally coal, heavy fuel oil, and sulphide metal ores—are burned or smelted.",
    causes: [
      "Coal-fired thermal power plants without flue-gas desulphurization (FGD).",
      "Metal smelting, refineries, brick kilns, and heavy industrial boilers.",
      "Natural volcanic degassing episodes.",
    ],
    effects: [
      "Rapidly constricts bronchial airways in sensitive individuals, especially people with asthma during physical exertion.",
      "Oxidizes in humid air into sulphuric acid mist and ammonium sulphate, a major component of fine PM2.5 haze.",
      "Causes acid rain, damaging soils, freshwater ecosystems, and carbonate stone heritage structures.",
    ],
    examples: [
      "Industrial clusters and thermal power belts exhibit elevated SO₂ plumes downwind of stacks, whereas strict low-sulphur automotive fuel standards (BS-VI in India) have reduced transport SO₂.",
    ],
    practicalActions: [
      "Monitor downwind air advisories if living near heavy industrial belts or coal-fired utilities.",
      "Keep windows closed and use indoor filtration during industrial plume episodes.",
    ],
    sources: [
      { name: "CPCB India", note: "NAAQS & NAQI breakpoints for SO₂" },
      { name: "MoEFCC", note: "Thermal power plant emission standards & BS-VI fuel transition" },
    ],
    relatedSlugs: ["pm25-and-pm10", "cpcb-and-spcbs", "rain-and-air-pollution"],
    geminiPrompts: [
      "How did India's shift to BS-VI fuel affect SO₂ emissions?",
      "Explain how SO₂ turns into PM2.5 sulphate particles",
      "What are the effects of SO₂ on buildings and ecosystems?",
    ],
  },
  {
    slug: "carbon-monoxide",
    category: "air-pollution",
    title: "Carbon Monoxide (CO)",
    subtitle: "Odourless product of incomplete combustion in traffic and enclosed spaces.",
    readTimeMinutes: 4,
    visualType: "exposure-pyramid",
    definition:
      "Carbon monoxide (CO) is a colourless, odourless, tasteless gas produced whenever carbon-based fuels (petrol, coal, wood, charcoal, LPG) burn without sufficient oxygen for complete conversion to CO₂.",
    causes: [
      "Idling or poorly tuned petrol vehicles in congested streets and underground garages.",
      "Indoor solid-fuel cooking (chulhas), charcoal braziers (angithi), kerosene heaters, and generator exhaust.",
      "Biomass and municipal waste smoldering.",
    ],
    effects: [
      "Binds tightly to haemoglobin in red blood cells to form carboxyhaemoglobin, reducing oxygen delivery to organs and tissues.",
      "High indoor accumulation in unventilated rooms causes headache, dizziness, confusion, and life-threatening poisoning.",
    ],
    examples: [
      "Winter indoor heating with burning coal or charcoal in sealed rooms remains a recurring non-industrial CO hazard.",
      "Note on units: on India's CPCB AQI scale, CO is measured in mg/m³ (milligrams per cubic metre) over an 8-hour window rather than µg/m³.",
    ],
    practicalActions: [
      "Never operate fuel generators, charcoal grills, or unvented heaters inside closed rooms, tents, or garages.",
      "Switch off engines rather than idling in enclosed basements or heavy traffic queues.",
      "Install certified CO alarms if using combustion heating appliances indoors.",
    ],
    sources: [
      { name: "CPCB India", note: "8-hour CO standard (2 mg/m³ Satisfactory threshold)" },
      { name: "World Health Organization", note: "Indoor Air Quality Guidelines for Carbon Monoxide" },
    ],
    relatedSlugs: ["indoor-outdoor-sources-dust", "aqi-vs-concentration", "reducing-personal-exposure"],
    geminiPrompts: [
      "Why is carbon monoxide measured in mg/m³ while PM2.5 is in µg/m³?",
      "Explain why CO is especially dangerous indoors during winter",
      "Compare carbon monoxide (CO) and carbon dioxide (CO₂)",
    ],
  },
  {
    slug: "ground-level-ozone",
    category: "air-pollution",
    title: "Ground-Level Ozone (O₃)",
    subtitle: "Why sunlight turns morning traffic emissions into afternoon oxidant pollution.",
    readTimeMinutes: 5,
    visualType: "ozone-photochemistry",
    definition:
      "Unlike protective stratospheric ozone high in the upper atmosphere that shields Earth from UV radiation, ground-level (tropospheric) ozone is a reactive secondary pollutant formed right where people breathe.",
    causes: [
      "Not emitted directly by tailpipes; instead formed when nitrogen oxides (NOₓ) and volatile organic compounds (VOCs) react in the presence of strong sunlight and heat.",
      "VOC sources include fuel evaporation, solvents, paints, chemical plants, and natural vegetation emissions during hot weather.",
    ],
    effects: [
      "Causes oxidative stress in lung tissue, chest tightness, coughing, and reduced lung function during outdoor exertion.",
      "Damages crop foliage and reduces agricultural yields for sensitive staples like wheat and rice.",
    ],
    examples: [
      "Ground-level ozone typically peaks between midday and late afternoon (12:00–17:00) on bright, hot summer or pre-monsoon days, then drops after sunset.",
      "During heatwaves in cities like Hyderabad, Delhi, or Ahmedabad, afternoon O₃ frequently spikes even when morning particulate haze looks lower.",
    ],
    practicalActions: [
      "Shift vigorous outdoor runs and cycling to early morning hours on sunny, hot days before afternoon ozone builds up.",
      "Note that standard particulate masks (N95) filter particles rather than gaseous ozone—timing and indoor shelter matter most for O₃.",
    ],
    sources: [
      { name: "CPCB India", note: "8-hour & 1-hour NAQI ozone breakpoints" },
      { name: "WMO / IGAC", note: "Tropospheric ozone photochemistry assessments" },
    ],
    relatedSlugs: ["nitrogen-dioxide", "heatwaves-urban-heat-islands", "aqi-vs-concentration"],
    geminiPrompts: [
      "Explain why ground-level ozone is harmful while stratospheric ozone is helpful",
      "Why does ozone peak in the afternoon while PM2.5 peaks at night/morning?",
      "Give me an example of summer ozone behavior in Hyderabad",
    ],
  },
  {
    slug: "indoor-outdoor-sources-dust",
    category: "air-pollution",
    title: "Indoor, Outdoor & Dust Pollution Sources",
    subtitle: "Tracing how road dust, construction, cooking, and outdoor infiltration interact.",
    readTimeMinutes: 5,
    visualType: "exposure-pyramid",
    definition:
      "Total personal air pollution exposure reflects the blend of outdoor ambient pollution infiltrating indoors and pollutants generated directly inside homes, offices, and transit corridors.",
    causes: [
      "Outdoor: vehicular exhaust, resuspended mineral road dust, open waste burning, construction excavation, and regional agricultural smoke.",
      "Indoor: cooking smoke (especially high-heat frying/charring without exhaust), incense/dhoop/agarbatti burning, mosquito coils, tobacco smoke, and volatile emissions from paints or sprays.",
    ],
    effects: [
      "Because people typically spend 70–90% of their day indoors, indoor combustion combined with outdoor infiltration drives a large fraction of cumulative inhalation.",
      "Mineral dust elevates coarse PM10 and triggers eye, nasal, and throat irritation.",
    ],
    practicalActions: [
      "Run chimney exhaust fans while cooking and minimize indoor incense or smoke when outdoor windows are closed.",
      "Use wet mopping or HEPA vacuums rather than dry sweeping so settled dust is removed instead of resuspended.",
      "Seal door gaps and time cross-ventilation strictly to cleaner forecast hours.",
    ],
    examples: [
      "Even when outdoor air looks clear after a dry spell, high-traffic roads kick up mineral silt into the breathing zone.",
    ],
    sources: [
      { name: "WHO", note: "Household air pollution & indoor exposure guidance" },
      { name: "NCAP / MoEFCC", note: "Road dust control & urban source apportionment studies" },
    ],
    relatedSlugs: ["pm25-and-pm10", "reducing-personal-exposure", "sustainable-urban-prevention"],
    geminiPrompts: [
      "How does dust pollution happen and why does wet sweeping help?",
      "What are the biggest hidden sources of indoor air pollution?",
      "How should I ventilate my home when outdoor dust is high?",
    ],
  },
  {
    slug: "aqi-vs-concentration",
    category: "air-pollution",
    title: "AQI vs. Pollutant Concentration",
    subtitle: "How raw µg/m³ readings convert into India's 0–500 CPCB Air Quality Index.",
    readTimeMinutes: 5,
    visualType: "aqi-scale-chart",
    definition:
      "Pollutant concentration is a direct physical mass measurement (such as 60 µg/m³ of PM2.5), whereas the Air Quality Index (AQI) is a standardized 0–500 scale translating multiple pollutants onto a single public health communication scale.",
    causes: [
      "Different pollutants have vastly different toxicity thresholds: 60 µg/m³ of PM2.5 corresponds to AQI 100 (Satisfactory limit), whereas 60 µg/m³ of PM10 corresponds to AQI 60.",
      "Under India's CPCB National Air Quality Index (NAQI), each pollutant's trailing 24-hour (or 8-hour for O₃ and CO) average is linearly interpolated into a sub-index. The overall AQI equals the highest single sub-index—the 'dominant pollutant'.",
    ],
    effects: [
      "Using a 'max sub-index' rule prevents cleaner pollutants from diluting the health warning of a single dangerous pollutant.",
      "However, AQI is non-linear: moving from 60 to 120 µg/m³ of PM2.5 pushes AQI from 100 (Satisfactory) to 300 (Poor/Very Poor boundary).",
    ],
    examples: [
      "On Vayura's dashboard, you see BOTH the raw modeled concentrations (in µg/m³ or mg/m³) AND the computed CPCB-scale sub-indices, while clearly marking Open-Meteo data as model-estimated rather than physical ground stations.",
    ],
    practicalActions: [
      "Always inspect which pollutant is the 'Primary Driver' rather than looking at the headline AQI number alone.",
      "Use instantaneous hourly forecasts for timing errands, and 24-hour AQI categories for broader daily planning.",
    ],
    sources: [
      { name: "CPCB", note: "'How AQI is Calculated' & NAQI Technical Report (2014–2015)" },
    ],
    relatedSlugs: ["pm25-and-pm10", "cpcb-and-spcbs", "reducing-personal-exposure"],
    geminiPrompts: [
      "Explain the difference between AQI and µg/m³ concentration simply",
      "Why does CPCB AQI require at least 3 pollutants and trailing averages?",
      "Explain why US EPA AQI and Indian CPCB AQI show different numbers for the same air",
    ],
  },
  {
    slug: "fog-mist-and-haze",
    category: "atmospheric-phenomena",
    title: "Fog, Mist, and Haze Explained",
    subtitle: "Distinguishing water-droplet condensation from dry suspended aerosol particles.",
    readTimeMinutes: 4,
    visualType: "fog-mist-haze",
    definition:
      "Fog, mist, and haze all reduce horizontal visibility, yet they differ fundamentally in composition, humidity, and visibility thresholds used by meteorological agencies such as IMD and WMO.",
    causes: [
      "Fog: microscopic liquid water droplets (or ice crystals) suspended near ground level when humid air cools to its dew point; horizontal visibility drops below 1,000 meters (1 km).",
      "Mist: suspended water droplets at high relative humidity, generally lighter than fog, keeping horizontal visibility between 1 km and 2 km (or up to 5 km depending on regional convention).",
      "Haze: dry suspended aerosols—fine dust, smoke, sulphates, and soot—scattering light in relatively drier air, giving the sky a pale brownish or milky cast.",
    ],
    effects: [
      "Pure radiation fog on a clean morning is mostly water, though in polluted cities particulate aerosols serve as condensation nuclei—creating thick 'smog' when smoke mixes into fog droplets.",
      "Haze indicates elevated particulate or aerosol loading even when relative humidity is moderate.",
    ],
    examples: [
      "Across the Indo-Gangetic Plain in December–January, intense radiative cooling turns moisture into dense morning fog (<200 m visibility), which combines with trapped urban and biomass smoke into persistent smog.",
      "In March–May before monsoon rains, low humidity combined with wind-blown dust creates dry afternoon haze.",
    ],
    practicalActions: [
      "Check both visibility/weather status AND PM2.5 concentrations on Vayura's Atmospheric Context panel to tell clean mist apart from particulate haze.",
      "Use low-beam headlights in fog and wear particulate protection when haze accompanies elevated PM2.5.",
    ],
    sources: [
      { name: "World Meteorological Organization (WMO)", note: "International Cloud & Weather Phenomena definitions" },
      { name: "India Meteorological Department (IMD)", note: "Visibility classification criteria for fog, mist, and haze" },
    ],
    relatedSlugs: ["winter-smog", "temperature-inversion", "humidity-wind-dew-visibility"],
    geminiPrompts: [
      "What is the exact difference between fog, mist, and haze?",
      "How can I tell morning mist apart from air pollution haze?",
      "Give me an example of fog vs haze in Hyderabad or Delhi",
    ],
  },
  {
    slug: "winter-smog",
    category: "atmospheric-phenomena",
    title: "Winter Smog & Seasonal Stagnation",
    subtitle: "Why identical daily emissions produce dramatically higher pollution in winter.",
    readTimeMinutes: 5,
    visualType: "inversion-diagram",
    definition:
      "Winter smog is a dense surface accumulation of fine particulates, combustion gases, and moisture-swollen aerosols formed when cold-season atmospheric stagnation prevents local and regional emissions from dispersing.",
    causes: [
      "Shallow planetary boundary layers and nocturnal temperature inversions cap vertical air mixing.",
      "Low wind speeds reduce horizontal ventilation across basins and plains.",
      "Increased winter heating, residential burning, traffic cold starts, and post-harvest regional biomass smoke add fresh particulates.",
      "High relative humidity causes hygroscopic sulphate and nitrate particles to absorb water and swell in size, intensifying light scattering and haze.",
    ],
    effects: [
      "Sustained multi-day 'Poor' to 'Severe' AQI episodes, sharply reduced visibility, and disrupted aviation, rail, and road transit.",
      "Prolonged respiratory irritation and cardiovascular strain across urban populations.",
    ],
    examples: [
      "During November–January across northern Indian cities, afternoon warming briefly lifts the mixing layer before sunset cooling traps emissions back near street level by nightfall.",
    ],
    practicalActions: [
      "Track the 48-hour forecast and boundary layer height: midday hours (often 13:00–16:00) typically offer better vertical mixing than dawn or late evening.",
      "Prioritize indoor HEPA purification and keep exterior gaps sealed overnight during winter stagnation.",
    ],
    sources: [
      { name: "CPCB / SAFAR India", note: "Winter meteorology and particulate accumulation studies" },
      { name: "Copernicus CAMS", note: "Boundary layer and aerosol optical modeling" },
    ],
    relatedSlugs: ["temperature-inversion", "fog-mist-and-haze", "humidity-wind-dew-visibility"],
    geminiPrompts: [
      "Why is winter air pollution so much worse than monsoon air quality?",
      "Explain why evening air often feels heavier in winter",
      "How does humidity make winter smog look thicker?",
    ],
  },
  {
    slug: "temperature-inversion",
    category: "atmospheric-phenomena",
    title: "Temperature Inversion & Mixing Height",
    subtitle: "How an inverted thermal lid traps urban emissions in the breathing zone.",
    readTimeMinutes: 5,
    visualType: "inversion-diagram",
    definition:
      "Normally in the troposphere, air temperature decreases with altitude, allowing warm surface air and pollutants to rise and disperse. A temperature inversion reverses this profile: a layer of warmer air sits above cooler ground-level air, acting like an invisible lid.",
    causes: [
      "Radiation inversion: on clear, calm nights, the ground radiates heat rapidly into space, chilling the lowest air layer while air a few hundred meters aloft stays warmer.",
      "Subsidence inversion: sinking air inside high-pressure weather systems warms by compression and caps lower air.",
      "Valley/basin topography: cold dense air drains downhill into valleys at night beneath warmer air aloft.",
    ],
    effects: [
      "Cool, dense air near the surface cannot buoyantly rise through the warmer layer above.",
      "Boundary layer height shrinks—sometimes below 150–300 meters—concentrating tailpipe, cooking, and industrial emissions into a thin volume of air.",
    ],
    examples: [
      "Watch the 'Boundary Layer Height' indicator in Vayura's Atmospheric Context card: shallow morning heights (<300 m) commonly align with elevated dawn PM2.5, whereas afternoon solar heating raises the boundary layer (>1,000 m) and dilutes pollutants.",
    ],
    practicalActions: [
      "Avoid early-morning outdoor workouts right after clear, calm winter nights until mid-morning sunlight erodes the nocturnal inversion.",
    ],
    sources: [
      { name: "WMO", note: "Atmospheric boundary layer meteorology fundamentals" },
      { name: "Open-Meteo / ECMWF", note: "Planetary boundary layer height (PBLH) model diagnostics" },
    ],
    relatedSlugs: ["winter-smog", "humidity-wind-dew-visibility", "fog-mist-and-haze"],
    geminiPrompts: [
      "Explain temperature inversion simply with an everyday analogy",
      "What does boundary layer height on the dashboard tell me?",
      "At what time of day does a nocturnal inversion usually break?",
    ],
  },
  {
    slug: "humidity-wind-dew-visibility",
    category: "atmospheric-phenomena",
    title: "Humidity, Wind, Dew & Atmospheric Stability",
    subtitle: "How meteorology acts as the atmosphere's ventilation engine.",
    readTimeMinutes: 4,
    visualType: "fog-mist-haze",
    definition:
      "Atmospheric stability describes whether air parcels resist vertical motion (stable air traps pollutants) or mix freely (unstable air disperses them). Together with wind speed and relative humidity, stability governs how fast emissions clear.",
    causes: [
      "Wind speed drives horizontal transport and mechanical turbulence; wind speeds below ~5 km/h frequently allow local urban plumes to stagnate.",
      "Relative humidity (RH) measures water vapour saturation; when air cools overnight to its dew point temperature, excess vapour condenses on surfaces as dew or in air as mist/fog.",
      "High RH causes soluble aerosol salts to swell, doubling light scattering and haze even without adding new emissions.",
    ],
    effects: [
      "Strong, turbulent winds and unstable afternoon air rapidly dilute surface concentrations (unless carrying upwind dust).",
      "Calm, humid, stable nights foster dew, radiation fog, and trapped surface particulates.",
    ],
    examples: [
      "Coastal cities like Mumbai or Chennai benefit from daytime sea breezes that ventilate urban air, whereas inland plateaus with calm winter nights experience sharper nocturnal accumulation.",
    ],
    practicalActions: [
      "Pair AQI readings with Wind Speed and Boundary Layer Height on the Vayura dashboard before deciding when to open windows.",
    ],
    sources: [
      { name: "IMD / WMO", note: "Surface meteorology, dew point, and atmospheric stability" },
    ],
    relatedSlugs: ["temperature-inversion", "fog-mist-and-haze", "rain-and-air-pollution"],
    geminiPrompts: [
      "How does high humidity affect particulate air pollution?",
      "Why does calm wind matter even if emissions stay the same?",
      "Explain dew point and why mist forms at dawn",
    ],
  },
  {
    slug: "rain-and-air-pollution",
    category: "atmospheric-phenomena",
    title: "Rain & Air Pollution: How Washout Works",
    subtitle: "Why rain scrubs coarse dust effectively while ultrafine smoke can rebound.",
    readTimeMinutes: 4,
    visualType: "particulate-scale",
    definition:
      "Precipitation cleans the atmosphere through 'wet deposition'—raindrops and cloud droplets intercept suspended particles and soluble gases and carry them down to Earth's surface.",
    causes: [
      "Below-cloud scavenging (washout): falling raindrops collide with and capture coarse particles (PM10, road dust, pollen).",
      "In-cloud scavenging (rainout): aerosol particles act as cloud condensation nuclei inside storm clouds before falling as rain.",
      "Gas dissolution: water-soluble gases like SO₂ and ammonia dissolve partially into raindrops.",
    ],
    effects: [
      "Steady rain rapidly drops PM10 and resuspended dust and clears atmospheric haze.",
      "Very fine PM2.5 particles (0.1–1 µm) slip around falling drops along air streamlines, so brief light drizzle leaves some fine smoke suspended.",
      "Once dry weather returns and winds drop, emissions resume unless underlying sources are reduced.",
    ],
    examples: [
      "India's southwest monsoon consistently brings the cleanest nationwide air-quality months due to combined rain scavenging and strong marine winds.",
    ],
    practicalActions: [
      "Take advantage of post-rain clear windows for fresh home cross-ventilation while checking hourly pollutant recovery afterward.",
    ],
    sources: [
      { name: "WMO", note: "Atmospheric scavenging and wet deposition physics" },
    ],
    relatedSlugs: ["monsoons-atmospheric-circulation", "pm25-and-pm10", "humidity-wind-dew-visibility"],
    geminiPrompts: [
      "Why does heavy rain clear dust faster than fine smoke?",
      "How long does cleaner air usually last after rainfall?",
      "Explain wet deposition in simple terms",
    ],
  },
];
