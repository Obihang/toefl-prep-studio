/**
 * Brand-New Curated Coach & Marathon Bank (Zero Overlap with Exam Mode!)
 * Isolated exclusively for `mode === 'coach'` practice.
 * Features extended marathon volume and rich interactive coaching metadata across all 12 TOEFL task types.
 */

export const COACH_CURATED_BANK: Record<string, any[]> = {
  'complete-words': [
    {
      id: 'coach_cw_001',
      taskType: 'complete-words',
      mode: 'coach',
      coachMode: true,
      title: 'Deep-Sea Hydrothermal Chemosynthesis & Extremophile Ecology',
      level: 'advanced',
      difficulty: 'advanced',
      topic: 'science-tech',
      text: 'Along abyssal mid-ocean ridges where sunlight never penetrates, superheated mineral-rich fluids erupt from tectonic fissures to form hydrothermal chimneys. Rather th[an] relying o[n] solar radia[tion] to synth[esize] organic comp[ounds], specialized microor[ganisms] known a[s] chemoautotrophs har[ness] chemical ene[rgy] by oxid[izing] dissolved hydr[ogen] sulfide a[nd] volcanic met[hane]. These pri[mary] producers esta[blish] dense, self-su[staining] biological commu[nities] that thr[ive] under crus[hing] hydrostatic pre[ssure] and st[eep] thermal grad[ients]. Symbiotic gi[ant] tube wo[rms], blind ve[nt] shrimp, a[nd] bivalve mol[lusks] depend enti[rely] upon intracellu[lar] bacteria housed within their specialized gill tissues to convert toxic volcanic emissions into vital nutritional carbohydrates. Consequently, these isolated abyssal ecosystems demonstrate that complex marine life can flourish independently of surface photosynthesis.',
      totalBlanks: 25,
      explanation:
        'Marathon C-Test (25 blanks): Tests academic morphology and collocations in deep-sea marine biology and biochemistry.',
    },
    {
      id: 'coach_cw_002',
      taskType: 'complete-words',
      mode: 'coach',
      coachMode: true,
      title: 'Algorithmic Price Discrimination & Behavioral Market Dynamics',
      level: 'upper-intermediate',
      difficulty: 'upper-intermediate',
      topic: 'business-economics',
      text: 'Contemporary digital marketplaces increasingly deploy predictive machine-learning algorithms to adjust retail prices dynamically in real time. By contin[uously] analyzing brow[sing] histories, geogr[aphic] locations, a[nd] device charact[eristics], automated pri[cing] engines est[imate] each cons[umer] willingness t[o] pay wi[th] remarkable prec[ision]. Economists obs[erve] that person[alized] tariffs c[an] expand mar[ket] access f[or] price-sensitive buy[ers] while extra[cting] maximum sur[plus] from affl[uent] shoppers. How[ever], regulatory agen[cies] caution th[at] opaque algor[ithmic] coordination am[ong] competing platforms may tacitly stabilize supra-competitive prices without explicit human collusion. Consequently, antitrust scholars increasingly advocate algorithmic auditing frameworks to safeguard consumer welfare in digital markets.',
      totalBlanks: 25,
      explanation:
        'Marathon C-Test (25 blanks): Focuses on microeconomic terminology, regulatory policy, and algorithmic commerce.',
    },
    {
      id: 'coach_cw_003',
      taskType: 'complete-words',
      mode: 'coach',
      coachMode: true,
      title: 'Mycorrhizal Fungal Networks & Boreal Forest Carbon Sequestration',
      level: 'intermediate',
      difficulty: 'intermediate',
      topic: 'environment',
      text: 'Beneath the floor of boreal and temperate forests lies a vast subterranean web of symbiotic fungal threads called mycelia. These micro[scopic] filaments wr[ap] around tr[ee] root ti[ps], significantly expa[nding] the sur[face] area avai[lable] for abso[rbing] phosphorus, nitr[ogen], and tr[ace] minerals fr[om] nutrient-poor so[ils]. In exch[ange] for th[ese] essential min[eral] nutrients, ho[st] trees tran[sfer] photosynthetic sug[ars] down in[to] the fun[gal] network, loc[king] substantial quant[ities] of atmos[pheric] carbon de[ep] within subter[ranean] mineral horizons. Recent ecological studies demonstrate that intact fungal networks also transport chemical warning signals between neighboring trees during insect outbreaks.',
      totalBlanks: 25,
      explanation:
        'Marathon C-Test (25 blanks): Covers forest ecology, symbiotic nutrient exchange, and carbon sequestration.',
    },
  ],

  'reading-academic': [
    {
      id: 'coach_ra_001',
      taskType: 'reading-academic',
      mode: 'coach',
      coachMode: true,
      title: 'Antikythera Mechanism & Hellenistic Astronomical Computing',
      level: 'advanced',
      difficulty: 'advanced',
      topic: 'arts-humanities',
      passage:
        'Recovered in 1901 from a Roman-era shipwreck off the Greek island of Antikythera, a corroded lump of bronze gears fundamentally overturned historians assumptions about ancient technological capability. Known as the Antikythera mechanism, this shoebox-sized instrument was constructed during the late second or early first century BCE, likely within an astronomical workshop connected to the scholarly traditions of Rhodes or Syracuse. For decades after its discovery, marine encrustations obscured its internal complexity, leading early antiquarians to misclassify it as a simple navigational astrolabe.\n\nOnly with the application of high-resolution three-dimensional X-ray computed tomography in the early twenty-first century did researchers decipher the mechanism full kinematic architecture. Inside its wooden frame, at least thirty interlocking bronze gear wheels featuring minuscule triangular teeth transmitted motion from a single hand-turned side knob to multiple concentric dials on the front and back faces. The front dial tracked the apparent motion of the Sun and Moon through the tropical zodiac while simultaneously compensating for the Moon elliptical orbital velocity—a phenomenon known to Babylonian and Greek astronomers as the first lunar anomaly. To model this variable speed mechanically, the designer ingeniously mounted two eccentric pin-and-slot gears that accelerated and decelerated rotational angular velocity in accordance with Hipparchus lunar theory.\n\nMeanwhile, the rear dials operated as a sophisticated predictive calendar and eclipse calculator. The upper spiral dial displayed the nineteen-year Metonic cycle, which harmonizes solar years with lunar synodic months to regulate civic and religious festivals, alongside a subsidiary quadrennial dial marking the panhellenic athletic games, including the Olympiad. The lower rear spiral encoded the 223-month Saros eclipse cycle, inscribed with tiny Greek glyphs indicating whether a predicted lunar or solar eclipse would occur, its approximate hour, and its directional shadow characteristics.\n\nWhy such sophisticated geared computation vanished from the Mediterranean archaeological record for over a millennium remains a subject of intense historiographical debate. Some scholars attribute the hiatus to the socioeconomic collapse of Hellenistic patronage networks following Roman annexation, whereas others argue that the bespoke craftsmanship required to hand-cut epicyclic bronze gearing was restricted to a tiny elite of mathematical instrument makers whose tacit knowledge was lost before it could be institutionalized.',
      questions: [
        {
          q: 'According to paragraph 1, why did early scholars fail to recognize the true sophistication of the Antikythera mechanism?',
          options: [
            'Heavy sea-floor mineral deposits concealed its intricate internal gearwork.',
            'Ancient historical texts from Rhodes explicitly described the device as a standard astrolabe.',
            'The wooden casing had completely disintegrated before marine archaeologists reached the wreck.',
            'Roman salvagers had removed the primary bronze dials prior to the shipwreck.',
          ],
          answer: 0,
          questionType: 'Factual Detail',
          hint: 'Paragraph 1 Clues: Look at the final sentence of Paragraph 1 ("marine encrustations obscured its internal complexity, leading early antiquarians to misclassify it..."). Factual questions require matching an explicit cause-and-effect statement in the text.',
          why: 'Option A is correct because paragraph 1 states that marine encrustations obscured its internal complexity, causing early antiquarians to misclassify it as a simple astrolabe.',
        },
        {
          q: 'The word "minuscule" in paragraph 2 is closest in meaning to',
          options: [
            'extremely tiny',
            'irregularly spaced',
            'mathematically precise',
            'heavily corroded',
          ],
          answer: 0,
          questionType: 'Vocabulary in Context',
          hint: 'Paragraph 2 Clues: Locate "thirty interlocking bronze gear wheels featuring minuscule triangular teeth" inside a "shoebox-sized instrument." Substitute each option to see which fits thirty gears packed into a small box.',
          why: 'Option A ("extremely tiny") is correct because "minuscule" describes the very small triangular teeth on thirty gears fitted inside a shoebox-sized casing.',
        },
        {
          q: 'According to paragraph 2, how did the mechanism replicate the variable orbital speed of the Moon?',
          options: [
            'By utilizing off-center pin-and-slot gears that varied the rotational speed.',
            'By requiring the operator to turn the side crank at different speeds during each season.',
            'By separating the solar zodiac pointer from the central bronze drive shaft.',
            'By using spiral tracks on the front face rather than circular gear wheels.',
          ],
          answer: 0,
          questionType: 'Factual Detail',
          hint: 'Paragraph 2 Clues: Scan the final sentence of Paragraph 2 for "To model this variable speed mechanically, the designer ingeniously mounted two eccentric pin-and-slot gears..."',
          why: 'Option A is correct because paragraph 2 explicitly states that the designer mounted two eccentric pin-and-slot gears that accelerated and decelerated rotational angular velocity.',
        },
        {
          q: 'All of the following functions were displayed on the rear dials of the Antikythera mechanism EXCEPT:',
          options: [
            'The orbital positions of the five classical planets known in antiquity',
            'The nineteen-year cycle aligning solar years with lunar months',
            'The four-year schedule of major Greek athletic festivals',
            'The 223-month Saros cycle used to forecast solar and lunar eclipses',
          ],
          answer: 0,
          questionType: 'Negative Factual (EXCEPT/NOT)',
          hint: 'Paragraph 3 Clues: Negative Factual questions ask which detail is NOT in the text. Check Paragraph 3: Metonic 19-year cycle, quadrennial athletic games (Olympiad), and 223-month Saros eclipse cycle are all listed on the rear dials; planetary orbits are not.',
          why: 'Option A is correct because paragraph 3 mentions the 19-year Metonic cycle, the quadrennial athletic games dial, and the 223-month Saros eclipse cycle on the rear dials, but never mentions planetary orbital pointers.',
        },
        {
          q: 'Why does the author mention "the panhellenic athletic games, including the Olympiad" in paragraph 3?',
          options: [
            'To illustrate that the instrument served cultural and civic timekeeping purposes in addition to astronomical calculations',
            'To prove that the device was originally commissioned by athletic organizers in Olympia rather than astronomers in Rhodes',
            'To contrast the accuracy of four-year solar calendars with the inaccuracy of lunar eclipse cycles',
            'To explain why the glyphs on the rear spiral were written in vernacular Greek rather than Babylonian cuneiform',
          ],
          answer: 0,
          questionType: 'Rhetorical Purpose',
          hint: 'Paragraph 3 Clues: Look at the sentence connecting "regulate civic and religious festivals, alongside a subsidiary quadrennial dial marking the panhellenic athletic games." Rhetorical Purpose questions ask WHY the author included an example.',
          why: 'Option A is correct because mentioning the Olympiad demonstrates how the mechanism regulated civic and cultural calendars alongside pure astronomy.',
        },
        {
          q: 'What can be inferred from paragraph 3 about the astronomical knowledge encoded in the Antikythera mechanism?',
          options: [
            'Hellenistic instrument makers integrated long-term observational cycles originally developed in Mesopotamian astronomy.',
            'Greek astronomers could predict the exact minute of a solar eclipse anywhere on Earth without geometric margin of error.',
            'The Metonic cycle was used exclusively by mariners to calculate ocean tides around Mediterranean islands.',
            'The Saros dial required complete recalibration after every single lunar month.',
          ],
          answer: 0,
          questionType: 'Inference',
          hint: 'Paragraphs 2 & 3 Clues: Paragraph 2 notes the lunar anomaly was "known to Babylonian and Greek astronomers," and Paragraph 3 describes the 19-year and 223-month Saros cycles. Combine these facts to make a strictly supported inference.',
          why: 'Option A is correct because paragraphs 2 and 3 show that Greek designers mechanically encoded multi-decade astronomical cycles and anomalies known to Babylonian and Hellenistic astronomers.',
        },
        {
          q: 'How does the final sentence of paragraph 4 relate to the preceding sentence in that paragraph?',
          options: [
            'It contrasts two competing historical explanations for why complex geared devices disappeared after the Hellenistic era.',
            'It refutes the claim that the Roman annexation had any political impact on Greek Mediterranean islands.',
            'It provides archaeological evidence that medieval European clockmakers copied the Antikythera mechanism directly.',
            'It summarizes the X-ray tomography techniques used to date the bronze gears.',
          ],
          answer: 0,
          questionType: 'Rhetorical Purpose',
          hint: 'Paragraph 4 Clues: Sentence 1 poses a puzzle ("Why such sophisticated geared computation vanished... remains a subject of intense historiographical debate"). Sentence 2 presents "Some scholars attribute... whereas others argue..."',
          why: 'Option A is correct because sentence 1 introduces the historiographical debate over the technology disappearance, and sentence 2 contrasts two scholarly hypotheses (loss of patronage vs. loss of specialized tacit craftsmanship).',
        },
        {
          q: 'Which of the following best expresses the essential main idea of the passage as a whole?',
          options: [
            'Modern imaging of the Antikythera mechanism revealed an unexpectedly advanced Hellenistic geared computer that modeled astronomical and civic cycles centuries before medieval mechanical clocks.',
            'Early twentieth-century marine archaeologists damaged the Antikythera mechanism by attempting to remove sea-floor encrustations without X-ray equipment.',
            'Hipparchus theory of lunar orbital velocity was the sole scientific breakthrough achieved by astronomers on the island of Rhodes.',
            'Roman maritime trade networks relied on bronze astrolabes to navigate between Syracuse and the Aegean Sea.',
          ],
          answer: 0,
          questionType: 'Factual Detail',
          hint: 'Whole-Passage Synthesis: Eliminate options that focus on minor single-paragraph details (like astrolabes or Hipparchus alone) and choose the option that synthesizes the discovery, 3D X-ray findings, astronomical/civic functions, and historical significance.',
          why: 'Option A is correct because it synthesizes the entire passage: the 1901 discovery, the 3D X-ray tomography breakthrough, the complex front/rear astronomical and calendar dials, and its unique place in technological history.',
        },
      ],
    },
    {
      id: 'coach_ra_002',
      taskType: 'reading-academic',
      mode: 'coach',
      coachMode: true,
      title: 'Pleistocene Megafaunal Extinctions: Overkill vs. Youngest Dryas Climate Shifts',
      level: 'upper-intermediate',
      difficulty: 'upper-intermediate',
      topic: 'science-tech',
      passage:
        'Between 50,000 and 10,000 years ago, terrestrial ecosystems across Eurasia, Australia, and the Americas experienced a profound loss of large-bodied vertebrates, an event paleoecologists term the Late Quaternary megafaunal extinction. Mammoths, giant ground sloths, glyptodonts, and saber-toothed cats vanished selectively, whereas smaller mammals, amphibians, and reptiles suffered comparatively negligible species loss. Because this size-biased extinction coincided with both the global dispersal of anatomically modern humans and abrupt glacial-interglacial climatic oscillations, paleobiologists have long debated whether anthropogenic hunting or environmental upheaval served as the primary driver.\n\nProponents of the prehistoric "overkill hypothesis," first formalized by geoscientist Paul Martin in the 1960s, emphasize the striking chronological correlation between human colonization of naive landmasses and rapid megafaunal collapse. When Paleoindian hunters entered North and South America roughly 13,500 years ago, herbivorous megafauna had evolved in the absence of hominid predators and consequently lacked behavioral defenses against coordinated projectile hunting. Because large mammals exhibit slow life-history traits—including protracted gestation periods, small litter sizes, and delayed sexual maturity—even modest annual harvesting rates by small hunter-gatherer bands could push populations below replacement thresholds within a few centuries.\n\nConversely, advocates of climatic causation point to high-resolution ice-core records from Greenland showing that the terminal Pleistocene was punctuated by extreme thermal instability, most notably the Bolling-Allerod warming and the subsequent Younger Dryas cold reversal around 12,900 years ago. These rapid shifts reorganized continental vegetation zones, transforming productive, mosaic "mammoth steppes" composed of nutrient-dense grasses and forbs into waterlogged tundra and coniferous boreal forests dominated by chemically defended woody plants. According to climate models, nutritional stress fragmented megafaunal ranges into isolated refugia, rendering small subpopulations vulnerable to inbreeding and stochastic local die-offs.\n\nIncreasingly, contemporary quaternary researchers reject single-cause explanations in favor of a synergistic "press-pulse" framework. Under this synthesis, rapid habitat restructuring acted as an ecological "press" that reduced carrying capacity and fractured herd connectivity, while human predation delivered the decisive "pulse" that prevented recovery during interstadial transitions—explaining why megafauna survived numerous earlier Pleistocene glacial cycles only to perish when climate change and human expansion converged.',
      questions: [
        {
          q: 'According to paragraph 1, what distinctive pattern characterized the Late Quaternary extinction event?',
          options: [
            'Large terrestrial vertebrates disappeared at much higher rates than smaller animal species.',
            'Marine invertebrates and amphibians suffered the earliest and most severe population declines.',
            'Extinctions were restricted exclusively to islands in the Southern Hemisphere.',
            'Carnivorous predators survived unscathed while all herbivorous species went extinct.',
          ],
          answer: 0,
          questionType: 'Factual Detail',
          hint: 'Paragraph 1 Clues: Look at Sentence 2 ("Mammoths, giant ground sloths... vanished selectively, whereas smaller mammals, amphibians, and reptiles suffered comparatively negligible species loss").',
          why: 'Option A is correct because paragraph 1 highlights that the extinction was "size-biased," selectively eliminating large-bodied vertebrates while sparing smaller species.',
        },
        {
          q: 'According to paragraph 2, why were large Pleistocene mammals biologically vulnerable to even low levels of human hunting?',
          options: [
            'Their slow reproductive cycles prevented populations from rebounding quickly from hunting losses.',
            'They relied on a single species of tundra grass that humans burned to clear camp sites.',
            'They migrated in solitary pairs rather than protective multi-generational herds.',
            'Their immune systems were susceptible to bacterial pathogens carried by domesticated dogs.',
          ],
          answer: 0,
          questionType: 'Factual Detail',
          hint: 'Paragraph 2 Clues: Check the final sentence of Paragraph 2 ("Because large mammals exhibit slow life-history traits—including protracted gestation periods, small litter sizes, and delayed sexual maturity...").',
          why: 'Option A is correct because paragraph 2 explains that slow life-history traits (long gestation, small litters, late maturity) meant even modest harvesting pushed populations below replacement levels.',
        },
        {
          q: 'The word "protracted" in paragraph 2 is closest in meaning to',
          options: [
            'prolonged',
            'unpredictable',
            'seasonal',
            'hazardous',
          ],
          answer: 0,
          questionType: 'Vocabulary in Context',
          hint: 'Paragraph 2 Clues: "slow life-history traits—including protracted gestation periods, small litter sizes, and delayed sexual maturity." Since the traits are "slow" and "delayed," "protracted" must mean lasting a long time ("prolonged").',
          why: 'Option A ("prolonged") is correct because "protracted gestation periods" refers to lengthy pregnancy durations in large mammals.',
        },
        {
          q: 'According to paragraph 3, how did terminal Pleistocene climate shifts harm herbivorous megafauna?',
          options: [
            'Nutrient-rich steppe grasslands were replaced by wet tundra and woody forests with less palatable vegetation.',
            'Continental glaciers expanded southward until they covered the entirety of North and South America.',
            'Prolonged droughts dried up all freshwater rivers across the Eurasian landmass.',
            'Rising sea levels flooded the interior mountain ranges where giant ground sloths nested.',
          ],
          answer: 0,
          questionType: 'Factual Detail',
          hint: 'Paragraph 3 Clues: Look at Sentence 2 of Paragraph 3 ("transforming productive, mosaic mammoth steppes... into waterlogged tundra and coniferous boreal forests dominated by chemically defended woody plants").',
          why: 'Option A is correct because paragraph 3 states that climate shifts replaced nutrient-dense mammoth steppes with waterlogged tundra and chemically defended coniferous forests.',
        },
        {
          q: 'All of the following are mentioned in paragraph 3 as consequences of Pleistocene vegetation reorganization EXCEPT:',
          options: [
            'An immediate increase in the body size of surviving mammoth herds',
            'Nutritional stress among large grazing herbivores',
            'The fragmentation of megafaunal habitats into isolated pockets',
            'Heightened vulnerability of small populations to genetic inbreeding',
          ],
          answer: 0,
          questionType: 'Negative Factual (EXCEPT/NOT)',
          hint: 'Paragraph 3 Clues: Check the last sentence of Paragraph 3: "nutritional stress fragmented megafaunal ranges into isolated refugia, rendering small subpopulations vulnerable to inbreeding..." Which option contradicts or is absent from this list?',
          why: 'Option A is correct because paragraph 3 mentions nutritional stress, fragmented ranges (refugia), and inbreeding, but never mentions an increase in mammoth body size.',
        },
        {
          q: 'Why does the author mention that "megafauna survived numerous earlier Pleistocene glacial cycles" in paragraph 4?',
          options: [
            'To show why climate change alone is insufficient to explain why the extinctions occurred specifically at the end of the Pleistocene',
            'To argue that the Younger Dryas cold reversal was milder than previous glacial periods',
            'To demonstrate that Greenland ice-core records are unreliable for dating ancient vegetation changes',
            'To prove that Paleoindian hunters arrived in the Americas millions of years earlier than previously thought',
          ],
          answer: 0,
          questionType: 'Rhetorical Purpose',
          hint: 'Paragraph 4 Clues: Read the final clause of Paragraph 4 ("explaining why megafauna survived numerous earlier Pleistocene glacial cycles only to perish when climate change and human expansion converged").',
          why: 'Option A is correct because the survival of megafauna through previous glacial cycles demonstrates that climate fluctuations alone did not cause extinction until combined with human arrival.',
        },
        {
          q: 'What can be inferred from paragraph 4 about the "press-pulse" framework?',
          options: [
            'Neither climatic habitat loss nor human hunting would have been as destructive in isolation as they were in combination.',
            'Human hunting occurred thousands of years before any climatic warming began in the Northern Hemisphere.',
            'Climatic shifts affected only carnivorous predators while human hunters targeted only small reptiles.',
            'Paul Martin 1960s overkill model is now accepted without modification by all quaternary paleoecologists.',
          ],
          answer: 0,
          questionType: 'Inference',
          hint: 'Paragraph 4 Clues: Notice the word "synergistic" and how habitat restructuring ("press") reduced carrying capacity while human predation ("pulse") prevented recovery.',
          why: 'Option A is correct because the synergistic press-pulse model holds that climate stress weakened and fragmented populations while human hunting prevented recovery.',
        },
        {
          q: 'In paragraph 4, what is the relationship between the ecological "press" and the anthropogenic "pulse"?',
          options: [
            'Long-term environmental habitat degradation weakened megafaunal populations so that acute human hunting prevented their demographic recovery.',
            'Sudden volcanic eruptions wiped out vegetation before human agriculturalists replanted the boreal forests.',
            'Human hunters intentionally altered continental climate patterns by overhunting keystone predators.',
            'Short-term cold snaps froze megafaunal herds instantaneously before humans scavenged their remains.',
          ],
          answer: 0,
          questionType: 'Rhetorical Purpose',
          hint: 'Paragraph 4 Clues: Match "press" = habitat restructuring reducing carrying capacity, and "pulse" = human predation preventing recovery.',
          why: 'Option A is correct because paragraph 4 defines the "press" as chronic habitat restructuring and the "pulse" as acute human predation that blocked population recovery.',
        },
      ],
    },
  ],

  'daily-life': [
    {
      id: 'coach_dl_001',
      taskType: 'daily-life',
      mode: 'coach',
      coachMode: true,
      title: 'University Makerspace & 3D Fabrication Lab Policy Update',
      formatType: 'notice',
      level: 'intermediate',
      difficulty: 'intermediate',
      topic: 'campus-life',
      context: 'Read the following official policy bulletin posted on the Engineering Student Portal.',
      contentText:
        ' KENSINGTON UNIVERSITY — COLLEGE OF ENGINEERING\nMAKERSPACE & RAPID PROTOTYPING LAB (ROOM 104B) — SPRING SEMESTER PROTOCOL\n\nEffective February 1, all undergraduate and graduate students wishing to operate the selective-laser-sintering (SLS) nylon printers or the five-axis CNC milling machines must complete the Tier-2 Safety Certification module. Previously, completion of the introductory freshman shop orientation was sufficient for unsupervised access; however, three costly spindle collisions last semester necessitated stricter credentialing.\n\nTIER-2 CERTIFICATION & RESERVATION SCHEDULE:\n• Online Hazard Module: Available 24/7 on Canvas (minimum passing score: 90%).\n• In-Person Machine Checkoff: Offered Tuesdays (2:00 PM – 4:30 PM) and Thursdays (10:00 AM – 12:30 PM) with Lab Supervisor Marcus Vance.\n• Peak-Hour Machine Booking Cap: Maximum 4 hours per student per week between 9:00 AM and 5:00 PM, Monday through Friday.\n• Off-Peak Overnight Prints: Jobs exceeding 4 hours must be queued after 5:30 PM and retrieved by 8:30 AM the following morning.\n\nMATERIAL FEES & PENALTIES:\nStandard PLA filament remains complimentary for registered capstone design teams (up to 1.5 kg per team per month). Specialty carbon-fiber resin and sintered nylon powder are billed at $0.18 per gram directly to your student bursar account. Please note that finished prototypes left on build plates for more than 45 minutes after job completion will be moved to the unclaimed bin, and repeat offenders will have their reservation privileges suspended for ten business days.',
      questions: [
        {
          q: 'What is the primary purpose of this policy bulletin?',
          options: [
            'To announce new certification requirements, booking limits, and material rules for advanced lab equipment',
            'To invite freshman engineering students to apply for paid supervisor positions in Room 104B',
            'To explain why the College of Engineering is permanently closing the 3D printing facility in February',
            'To compare the mechanical strength of PLA filament with selective-laser-sintering nylon powder',
          ],
          answer: 0,
          questionType: 'main_purpose',
          hint: 'Main Purpose Strategy: Check the document header ("SPRING SEMESTER PROTOCOL") and the three section headings (Certification, Schedule, Material Fees). Choose the option that covers the whole policy update.',
          why: 'Option A is correct because the notice outlines new Tier-2 safety certification requirements, reservation caps, and material billing rules for the makerspace.',
        },
        {
          q: 'Why did the university tighten access rules for the SLS nylon printers and CNC milling machines?',
          options: [
            'Equipment was damaged in multiple accidents during the previous semester.',
            'The fire marshal reduced the maximum occupancy of Room 104B.',
            'A shortage of nylon powder delayed graduate thesis projects.',
            'Lab Supervisor Marcus Vance reduced his weekly office hours.',
          ],
          answer: 0,
          questionType: 'factual_detail',
          hint: 'Paragraph 1 Clue: Scan the final sentence of the opening paragraph for "however, three costly spindle collisions last semester necessitated stricter credentialing."',
          why: 'Option A is correct because paragraph 1 explicitly states that three costly spindle collisions last semester necessitated stricter credentialing.',
        },
        {
          q: 'According to the schedule, when should a student start a 3D print job that will take six hours to complete?',
          options: [
            'After 5:30 PM as an overnight print job',
            'Between 9:00 AM and 1:00 PM on Mondays',
            'During the Tuesday afternoon in-person checkoff session',
            'Before 8:30 AM on Thursday mornings',
          ],
          answer: 0,
          questionType: 'factual_detail',
          hint: 'Bullet Table Clue: Look at the 3rd and 4th bullet points under "TIER-2 CERTIFICATION & RESERVATION SCHEDULE" ("Jobs exceeding 4 hours must be queued after 5:30 PM...").',
          why: 'Option A is correct because the bulleted schedule states that jobs exceeding 4 hours must be queued after 5:30 PM and retrieved by 8:30 AM the next morning.',
        },
        {
          q: 'What can be inferred about a registered capstone design team that uses 1.2 kg of standard PLA filament in March?',
          options: [
            'The team will not be charged a material fee for that filament.',
            'The team must pay $0.18 per gram through their student bursar accounts.',
            'The team will lose its machine reservation privileges for ten business days.',
            'The team is exempt from completing the online Canvas hazard module.',
          ],
          answer: 0,
          questionType: 'inference',
          hint: 'Material Fees Clue: Check the first sentence under "MATERIAL FEES & PENALTIES" ("Standard PLA filament remains complimentary for registered capstone design teams (up to 1.5 kg per team per month)"). Compare 1.2 kg to 1.5 kg.',
          why: 'Option A is correct because standard PLA filament is complimentary (free) for registered capstone design teams up to 1.5 kg per month, and 1.2 kg is within that free allowance.',
        },
      ],
    },
    {
      id: 'coach_dl_002',
      taskType: 'daily-life',
      mode: 'coach',
      coachMode: true,
      title: 'Interdepartmental Grant Reconciliation & Travel Reimbursement Thread',
      formatType: 'email',
      level: 'upper-intermediate',
      difficulty: 'upper-intermediate',
      topic: 'business-economics',
      context: 'Read the following email exchange between a graduate research assistant and the Department Grants Administrator.',
      contentText:
        'From: Clara Lin <c.lin@crestview.edu>\nTo: Grants Administration <grants-office@crestview.edu>\nDate: October 14, 11:15 AM\nSubject: Reimbursement Hold — Montreal Paleoclimate Symposium (Grant #NSF-8841)\n\nDear Grants Team,\nI submitted my travel expense report last Wednesday for the Paleoclimate Symposium in Montreal ($640 for conference registration and $410 for four nights at the convention hotel), but the portal shows my reimbursement is still "Pending Compliance Review." Because my credit card billing cycle closes this Friday, I was hoping to find out what is holding up the disbursement.\n\nBest regards,\nClara Lin\n---\nFrom: Arthur Pendelton <a.pendelton@crestview.edu>\nTo: Clara Lin <c.lin@crestview.edu>\nDate: October 14, 1:40 PM\nSubject: RE: Reimbursement Hold — Montreal Paleoclimate Symposium (Grant #NSF-8841)\n\nHi Clara,\nI pulled up your voucher (#V-902). Your conference registration receipt is completely fine, and I have gone ahead and released the $640 portion for immediate direct deposit so you can cover most of your statement before Friday.\n\nThe snag is with the $410 lodging claim. Under updated federal grant auditing rules, we cannot reimburse a bundled hotel summary that lumps nightly room rates together with incidentals or room-service meals. You will need to request an itemized folio from the Montreal hotel showing the exact nightly room rate and municipal occupancy tax on separate lines. Once you upload that PDF to the portal and get Dr. Vance digital sign-off, we can cut the remaining check in the next Tuesday batch.',
      questions: [
        {
          q: 'Why did Clara Lin contact the Grants Administration office?',
          options: [
            'To inquire why her conference travel reimbursement had not been approved yet',
            'To request permission to switch her funding source from Grant #NSF-8841 to a departmental fellowship',
            'To cancel her hotel reservation in Montreal due to a scheduling conflict',
            'To dispute a late fee charged by her university bursar account',
          ],
          answer: 0,
          questionType: 'main_purpose',
          hint: 'First Email Clue: Look at the final sentence of Clara email ("I was hoping to find out what is holding up the disbursement").',
          why: 'Option A is correct because Clara wrote to find out why her submitted travel expense report was stuck in "Pending Compliance Review."',
        },
        {
          q: 'In the second email, the phrase "The snag is with" is closest in meaning to',
          options: [
            'The obstacle involves',
            'The bonus applies to',
            'The exemption covers',
            'The calculation excludes',
          ],
          answer: 0,
          questionType: 'idiomatic_meaning',
          hint: 'Idiomatic Clue: Arthur approves the $640 registration fee in paragraph 1, then contrasts it in paragraph 2: "The snag is with the $410 lodging claim. Under updated federal grant auditing rules, we cannot reimburse..."',
          why: 'Option A ("The obstacle involves") is correct because "snag" is an informal idiom meaning a complication, problem, or obstacle.',
        },
        {
          q: 'How much money has Arthur Pendelton approved for immediate direct deposit?',
          options: [
            '$640',
            '$410',
            '$1,050',
            '$230',
          ],
          answer: 0,
          questionType: 'factual_detail',
          hint: 'Second Email Paragraph 1 Clue: Scan for the exact dollar amount Arthur says he released ("released the $640 portion for immediate direct deposit").',
          why: 'Option A ($640) is correct because Arthur states he released the $640 conference registration portion for immediate direct deposit.',
        },
        {
          q: 'What two actions must Clara complete before she can receive the rest of her reimbursement?',
          options: [
            'Upload a line-by-line hotel receipt and obtain her faculty advisor electronic approval',
            'Pay the municipal occupancy tax in cash and mail the paper receipt to Montreal',
            'Resubmit the conference registration badge and attend a compliance workshop',
            'Wait until next month billing cycle and open a new university checking account',
          ],
          answer: 0,
          questionType: 'factual_detail',
          hint: 'Final Sentence Clue: Check the very last sentence of Arthur reply ("Once you upload that PDF [itemized folio] to the portal and get Dr. Vance digital sign-off...").',
          why: 'Option A is correct because Arthur instructs her to upload an itemized hotel folio PDF and obtain Dr. Vance digital sign-off.',
        },
      ],
    },
  ],

  'listening-choose-response': [
    {
      id: 'coach_lcr_001',
      taskType: 'listening-choose-response',
      mode: 'coach',
      coachMode: true,
      title: 'Marathon 10-Item Rapid Pragmatic & Idiomatic Drill',
      category: 'Campus Life',
      level: 'upper-intermediate',
      difficulty: 'upper-intermediate',
      topic: 'campus-life',
      items: [
        {
          audioPrompt: 'Didn’t the registrar extend the deadline for dropping an elective without a transcript notation?',
          speakerName: 'Maya (Student)',
          speakerGender: 'female',
          options: [
            'Yes, we actually have until Friday at five o’clock now.',
            'No, the elective course is held in the chemistry annex.',
            'I already ordered my official transcript for graduate school.',
            'The registrar office is on the second floor of Administration.',
          ],
          answer: 0,
          coachTip: 'Negative Yes/No Question Strategy: "Didn’t the registrar extend...?" asks for confirmation of a deadline extension. Focus on time/deadline confirmation ("until Friday at five o’clock").',
          why: 'Option A directly confirms the extended deadline time, whereas B, C, and D repeat words ("elective", "transcript", "registrar") in unrelated contexts.',
        },
        {
          audioPrompt: 'I’m swamped with my organic chemistry lab report—could we push our study group back to tomorrow evening?',
          speakerName: 'Liam (Student)',
          speakerGender: 'male',
          options: [
            'Works for me—I could use the extra night to review the chapters anyway.',
            'The organic chemistry laboratory is stocked with new glass beakers.',
            'We pushed the heavy tables against the back wall of the lounge.',
            'Yes, the lab report was graded by the teaching assistant last week.',
          ],
          answer: 0,
          coachTip: 'Idiom & Request Strategy: "Swamped" means overwhelmed with work, and "push back" means postpone/reschedule. Look for an response that agrees to reschedule.',
          why: 'Option A naturally accepts the request to postpone the study session until tomorrow evening.',
        },
        {
          audioPrompt: 'Why is the main entrance to the Performing Arts Center cordoned off with yellow tape this morning?',
          speakerName: 'Elena (Student)',
          speakerGender: 'female',
          options: [
            'Facilities crew is resurfacing the concrete steps until noon.',
            'The symphony orchestra rehearsal starts at seven thirty tonight.',
            'You can buy student Rush tickets at the box office window.',
            'I taped the rehearsal schedule to the bulletin board yesterday.',
          ],
          answer: 0,
          coachTip: 'Causal "Why" Question + Vocabulary ("cordoned off" = blocked off): Look for a maintenance or safety reason explaining why an entrance is blocked.',
          why: 'Option A explains why the entrance is blocked off (step resurfacing), while D is a phonetic trap on the word "tape."',
        },
        {
          audioPrompt: 'Would you mind keeping an eye on my laptop while I grab a coffee from the kiosk downstairs?',
          speakerName: 'Noah (Student)',
          speakerGender: 'male',
          options: [
            'Not at all—I’ll be sitting right here for the next hour.',
            'Yes, my laptop battery needs to be replaced soon too.',
            'The coffee kiosk closes at four o’clock on Fridays.',
            'I prefer dark roast over espresso in the afternoon.',
          ],
          answer: 0,
          coachTip: 'Polite Request ("Would you mind...?"): Remember that "Not at all" means "I don’t mind, happy to help!"',
          why: 'Option A ("Not at all—I’ll be sitting right here...") is the standard idiomatic agreement to a "Would you mind...?" request.',
        },
        {
          audioPrompt: 'How did your thesis defense go with the external committee members this afternoon?',
          speakerName: 'Dr. Aria Chen',
          speakerGender: 'female',
          options: [
            'Much smoother than I expected—they approved my revisions with only minor edits.',
            'The committee room is reserved for faculty senate meetings on Mondays.',
            'I defended the university debate team at the regional tournament.',
            'They took the campus shuttle bus from the visitor parking garage.',
          ],
          answer: 0,
          coachTip: 'Outcome Inquiry ("How did X go?"): Look for an evaluative summary of the result ("Much smoother than I expected...").',
          why: 'Option A evaluates the outcome of the thesis defense and committee decision.',
        },
        {
          audioPrompt: 'Do you happen to know if Professor Miller allows makeup quizzes for documented medical absences?',
          speakerName: 'Christopher (Student)',
          speakerGender: 'male',
          options: [
            'According to the syllabus, he averages your remaining quiz scores instead.',
            'The campus health clinic is located next to the recreation center.',
            'Yes, Professor Miller’s lecture hall seats two hundred students.',
            'I took the introductory psychology quiz on Tuesday morning.',
          ],
          answer: 0,
          coachTip: 'Indirect Policy Question ("Do you happen to know if...?"): The best response cites the course policy or syllabus rule.',
          why: 'Option A answers the policy question by explaining how Professor Miller handles excused missed quizzes.',
        },
        {
          audioPrompt: 'The microfilm reader in the historical archives keeps blurring whenever I advance the reel.',
          speakerName: 'Hannah (Student)',
          speakerGender: 'female',
          options: [
            'Try adjusting the manual focus ring right beneath the glass lens.',
            'The historical archives contain newspapers from the nineteenth century.',
            'I’ve already watched that documentary film twice this semester.',
            'You can renew library books online through your student account.',
          ],
          answer: 0,
          coachTip: 'Problem-Statement Implied Request: When a speaker states a technical malfunction, the natural response offers troubleshooting advice.',
          why: 'Option A provides a direct troubleshooting fix for the blurry microfilm reader.',
        },
        {
          audioPrompt: 'We’re still two volunteers short for Saturday’s botanical garden cleanup—any chance you’re free?',
          speakerName: 'Marcus (Coordinator)',
          speakerGender: 'male',
          options: [
            'Count me in—what time should I meet the group at the greenhouse?',
            'The botanical garden features over three hundred native plant species.',
            'Yes, the cleanup last month was canceled because of heavy rain.',
            'I bought two pairs of gardening gloves at the hardware store.',
          ],
          answer: 0,
          coachTip: 'Invitation / Recruitment ("any chance you’re free?"): Idiom "Count me in" = "I will join/participate!"',
          why: 'Option A idiomatically accepts the volunteer invitation and asks for logistics.',
        },
        {
          audioPrompt: 'I thought the guest economist’s argument about carbon border adjustments was remarkably persuasive.',
          speakerName: 'Sophia (Student)',
          speakerGender: 'female',
          options: [
            'Really? I felt she glossed over the impact on developing agricultural exporters.',
            'The economics department is hosting a reception in the atrium.',
            'She adjusted the microphone stand before starting her slide presentation.',
            'My international trade textbook costs ninety dollars at the bookstore.',
          ],
          answer: 0,
          coachTip: 'Opinion Evaluation: When someone shares a viewpoint on a lecture, a natural response either agrees with supporting detail or politely offers a counter-perspective ("Really? I felt she glossed over...").',
          why: 'Option A engages directly with the speaker’s opinion about the guest economist’s argument.',
        },
        {
          audioPrompt: 'Shouldn’t we reserve the acoustic recording booth before the midterm podcast assignments are announced?',
          speakerName: 'Guy (Student)',
          speakerGender: 'male',
          options: [
            'Definitely—those time slots fill up within minutes once the prompt goes live.',
            'The podcast episode was thirty minutes long and featured two interviews.',
            'No, the acoustic guitar club practices in the student union basement.',
            'I announced the midterm exam dates at the end of Monday’s seminar.',
          ],
          answer: 0,
          coachTip: 'Suggestion via Negative Question ("Shouldn’t we...?"): This is a proactive proposal. Look for strong agreement ("Definitely—those time slots fill up...").',
          why: 'Option A strongly agrees with the suggestion to book early and explains why.',
        },
      ],
    },
  ],

  'listening-dialogue': [
    {
      id: 'coach_ld_001',
      taskType: 'listening-dialogue',
      mode: 'coach',
      coachMode: true,
      title: 'Paleobotany Senior Thesis & Herbarium Specimen Loan',
      context: 'Listen to a conversation between an undergraduate paleobotany student and the curator of the University Natural History Museum.',
      speakers: { A: 'Dr. Evelyn Vance (Curator)', B: 'Lucas (Student)' },
      speakerGenders: { A: 'female', B: 'male' },
      level: 'upper-intermediate',
      difficulty: 'upper-intermediate',
      topic: 'science-tech',
      script:
        'Dr. Evelyn Vance: Good afternoon, Lucas. Professor Sterling mentioned you were hoping to examine our Eocene fossil leaf collection for your senior honors thesis.\nLucas: Yes, Dr. Vance! Specifically, I’m measuring stomatal density on fossilized Ginkgo leaves from the Green River Formation to reconstruct atmospheric carbon dioxide levels fifty million years ago. The published photographs in the journal archive aren’t high-resolution enough to count the microscopic epidermal cells.\nDr. Evelyn Vance: That’s a fascinating project, though you’ve caught us at a tricky moment. Half of Cabinet 14—which houses our Eocene compression fossils—is currently packed in climate-controlled crates preparing for a six-month exhibition loan to the National Geological Institute in Denver.\nLucas: Oh no. Does that mean the Green River Ginkgo slabs are already sealed for shipping? My thesis draft is due before the crates return in the fall.\nDr. Evelyn Vance: Let me check the manifest on my terminal... Okay, breathe easy. The museum in Denver only requested the large palm fronds and sycamore impressions for their public display cases. Your fragmented Ginkgo cuticles are still in Drawer 14-C.\nLucas: That’s a massive relief! Could I check out four of those cuticle slides to take over to the biology department’s scanning electron microscope in Carver Hall?\nDr. Evelyn Vance: Hold on—museum holotype and paratype specimens never leave this building, especially not for standard scanning electron microscopy, which requires coating the fossil in gold-palladium alloy. We can’t permanently alter the cuticle chemistry.\nLucas: Right, I didn’t think about the conductive coating. We do have a non-destructive epifluorescence microscope right here on the third floor, though, don’t we?\nDr. Evelyn Vance: We certainly do, and it illuminates fossilized plant cuticles beautifully under ultraviolet light without any chemical treatment. If you submit a bench-reservation form signed by Professor Sterling by tomorrow afternoon, I’ll set up a dedicated tray for you in the third-floor imaging suite starting Monday.',
      questions: [
        {
          q: 'Why does the student visit the curator of the Natural History Museum?',
          options: [
            'To gain access to fossilized leaf specimens for microscopic analysis',
            'To apply for a summer internship packing exhibition crates for Denver',
            'To return high-resolution photographs borrowed by Professor Sterling',
            'To request funding to purchase a new scanning electron microscope',
          ],
          answer: 0,
          questionType: 'Gist / Main Idea',
          hint: 'Transcript Clue (Turns 1–2): Listen to Lucas first turn: "I’m measuring stomatal density on fossilized Ginkgo leaves... The published photographs... aren’t high-resolution enough to count the microscopic epidermal cells."',
          why: 'Option A is correct because the student needs to examine the physical Eocene fossilized Ginkgo leaves to count microscopic stomatal cells for his senior thesis.',
        },
        {
          q: 'Why is the student initially worried when the curator mentions the exhibition loan to Denver?',
          options: [
            'He fears the specific fossils he needs will be unavailable until after his thesis deadline.',
            'He thinks the museum in Denver is publishing an identical study on Ginkgo leaves.',
            'He believes shipping crates will damage the fragile sycamore impressions.',
            'He forgot to ask Professor Sterling to reserve Cabinet 14 last semester.',
          ],
          answer: 0,
          questionType: 'Detail',
          hint: 'Transcript Clue (Turn 4): Lucas says, "Oh no. Does that mean the Green River Ginkgo slabs are already sealed for shipping? My thesis draft is due before the crates return in the fall."',
          why: 'Option A is correct because Lucas worries the Ginkgo slabs are already sealed for the six-month loan and won’t return before his thesis draft is due.',
        },
        {
          q: 'Why does the curator refuse to let the student take the specimens to Carver Hall?',
          options: [
            'Museum policy prohibits removing specimens and applying permanent metallic coatings to them.',
            'The scanning electron microscope in Carver Hall is currently broken.',
            'Undergraduate students are not permitted inside the biology department laboratories.',
            'The Ginkgo cuticles are too large to fit inside the imaging chamber.',
          ],
          answer: 0,
          questionType: 'Detail',
          hint: 'Transcript Clue (Turn 7): Dr. Vance states, "museum holotype and paratype specimens never leave this building, especially not for standard scanning electron microscopy, which requires coating the fossil in gold-palladium alloy."',
          why: 'Option A is correct because specimens cannot leave the museum building or be permanently altered with gold-palladium coating.',
        },
        {
          q: 'Why does the curator say this: "Let me check the manifest on my terminal... Okay, breathe easy."?',
          audioExcerpt: 'Let me check the manifest on my terminal... Okay, breathe easy. The museum in Denver only requested the large palm fronds and sycamore impressions for their public display cases.',
          options: [
            'To reassure the student that the specimens he needs were not packed for the loan',
            'To remind the student to speak quietly inside the museum archive room',
            'To express surprise that the shipping company had not picked up the crates yet',
            'To suggest that the student switch his thesis topic to fossilized palm fronds',
          ],
          answer: 0,
          questionType: "Speaker's Purpose / Function",
          hint: 'Transcript Clue (Turn 5): Notice the idiom "breathe easy" right after checking the shipping manifest, followed by confirming his Ginkgo cuticles are still in Drawer 14-C.',
          why: 'Option A is correct because "breathe easy" is used to relieve the student’s anxiety after confirming his Ginkgo fossils are still in Drawer 14-C.',
        },
        {
          q: 'What will the student most likely do before Monday?',
          options: [
            'Have his thesis advisor sign a reservation form for the third-floor ultraviolet microscope',
            'Travel to the National Geological Institute in Denver to photograph the palm fronds',
            'Purchase gold-palladium alloy powder from the chemistry stockroom',
            'Rewrite his thesis using only the low-resolution photographs from the journal archive',
          ],
          answer: 0,
          questionType: 'Inference / Implied Meaning',
          hint: 'Transcript Clue (Final Turn): Dr. Vance tells him, "If you submit a bench-reservation form signed by Professor Sterling by tomorrow afternoon, I’ll set up a dedicated tray for you in the third-floor imaging suite starting Monday."',
          why: 'Option A is correct because the curator instructs him to submit a bench-reservation form signed by Professor Sterling so he can use the third-floor epifluorescence microscope on Monday.',
        },
      ],
    },
  ],

  'listening-announcement': [
    {
      id: 'coach_la_001',
      taskType: 'listening-announcement',
      mode: 'coach',
      coachMode: true,
      title: 'Campus Geothermal Heating Retrofit & Pedestrian Detour',
      context: 'Listen to an announcement made by the Director of Campus Facilities during a student assembly.',
      speakerName: 'Director Roger Vance',
      speakerGender: 'male',
      level: 'intermediate',
      difficulty: 'intermediate',
      topic: 'campus-life',
      script:
        'Good morning, everyone. Starting this Monday, November fourth, Campus Facilities will begin the final phase of our deep-bore geothermal heating retrofit along the North Quad walkway between the Science Annex and the Main Library. Because heavy drilling rigs and trenching equipment will occupy the central brick path for the next three weeks, pedestrian access through the North Quad gate will be completely closed.\n\nTo reach the Science Annex from the student dormitories, please use the covered skybridge on the second floor of the Humanities Building, which will remain unlocked from six thirty in the morning until midnight throughout November. Additionally, the campus disability shuttle van will relocate its North Quad pickup stop to the circular driveway directly in front of the Art Gallery.\n\nFinally, because pneumatic drilling generates intermittent low-frequency vibrations between eight AM and four PM, the library’s quiet reading room on the basement level will be temporarily converted into a group-collaboration zone, while silent individual study carrels have been moved up to the fourth-floor rare-book mezzanine. Thank you for your patience as we cut our campus winter carbon emissions by forty percent.',
      questions: [
        {
          q: 'What is the main purpose of the announcement?',
          options: [
            'To inform students about pathway closures, alternate routes, and library study changes during a heating upgrade',
            'To recruit engineering students to help operate geothermal drilling rigs on the North Quad',
            'To explain why the Main Library will be closed for the entire month of November',
            'To announce a forty-percent reduction in student dormitory housing fees this winter',
          ],
          answer: 0,
          questionType: 'Gist / Main Idea',
          hint: 'Transcript Clue (All 3 Paragraphs): The director covers (1) the North Quad walkway closure for geothermal drilling, (2) the Humanities skybridge & shuttle detours, and (3) the library quiet study room relocation.',
          why: 'Option A is correct because the announcement details the pedestrian detour, shuttle stop relocation, and library study room adjustments caused by the geothermal retrofit.',
        },
        {
          q: 'How should students walk from the dormitories to the Science Annex during the construction period?',
          options: [
            'By crossing the second-floor skybridge in the Humanities Building',
            'By walking through the basement tunnel beneath the Art Gallery',
            'By following the temporary gravel path next to the drilling rigs',
            'By obtaining a hard-hat escort pass at the North Quad gate',
          ],
          answer: 0,
          questionType: 'Detail',
          hint: 'Transcript Clue (Paragraph 2, Sentence 1): "To reach the Science Annex from the student dormitories, please use the covered skybridge on the second floor of the Humanities Building..."',
          why: 'Option A is correct because the speaker explicitly directs students to use the covered skybridge on the second floor of the Humanities Building.',
        },
        {
          q: 'Why is the library moving its silent individual study space to the fourth floor?',
          options: [
            'Drilling vibrations outside will disturb the quiet reading room in the basement.',
            'The basement level is being flooded to test the geothermal water pipes.',
            'The rare-book mezzanine is being converted into a loud group-collaboration zone.',
            'The heating system on the fourth floor is the only one currently working.',
          ],
          answer: 0,
          questionType: 'Detail',
          hint: 'Transcript Clue (Paragraph 3, Sentence 1): "because pneumatic drilling generates intermittent low-frequency vibrations between eight AM and four PM, the library’s quiet reading room on the basement level will be temporarily converted..."',
          why: 'Option A is correct because pneumatic drilling causes low-frequency vibrations in the basement, prompting the library to move silent individual study up to the fourth floor.',
        },
        {
          q: 'What can be inferred about the campus disability shuttle van during November?',
          options: [
            'It will continue operating on campus but will pick up passengers in front of the Art Gallery instead of the North Quad.',
            'It will only run after four PM once the pneumatic drilling rigs shut down for the day.',
            'It will be reserved exclusively for construction workers transporting geothermal pipes.',
            'It will stop running until campus carbon emissions drop by forty percent.',
          ],
          answer: 0,
          questionType: 'Inference / Implied Meaning',
          hint: 'Transcript Clue (Paragraph 2, Sentence 2): "Additionally, the campus disability shuttle van will relocate its North Quad pickup stop to the circular driveway directly in front of the Art Gallery."',
          why: 'Option A is correct because relocating the pickup stop to the Art Gallery driveway implies the shuttle service continues running from that alternate location.',
        },
      ],
    },
  ],

  'listening-academic-talk': [
    {
      id: 'coach_lat_001',
      taskType: 'listening-academic-talk',
      mode: 'coach',
      coachMode: true,
      title: 'Bioacoustics: Cetacean Bubble-Net Foraging & Acoustic Waveguides',
      topic: 'science-tech',
      speakerName: 'Professor Sonia Lindqvist',
      speakerGender: 'female',
      level: 'advanced',
      difficulty: 'advanced',
      script:
        'Today in marine bioacoustics, let’s examine how humpback whales—Megaptera novaeangliae—combine fluid dynamics with acoustic physics during cooperative "bubble-net" feeding in Alaskan fjords. Most of you have seen nature footage of a whale swimming in an upward spiral while exhaling a ring of air bubbles to corral a school of Pacific herring. What’s far less obvious from surface cameras, however, is why the herring refuse to swim through the gaps between those rising bubbles—gaps that are often wide enough for a fish to pass through effortlessly.\n\nTo solve this puzzle, oceanographers deployed hydrophone arrays alongside kinematic tags attached to foraging humpbacks. They discovered that as the lead whale swims in a tightening circle twenty meters below the surface, a second whale—the acoustic driver—emits a piercing, frequency-modulated trumpeting call ranging from four hundred to eight hundred hertz. Here is where the physics gets fascinating: water containing a dense curtain of air bubbles has a drastically lower acoustic impedance and sound speed than the surrounding bubble-free seawater.\n\nWhen the whale’s trumpeting call hits the cylindrical wall of bubbles at a grazing angle, the sound waves undergo total internal reflection, bouncing around the inside of the bubble cylinder rather than escaping into the open ocean. In essence, the whales engineer a temporary cylindrical waveguide—very much like an underwater fiber-optic cable, except for sound! Inside the cylinder, the acoustic intensity is amplified into a deafening wall of noise, while just outside the bubble curtain, the water remains comparatively quiet. Whenever a panicked herring darts toward the perimeter of the net, it encounters a steep acoustic pressure gradient that triggers an involuntary startle reflex, driving the fish back toward the center of the spiral.\n\nEven more remarkably, hydrophone recordings show that humpback pods adjust the spacing of their bubble bursts depending on the dominant frequency of their feeding calls, demonstrating that this cooperative hunting strategy relies on finely tuned acoustic resonance rather than a simple visual barrier.',
      questions: [
        {
          q: 'What is the main topic of the lecture?',
          options: [
            'How humpback whales use sound reflection inside bubble curtains to trap prey during cooperative hunting',
            'Why Pacific herring migrate from the open ocean into shallow Alaskan fjords during winter',
            'How oceanographers design underwater fiber-optic cables to resist whale collisions',
            'Why solitary humpback whales vocalize at lower frequencies than toothed whales',
          ],
          answer: 0,
          questionType: 'Gist / Main Idea',
          hint: 'Transcript Clue (Paragraph 1): Listen to the opening framing: "how humpback whales... combine fluid dynamics with acoustic physics during cooperative bubble-net feeding... why the herring refuse to swim through the gaps..."',
          why: 'Option A is correct because the entire lecture explains how humpbacks combine bubble curtains and trumpeting calls to create an acoustic waveguide that traps herring.',
        },
        {
          q: 'According to the professor, what puzzle about bubble-net feeding could surface cameras NOT explain?',
          options: [
            'Why herring do not escape through the physical spaces between the rising bubbles',
            'How humpback whales hold their breath while diving twenty meters below the surface',
            'Which whale in the pod is responsible for exhaling the air bubbles',
            'How many herring a single humpback whale consumes in one afternoon',
          ],
          answer: 0,
          questionType: 'Detail',
          hint: 'Transcript Clue (Paragraph 1, Final Sentence): "What’s far less obvious from surface cameras, however, is why the herring refuse to swim through the gaps between those rising bubbles—gaps that are often wide enough for a fish to pass through effortlessly."',
          why: 'Option A is correct because the professor notes that physical gaps between bubbles are wide enough for fish to swim through, raising the question of why they stay trapped.',
        },
        {
          q: 'Why does the professor mention "an underwater fiber-optic cable" in the lecture?',
          audioExcerpt: 'When the whale’s trumpeting call hits the cylindrical wall of bubbles at a grazing angle, the sound waves undergo total internal reflection, bouncing around the inside of the bubble cylinder rather than escaping into the open ocean. In essence, the whales engineer a temporary cylindrical waveguide—very much like an underwater fiber-optic cable, except for sound!',
          options: [
            'To clarify how the cylindrical bubble wall traps and channels sound waves through internal reflection',
            'To explain how researchers transmitted hydrophone data from the fjord floor to their research vessel',
            'To argue that man-made telecommunications cables interfere with whale navigation',
            'To compare the swimming speed of Pacific herring with the speed of light in water',
          ],
          answer: 0,
          questionType: "Speaker's Purpose / Function",
          hint: 'Transcript Clue (Paragraph 3): The professor uses the analogy "very much like an underwater fiber-optic cable, except for sound!" immediately after explaining total internal reflection inside a cylindrical waveguide.',
          why: 'Option A is correct because the professor uses the fiber-optic cable analogy to illustrate how a cylindrical waveguide traps waves via total internal reflection.',
        },
        {
          q: 'What happens when a herring attempts to swim toward the edge of the bubble cylinder?',
          options: [
            'A sharp jump in sound pressure triggers a startle reflex that turns the fish back toward the center.',
            'Rising air currents push the fish upward into the whale’s open mouth.',
            'The cold water outside the bubble curtain immobilizes the fish’s tail fins.',
            'Other herring in the school block the exit path to protect the group.',
          ],
          answer: 0,
          questionType: 'Detail',
          hint: 'Transcript Clue (Paragraph 3, Final Sentence): "Whenever a panicked herring darts toward the perimeter of the net, it encounters a steep acoustic pressure gradient that triggers an involuntary startle reflex, driving the fish back toward the center..."',
          why: 'Option A is correct because encountering the steep acoustic pressure gradient at the bubble wall triggers an involuntary startle reflex.',
        },
        {
          q: 'What can be inferred from the final part of the lecture about humpback whale pods?',
          options: [
            'They actively coordinate the physical properties of their bubble nets with the pitch of their vocalizations.',
            'They only use acoustic bubble-netting when hunting in pitch-black deep ocean trenches.',
            'Young calves are unable to hear frequencies between four hundred and eight hundred hertz.',
            'Each whale in a pod hunts independently without responding to other whales calls.',
          ],
          answer: 0,
          questionType: 'Inference / Implied Meaning',
          hint: 'Transcript Clue (Paragraph 4): "humpback pods adjust the spacing of their bubble bursts depending on the dominant frequency of their feeding calls, demonstrating that this cooperative hunting strategy relies on finely tuned acoustic resonance..."',
          why: 'Option A is correct because adjusting bubble spacing to match the frequency of feeding calls shows active coordination between bubble geometry and vocal pitch.',
        },
      ],
    },
  ],

  'build-sentence': [
    {
      id: 'coach_bs_dialog',
      taskType: 'build-sentence',
      mode: 'coach',
      coachMode: true,
      title: 'Campus Conversations',
      level: 'upper-intermediate',
      difficulty: 'upper-intermediate',
      topic: 'campus-life',
      items: [
        {
          id: "bs-dialog-12-1",
          context: "I just joined the swimming club.",
          framePrefix: "",
          frameSuffix: "?",
          targetChunks: ["how", "often", "do", "you", "practice"],
          distractorChunks: [],
          words: ["do", "you", "practice", "often", "how"],
          scrambledWords: ["do", "you", "practice", "often", "how"],
          targetSentence: "How often do you practice?",
          answer: "How often do you practice?",
          correctSentence: "How often do you practice?",
          grammarRule: "Use how often for frequency.",
          explanation: "Use how often for frequency."
        },
        {
          id: "bs-dialog-12-2",
          context: "Did you get a seat on the train?",
          framePrefix: "There",
          frameSuffix: ".",
          targetChunks: ["were", "no", "seats", "left"],
          distractorChunks: ["was"],
          words: ["left", "seats", "was", "were", "no"],
          scrambledWords: ["left", "seats", "was", "were", "no"],
          targetSentence: "There were no seats left.",
          answer: "There were no seats left.",
          correctSentence: "There were no seats left.",
          grammarRule: "Use were with the plural noun seats.",
          explanation: "Use were with the plural noun seats."
        },
        {
          id: "bs-dialog-12-3",
          context: "My roommate is moving out.",
          framePrefix: "",
          frameSuffix: "?",
          targetChunks: ["has", "she", "found", "a new", "place", "yet"],
          distractorChunks: [],
          words: ["has", "a new", "place", "she", "found", "yet"],
          scrambledWords: ["has", "a new", "place", "she", "found", "yet"],
          targetSentence: "Has she found a new place yet?",
          answer: "Has she found a new place yet?",
          correctSentence: "Has she found a new place yet?",
          grammarRule: "Use has before she for a present perfect question.",
          explanation: "Use has before she for a present perfect question."
        },
        {
          id: "bs-dialog-12-4",
          context: "Why did you miss lunch?",
          framePrefix: "The meeting",
          frameSuffix: ".",
          targetChunks: ["lasted", "longer", "than", "I", "expected"],
          distractorChunks: [],
          words: ["longer", "expected", "lasted", "than", "I"],
          scrambledWords: ["longer", "expected", "lasted", "than", "I"],
          targetSentence: "The meeting lasted longer than I expected.",
          answer: "The meeting lasted longer than I expected.",
          correctSentence: "The meeting lasted longer than I expected.",
          grammarRule: "Longer pairs with than in comparisons.",
          explanation: "Longer pairs with than in comparisons."
        },
        {
          id: "bs-dialog-12-5",
          context: "I need a place to study.",
          framePrefix: "",
          frameSuffix: "?",
          targetChunks: ["do", "you", "know", "where", "I", "can", "sit"],
          distractorChunks: [],
          words: ["can", "I", "do", "where", "know", "you", "sit"],
          scrambledWords: ["can", "I", "do", "where", "know", "you", "sit"],
          targetSentence: "Do you know where I can sit?",
          answer: "Do you know where I can sit?",
          correctSentence: "Do you know where I can sit?",
          grammarRule: "Use I can after where in an embedded question.",
          explanation: "Use I can after where in an embedded question."
        },
        {
          id: "bs-dialog-12-6",
          context: "When will the grades be posted?",
          framePrefix: "We",
          frameSuffix: ".",
          targetChunks: ["have", "not", "been", "told", "yet"],
          distractorChunks: [],
          words: ["have", "been", "told", "yet", "not"],
          scrambledWords: ["have", "been", "told", "yet", "not"],
          targetSentence: "We have not been told yet.",
          answer: "We have not been told yet.",
          correctSentence: "We have not been told yet.",
          grammarRule: "Place not after have in this passive construction.",
          explanation: "Place not after have in this passive construction."
        },
        {
          id: "bs-dialog-12-7",
          context: "Our team won the competition.",
          framePrefix: "",
          frameSuffix: "?",
          targetChunks: ["how", "many", "teams", "were", "there"],
          distractorChunks: ["was"],
          words: ["how", "were", "teams", "many", "was", "there"],
          scrambledWords: ["how", "were", "teams", "many", "was", "there"],
          targetSentence: "How many teams were there?",
          answer: "How many teams were there?",
          correctSentence: "How many teams were there?",
          grammarRule: "Use were with plural teams.",
          explanation: "Use were with plural teams."
        },
        {
          id: "bs-dialog-12-8",
          context: "Did you finish your essay?",
          framePrefix: "I",
          frameSuffix: ".",
          targetChunks: ["only", "have", "one", "paragraph", "left"],
          distractorChunks: [],
          words: ["have", "left", "paragraph", "only", "one"],
          scrambledWords: ["have", "left", "paragraph", "only", "one"],
          targetSentence: "I only have one paragraph left.",
          answer: "I only have one paragraph left.",
          correctSentence: "I only have one paragraph left.",
          grammarRule: "One modifies a singular noun.",
          explanation: "One modifies a singular noun."
        },
        {
          id: "bs-dialog-12-9",
          context: "My bicycle needs repairs.",
          framePrefix: "",
          frameSuffix: "?",
          targetChunks: ["can", "you", "tell", "me", "what", "is", "wrong"],
          distractorChunks: [],
          words: ["is", "you", "tell", "can", "wrong", "me", "what"],
          scrambledWords: ["is", "you", "tell", "can", "wrong", "me", "what"],
          targetSentence: "Can you tell me what is wrong?",
          answer: "Can you tell me what is wrong?",
          correctSentence: "Can you tell me what is wrong?",
          grammarRule: "What is the subject of is in the embedded question.",
          explanation: "What is the subject of is in the embedded question."
        },
        {
          id: "bs-dialog-12-10",
          context: "Why are you checking your email?",
          framePrefix: "I want to see",
          frameSuffix: ".",
          targetChunks: ["if", "the tickets", "have", "been", "sent"],
          distractorChunks: ["has"],
          words: ["have", "has", "the tickets", "sent", "been", "if"],
          scrambledWords: ["have", "has", "the tickets", "sent", "been", "if"],
          targetSentence: "I want to see if the tickets have been sent.",
          answer: "I want to see if the tickets have been sent.",
          correctSentence: "I want to see if the tickets have been sent.",
          grammarRule: "Use have with tickets in a passive construction.",
          explanation: "Use have with tickets in a passive construction."
        }
      ],
    },
  ],

  'write-email': [
    {
      id: 'coach_we_001',
      taskType: 'write-email',
      mode: 'coach',
      coachMode: true,
      title: 'Archive Digitization Fellowship — Equipment & Schedule Proposal',
      level: 'upper-intermediate',
      difficulty: 'upper-intermediate',
      topic: 'arts-humanities',
      recipient: 'Dr. Eleanor Vance, Director of Special Collections',
      situation:
        'You have recently been awarded the Summer Archive Digitization Fellowship at the university library to scan fragile nineteenth-century botanical illustrations. However, after inspecting the digitization workstation yesterday, you discovered that the flatbed scanner’s glass platen is scratched and that the scheduled morning shifts conflict with your intensive German language seminar.',
      goals: [
        'Express enthusiasm for the fellowship and briefly state the purpose of your email',
        'Explain the technical issue with the flatbed scanner and recommend a specific alternative (such as borrowing the overhead planetary camera from the Art History department)',
        'Propose a revised afternoon/evening scanning schedule that still fulfills your required twenty hours per week',
      ],
      suggestedWordCount: '110-140 words',
      coachBlueprint: [
        {
          stage: 'Stage 1: Formal Salutation & Purpose Opening',
          goal: 'Greet Dr. Vance professionally, express gratitude for the Summer Archive Digitization Fellowship, and state why you are writing.',
          starters: [
            'Dear Dr. Vance,\n\nI am honored to accept the Summer Archive Digitization Fellowship and am writing to share two logistical updates following my inspection of the workstation yesterday.',
            'Dear Dr. Vance,\n\nThank you again for selecting me for the botanical illustration digitization project; I am writing to propose a brief equipment adjustment and shift modification before we begin next week.',
            'Dear Dr. Vance,\n\nAs I prepare to begin scanning the nineteenth-century botanical collection, I wanted to bring a minor equipment concern and a scheduling adjustment to your attention.',
          ],
          connectors: ['Following my inspection of', 'In preparation for', 'Specifically'],
        },
        {
          stage: 'Stage 2: Technical Issue & Concrete Solution (Goal 2)',
          goal: 'Describe the scratched glass platen on the flatbed scanner and propose using the Art History overhead planetary camera instead.',
          starters: [
            'First, while testing the flatbed scanner in Room 302, I noticed a deep scratch across the glass platen that distorts high-resolution images and could abrade fragile bindings. To protect the folios, I recommend borrowing the non-contact overhead planetary camera from the Art History visual lab.',
            'Regarding the imaging hardware, the current flatbed scanner has a scratched glass surface that risks damaging delicate nineteenth-century paper. Consequently, I suggest utilizing the Art History department’s overhead planetary scanner, which captures archival-grade images without physical contact.',
            'During my equipment check, I discovered that the flatbed platen is visibly scratched, which compromises image clarity. Fortunately, the Art History lab manager confirmed we could reserve their overhead planetary camera at no cost.',
          ],
          connectors: ['Consequently', 'To safeguard the fragile folios', 'As a result'],
        },
        {
          stage: 'Stage 3: Schedule Conflict & 20-Hour Proposal (Goal 3)',
          goal: 'Explain the conflict with your morning German seminar and propose an afternoon/evening timetable totaling 20 hours per week.',
          starters: [
            'Additionally, because my intensive German seminar meets Monday through Thursday from 9:00 AM to 11:30 AM, I would like to shift my digitization hours to afternoons from 1:00 PM to 6:00 PM four days a week, ensuring I still complete the full twenty hours.',
            'Second, to accommodate my mandatory morning German course, I propose working four five-hour afternoon shifts (1:00 PM – 6:00 PM, Monday through Thursday), which fulfills the twenty-hour weekly fellowship requirement without interruption.',
            'Furthermore, since my morning German seminar overlaps with the initial shift roster, could I instead complete my twenty weekly hours between 1:30 PM and 5:30 PM Monday through Friday?',
          ],
          connectors: ['Additionally', 'Furthermore', 'To ensure full coverage'],
        },
        {
          stage: 'Stage 4: Courteous Call to Action & Sign-Off',
          goal: 'Offer to discuss the details in person and close with a formal academic sign-off.',
          starters: [
            'Please let me know if these arrangements meet with your approval, or if we should meet briefly during your office hours tomorrow.\n\nSincerely,\nAlex Rivera',
            'I would be happy to stop by your office this afternoon to finalize the equipment transfer form and weekly timesheet.\n\nBest regards,\nAlex Rivera',
            'Thank you very much for your flexibility and guidance as we launch this preservation project.\n\nRespectfully,\nAlex Rivera',
          ],
          connectors: ['Please let me know', 'Thank you for your consideration'],
        },
      ],
      sampleResponse:
        'Subject: Equipment & Schedule Proposal — Summer Archive Digitization Fellowship\n\nDear Dr. Vance,\n\nI am honored to accept the Summer Archive Digitization Fellowship and am writing to share two logistical updates following my inspection of the Special Collections workstation yesterday.\n\nFirst, while testing the flatbed scanner, I noticed a deep scratch across the glass platen that creates optical streaks and could abrade the fragile nineteenth-century botanical bindings. To protect the folios, I recommend borrowing the non-contact overhead planetary camera from the Art History visual lab, which is available in the afternoons.\n\nAdditionally, because my intensive German language seminar meets Monday through Thursday mornings from 9:00 AM to 11:30 AM, I would like to propose shifting my scanning schedule to afternoons from 1:00 PM to 6:00 PM four days a week. This revised timetable fully satisfies my twenty-hour weekly commitment while aligning with the planetary camera’s availability.\n\nPlease let me know if these arrangements meet with your approval.\n\nSincerely,\nAlex Rivera',
    },
  ],

  'academic-discussion': [
    {
      id: 'coach_ad_001',
      taskType: 'academic-discussion',
      mode: 'coach',
      coachMode: true,
      title: 'Municipal Congestion Pricing vs. Subsidized Public Transit Expansion',
      level: 'advanced',
      difficulty: 'advanced',
      topic: 'social-sciences',
      professorName: 'Professor Julian Vance',
      professorPrompt:
        'This week in Urban Economics, we are evaluating policies to alleviate severe traffic gridlock and vehicular emissions in metropolitan cores. Some urban planners advocate implementing dynamic "congestion pricing" tolls—charging private automobiles a substantial fee to enter downtown zones during peak commuting hours. Others argue that congestion tolls unfairly penalize lower-income commuters and that cities should instead make subways and buses completely fare-free before restricting cars. Which approach should municipal governments prioritize, and why?',
      s1: {
        name: 'Chloe',
        text: 'I strongly support congestion pricing because road space in a dense city center is a scarce public resource. In cities like Stockholm and Singapore, peak-hour cordon tolls reduced downtown traffic volume by over twenty percent within months and generated hundreds of millions of dollars in dedicated revenue to modernize bus fleets.',
      },
      s2: {
        name: 'Marcus',
        text: 'While tolls worked in Stockholm, imposing a fifteen-dollar daily fee in cities with unreliable transit is regressive. Service-sector workers such as night-shift nurses and restaurant staff often live in outer suburbs without subway access. Cities must expand rail lines and eliminate transit fares first instead of taxing working commuters.',
      },
      question:
        'Express and support your opinion in the urban economics discussion forum. Engage with the points raised by Chloe or Marcus and contribute your own distinct reasoning or policy synthesis.',
      coachBlueprint: [
        {
          stage: 'Stage 1: Clear Thesis & Direct Position',
          goal: 'State your policy stance clearly in the first sentence—either defending congestion pricing, prioritizing transit subsidies, or proposing a sequenced hybrid policy.',
          starters: [
            'While both congestion tolls and fare-free transit aim to curb urban gridlock, I contend that municipal governments should implement a tiered congestion pricing system whose revenues are legally earmarked for outer-suburb transit expansion.',
            'In my view, prioritizing transit frequency and reliability must precede downtown congestion tolls; however, making existing transit fare-free without restricting private vehicles fails to deter affluent drivers.',
            'I agree with the core economic logic behind congestion pricing, as internalizing the external costs of peak-hour driving is the only proven mechanism to immediately clear metropolitan bottlenecks.',
          ],
          connectors: ['While both policies', 'In my view', 'Fundamentally'],
        },
        {
          stage: 'Stage 2: Critical Engagement with a Classmate (Chloe or Marcus)',
          goal: 'Acknowledge a specific point made by Chloe or Marcus and either build upon it or explain its limitation.',
          starters: [
            'Marcus raises a valid equity concern regarding suburban service-sector workers; however, simply eliminating bus fares does not solve the underlying problem that buses remain trapped in the very automobile traffic that slows commutes.',
            'Building on Chloe’s example of Stockholm, dynamic road pricing not only clears dedicated lanes for emergency and transit vehicles but also creates a self-funding capital stream that municipal tax budgets rarely provide.',
            'Although Chloe rightly notes that road space is scarce, Marcus correctly identifies that flat tolls are regressive unless paired with income-based exemptions for essential shift workers.',
          ],
          connectors: ['However', 'Building on', 'Nevertheless', 'By contrast'],
        },
        {
          stage: 'Stage 3: Distinct Mechanism or Concrete Example',
          goal: 'Introduce a new analytical argument, economic mechanism (e.g., induced demand, dedicated bus rapid transit, means-tested credits), or real-world illustration.',
          starters: [
            'Specifically, urban transport studies demonstrate that when cities pair peak-hour cordon fees with means-tested commuter rebates and immediate Bus Rapid Transit (BRT) lanes, commute times drop by thirty percent for low-income bus riders.',
            'For instance, when municipalities make transit free without pricing road usage, most new riders switch from walking or cycling rather than from solo driving, leaving rush-hour carbon emissions virtually unchanged.',
            'A more equitable mechanism is a progressive mobility credit: every resident receives a monthly toll allowance, and frequent solo drivers must purchase surplus credits from transit commuters.',
          ],
          connectors: ['Specifically', 'For instance', 'Moreover', 'Consequently'],
        },
        {
          stage: 'Stage 4: Synthesizing Conclusion',
          goal: 'Wrap up with a concise concluding sentence that reinforces why your policy approach achieves both efficiency and fairness.',
          starters: [
            'Ultimately, coupling congestion pricing with targeted low-income exemptions and dedicated bus lanes reconciles environmental efficiency with social equity.',
            'Therefore, pricing downtown road space while reinvesting every dollar into suburban transit connectivity offers the most sustainable solution to metropolitan gridlock.',
            'In short, only by combining targeted road pricing with rapid bus infrastructure can cities break the cycle of car dependency.',
          ],
          connectors: ['Ultimately', 'Therefore', 'In short'],
        },
      ],
      sampleResponse:
        'While both policies aim to reduce metropolitan gridlock, I contend that cities should implement congestion pricing paired with income-based exemptions and immediate Bus Rapid Transit (BRT) investments. Marcus raises an important equity concern regarding suburban shift workers; however, simply eliminating transit fares without restricting cars fails to address the physical reality that buses remain stuck behind single-occupancy vehicles. Building on Chloe’s point about Stockholm, pricing scarce downtown road space is the only mechanism that immediately clears lanes so surface buses can run on schedule. To prevent the regressive burden Marcus describes, municipalities can offer automatic toll rebates for low-income workers and waive fees during late-night off-peak hours when rail service is sparse. Ultimately, coupling dynamic congestion tolls with targeted equity credits and dedicated bus lanes achieves both environmental sustainability and social fairness.',
    },
  ],

  'listen-repeat': [
    {
      id: 'coach_lr_001',
      taskType: 'listen-repeat',
      mode: 'coach',
      coachMode: true,
      title: 'Marathon 12-Sentence Prosody & Chunking Drill: Astrophysics Observatory Orientation',
      speakerName: 'Dr. Aria Chen (Observatory Director)',
      speakerGender: 'female',
      level: 'upper-intermediate',
      difficulty: 'upper-intermediate',
      topic: 'science-tech',
      sentences: [
        'Welcome to the university rooftop observatory | for tonight’s orientation session.',
        'Please store your mobile phones | inside the shielded lockers | near the doorway.',
        'Even a brief flash of white light | can ruin a long-exposure astronomical photograph.',
        'Our primary reflecting telescope | uses a two-meter concave mirror | coated in aluminum.',
        'Because atmospheric turbulence | distorts starlight, | we use adaptive optics | to sharpen the image.',
        'A computer-controlled deformable mirror | adjusts its curvature | hundreds of times per second.',
        'Tonight we will calibration-test | the infrared spectrograph | on a binary star system.',
        'By analyzing absorption lines | in the stellar spectrum, | we can determine | the star’s chemical composition.',
        'Notice how the periodic shift | toward longer red wavelengths | reveals an orbiting exoplanet’s gravitational pull.',
        'Undergraduate research assistants | must log all dome humidity readings | before opening the motorized shutter.',
        'If wind gusts exceed | thirty-five kilometers per hour, | the automated safety system | will seal the observatory dome.',
        'After you complete | your calibration checklist, | please upload the raw spectral files | to the astrophysics server.',
      ],
    },
  ],

  'speaking-interview': [
    {
      id: 'coach_si_001',
      taskType: 'speaking-interview',
      mode: 'coach',
      coachMode: true,
      title: 'Extended 6-Question Interview: Artificial Intelligence & Academic Integrity in Higher Education',
      context:
        'You are participating in a 6-question academic policy interview with a university curriculum committee investigating how universities should adapt coursework and assessment in the era of generative artificial intelligence.',
      interviewerName: 'Professor Arthur Miller',
      interviewerGender: 'male',
      level: 'upper-intermediate',
      difficulty: 'upper-intermediate',
      topic: 'science-tech',
      questions: [
        {
          id: 'coach_si_q1',
          question:
            'To start off, how has the availability of digital research tools and artificial intelligence changed the way you study or prepare for university courses?',
          prepTimeSeconds: 0,
          responseTimeSeconds: 90,
          suggestedPoints: [
            'State the primary way digital tools have changed your study workflow',
            'Explain why this makes learning more efficient or deeper',
            'Give a concrete example from a recent class or study session',
          ],
          speakingFormula: {
            pointFormula: 'State 1 clear impact (e.g., faster concept synthesis & self-testing)',
            reasonFormula: 'Explain WHY it helps (reduces time spent searching so you can focus on critical analysis)',
            exampleFormula: 'Share a specific study example (e.g., generating practice questions for an economics or biology exam)',
          },
          topicVocabulary: ['streamline workflow', 'conceptual synthesis', 'active recall'],
          sentenceStarters: [
            'Digital research tools have fundamentally transformed my study routine by allowing me to...',
            'The primary advantage is that instead of spending hours searching for basic definitions, I can...',
            'For instance, when preparing for my recent seminar, I used...',
          ],
          sampleAnswer:
            'Digital research tools have fundamentally transformed my study routine by allowing me to shift from passive reading to active conceptual synthesis. Instead of spending hours hunting through multiple textbooks to clarify a dense technical term, I can quickly generate comparative summaries and custom practice questions to test my active recall. For instance, when preparing for my macroeconomics midterm last month, I used digital study tools to simulate policy scenarios and quiz myself on monetary supply curves, which deepened my understanding far more than re-reading lecture slides.',
        },
        {
          id: 'coach_si_q2',
          question:
            'Some professors want to ban all digital devices and return exclusively to handwritten, in-class blue-book exams. Do you think that is an effective solution?',
          prepTimeSeconds: 0,
          responseTimeSeconds: 90,
          suggestedPoints: [
            'Take a clear position on handwritten in-class exams vs. balanced digital assessment',
            'Acknowledge why professors value proctored testing, but point out a limitation of banning all technology',
            'Propose how in-class exams should be combined with real-world digital projects',
          ],
          speakingFormula: {
            pointFormula: 'Take a nuanced stance (e.g., useful for testing core fundamentals, but unrealistic as the ONLY assessment)',
            reasonFormula: 'Explain the trade-off (handwritten exams verify foundational knowledge, yet modern workplaces require digital proficiency)',
            exampleFormula: 'Give an example of a hybrid course structure (50% in-class conceptual exam + 50% iterative research project)',
          },
          topicVocabulary: ['foundational mastery', 'proctored environment', 'authentic assessment'],
          sentenceStarters: [
            'While I understand why faculty value proctored handwritten exams, relying on them exclusively is...',
            'On one hand, in-class blue-book exams verify foundational mastery, but on the other hand...',
            'A more balanced approach can be seen in courses that combine...',
          ],
          sampleAnswer:
            'While I understand why faculty value proctored handwritten exams to verify foundational mastery, relying on them exclusively is overly restrictive. In-class blue-book exams are effective for checking whether students have internalized core vocabulary and formulas without external aid; however, timed handwriting does not reflect the complex, iterative research skills required in modern careers. A much better approach is a hybrid model—for example, using short in-class quizzes for baseline concepts while grading students on multi-stage research projects and oral presentations.',
        },
        {
          id: 'coach_si_q3',
          question:
            'Instead of written essays, many departments are considering oral defense interviews where students explain their research papers face-to-face. What are the advantages and challenges of oral assessments?',
          prepTimeSeconds: 0,
          responseTimeSeconds: 90,
          suggestedPoints: [
            'Identify the main benefit of oral defenses (verifies genuine comprehension and critical thinking)',
            'Identify a practical challenge (student anxiety, non-native speaker pressure, or faculty grading time)',
            'Suggest a way to make oral defenses fair and supportive',
          ],
          speakingFormula: {
            pointFormula: 'Contrast the core strength (authentic verification) with the main hurdle (performance anxiety & time cost)',
            reasonFormula: 'Explain why oral questioning instantly reveals whether a student truly understands their own paper',
            exampleFormula: 'Illustrate how a 10-minute structured Q&A with a clear rubric makes it fair for anxious students',
          },
          topicVocabulary: ['spontaneous articulation', 'cognitive ownership', 'standardized rubric'],
          sentenceStarters: [
            'Oral defense interviews offer a powerful way to verify cognitive ownership, though they also introduce...',
            'When a student has to defend their methodology in real time, it immediately demonstrates...',
            'To mitigate test anxiety and ensure fairness, departments should...',
          ],
          sampleAnswer:
            'Oral defense interviews offer a powerful way to verify cognitive ownership, though they also introduce logistical and emotional challenges. When a student has to explain their methodology and respond to follow-up questions in real time, it immediately demonstrates genuine comprehension that cannot be faked. At the same time, spontaneous oral questioning can penalize introverted or non-native speakers who experience acute performance anxiety. To ensure fairness, departments should share a clear rubric in advance and frame the defense as a supportive ten-minute scholarly conversation.',
        },
        {
          id: 'coach_si_q4',
          question:
            'Should universities require every incoming freshman—regardless of major—to complete a mandatory course on artificial intelligence literacy and research ethics?',
          prepTimeSeconds: 0,
          responseTimeSeconds: 90,
          suggestedPoints: [
            'State clearly whether an AI literacy & ethics course should be mandatory for all majors',
            'Explain why humanities, social science, and STEM students alike need these skills',
            'Provide an example of a key skill the course should teach (e.g., verifying hallucinated citations or algorithmic bias)',
          ],
          speakingFormula: {
            pointFormula: 'Strongly endorse a universal requirement across all disciplines',
            reasonFormula: 'Explain that AI impacts every field—from data bias in sociology to copyright in the arts',
            exampleFormula: 'Cite a specific curriculum module, such as auditing fabricated citations and evaluating training data bias',
          },
          topicVocabulary: ['interdisciplinary literacy', 'epistemic vigilance', 'algorithmic bias'],
          sentenceStarters: [
            'I firmly believe that a foundational course in AI literacy and research ethics should be mandatory for...',
            'Regardless of whether a student majors in literature or computer engineering, they must learn to...',
            'Specifically, such a seminar should train freshmen to verify...',
          ],
          sampleAnswer:
            'I firmly believe that a foundational course in AI literacy and research ethics should be mandatory for all incoming freshmen regardless of major. Whether a student studies art history, sociology, or mechanical engineering, automated tools are reshaping how information is generated and evaluated. Specifically, such a course should cultivate epistemic vigilance—teaching students how to cross-check fabricated citations, recognize algorithmic bias in datasets, and understand the boundary between ethical brainstorming and academic plagiarism.',
        },
        {
          id: 'coach_si_q5',
          question:
            'Some critics worry that relying on automated writing and coding assistants will weaken students’ independent critical thinking over time. How can students use these tools without losing their own analytical skills?',
          prepTimeSeconds: 0,
          responseTimeSeconds: 90,
          suggestedPoints: [
            'Acknowledge the risk of cognitive offloading if students use AI passively',
            'Explain the strategy of "human-first drafting and Socratic critique"',
            'Give an example of using AI as a devil’s advocate rather than a ghostwriter',
          ],
          speakingFormula: {
            pointFormula: 'Propose using AI as a Socratic challenger rather than a first-draft generator',
            reasonFormula: 'Explain that mental effort during initial outlining is what builds neural pathways and analytical depth',
            exampleFormula: 'Describe drafting your own argument first, then asking the tool to critique weak assumptions',
          },
          topicVocabulary: ['cognitive offloading', 'intellectual autonomy', 'Socratic sparring partner'],
          sentenceStarters: [
            'The risk of cognitive offloading is very real if students delegate their initial thinking, which is why...',
            'To preserve intellectual autonomy, students should always construct their own outline and thesis before...',
            'For example, treating the tool as a Socratic sparring partner that challenges your counterarguments...',
          ],
          sampleAnswer:
            'The risk of cognitive offloading is very real if students delegate their initial thinking to machines, which is why we must use these tools as a Socratic sparring partner rather than a ghostwriter. To preserve intellectual autonomy, a student should always formulate their own thesis, outline, and initial draft independently, because struggling through complex ideas is what builds analytical muscle. Once that human draft is written, the student can ask an assistant to play devil’s advocate and point out logical gaps, which actually sharpens critical thinking.',
        },
        {
          id: 'coach_si_q6',
          question:
            'Looking ahead ten years, what core human qualities or academic skills do you think will become most valuable for university graduates entering the workforce?',
          prepTimeSeconds: 0,
          responseTimeSeconds: 90,
          suggestedPoints: [
            'Identify 1–2 uniquely human capabilities (ethical judgment, cross-disciplinary synthesis, empathetic leadership)',
            'Explain why routine technical tasks will be commoditized while human judgment appreciates in value',
            'Conclude with how university education should cultivate these qualities',
          ],
          speakingFormula: {
            pointFormula: 'Highlight ethical judgment, cross-disciplinary synthesis, and interpersonal persuasion',
            reasonFormula: 'Explain that as routine technical execution becomes automated, framing the right questions becomes paramount',
            exampleFormula: 'Illustrate how leading a diverse research or clinical team requires empathy and ethical accountability',
          },
          topicVocabulary: ['ethical accountability', 'cross-disciplinary synthesis', 'interpersonal nuance'],
          sentenceStarters: [
            'Over the next decade, as routine technical execution becomes automated, the most prized attributes will be...',
            'Machines can process vast datasets, but they cannot bear ethical accountability or navigate...',
            'Consequently, universities that emphasize collaborative problem-solving and moral reasoning will...',
          ],
          sampleAnswer:
            'Over the next decade, as routine technical drafting and data processing become automated, the most prized graduate attributes will be ethical accountability, cross-disciplinary synthesis, and interpersonal leadership. While algorithms can optimize within existing parameters, they cannot bear moral responsibility for high-stakes medical or policy decisions, nor can they build trust across diverse human teams. Consequently, university graduates who combine technical fluency with deep ethical judgment and persuasive spoken communication will be indispensable leaders.',
        },
      ],
    },
  ],
};

// Aliases for underscore and alternate task type names
COACH_CURATED_BANK['complete_words'] = COACH_CURATED_BANK['complete-words'];
COACH_CURATED_BANK['daily_life'] = COACH_CURATED_BANK['daily-life'];
COACH_CURATED_BANK['reading_academic'] = COACH_CURATED_BANK['reading-academic'];
COACH_CURATED_BANK['reading_passage'] = COACH_CURATED_BANK['reading-academic'];
COACH_CURATED_BANK['reading-passage'] = COACH_CURATED_BANK['reading-academic'];
COACH_CURATED_BANK['reading'] = COACH_CURATED_BANK['reading-academic'];
COACH_CURATED_BANK['listening_choose_response'] = COACH_CURATED_BANK['listening-choose-response'];
COACH_CURATED_BANK['listening_dialogue'] = COACH_CURATED_BANK['listening-dialogue'];
COACH_CURATED_BANK['listening_conversation'] = COACH_CURATED_BANK['listening-dialogue'];
COACH_CURATED_BANK['listening-conversation'] = COACH_CURATED_BANK['listening-dialogue'];
COACH_CURATED_BANK['listening_announcement'] = COACH_CURATED_BANK['listening-announcement'];
COACH_CURATED_BANK['listening_academic_talk'] = COACH_CURATED_BANK['listening-academic-talk'];
COACH_CURATED_BANK['listening_lecture'] = COACH_CURATED_BANK['listening-academic-talk'];
COACH_CURATED_BANK['listening-lecture'] = COACH_CURATED_BANK['listening-academic-talk'];
COACH_CURATED_BANK['writing_build_sentence'] = COACH_CURATED_BANK['build-sentence'];
COACH_CURATED_BANK['writing-build-sentence'] = COACH_CURATED_BANK['build-sentence'];
COACH_CURATED_BANK['write-email'] = COACH_CURATED_BANK['write-email'];
COACH_CURATED_BANK['writing_email'] = COACH_CURATED_BANK['write-email'];
COACH_CURATED_BANK['academic_discussion'] = COACH_CURATED_BANK['academic-discussion'];
COACH_CURATED_BANK['writing_discussion'] = COACH_CURATED_BANK['academic-discussion'];
COACH_CURATED_BANK['speaking_listen_repeat'] = COACH_CURATED_BANK['listen-repeat'];
COACH_CURATED_BANK['speaking-listen-repeat'] = COACH_CURATED_BANK['listen-repeat'];
COACH_CURATED_BANK['speaking_interview'] = COACH_CURATED_BANK['speaking-interview'];

