// Real archaeological specimen catalogue, categories, team & partner data

export const CATEGORIES = [
  {
    slug: "human-bones",
    index: "01",
    name: "Human Bones",
    image: "assets/thumbnails/human_femur.png?v=3",
    shortDesc: "Student access required",
    subtitle: "Bioarchaeology",
    restricted: true,
    description: "Human osteological specimens for bioarchaeology teaching (registered students only)."
  },
  {
    slug: "faunal-bones",
    index: "02",
    name: "Faunal Bones",
    image: "assets/thumbnails/faunal_cu542.png?v=3",
    shortDesc: "Zooarchaeological reference",
    subtitle: "Zooarchaeology",
    restricted: false,
    description: "Comparative faunal remains from Hong Kong and regional archaeological sites."
  },
  {
    slug: "artefacts",
    index: "03",
    name: "Artefacts",
    image: "assets/thumbnails/artefact_jar.png?v=3",
    shortDesc: "Ceramics & material culture",
    subtitle: "Portable Material Culture",
    restricted: false,
    description: "Digitized portable ceramics and worked artefacts for typology and surface study."
  },
  {
    slug: "features",
    index: "04",
    name: "Archaeological Features/Sites",
    image: "assets/thumbnails/feature_tholos_a.png?v=3",
    shortDesc: "Tombs & site architecture",
    subtitle: "Spatial Architecture",
    restricted: false,
    description: "Metre-scale 3D recordings of architectural structures and excavation contexts."
  }
];

export const SPECIMENS = [
  {
    id: "jar",
    category: "Artefacts",
    categorySlug: "artefacts",
    title: "Early Minoan Painted Ceramic Jar",
    sampleNo: "KOU-CER-014",
    site: "Koumasa, Crete, Greece",
    period: "Early Minoan (c. 3000–2000 BCE)",
    objectType: "Jar",
    material: "Painted Ceramic",
    scannedBy: "CUHK Archaeology Field Team (Polycam)",
    modelPath: "assets/models/artefact_jar.glb?v=scale2",
    thumbnail: "assets/thumbnails/artefact_jar.png?v=3",
    defaultCameraDir: [0.12, 0.28, 0.95],
    unit: "cm",
    dimsMeters: { x: 0.183, y: 0.0879, z: 0.1479 },
    summary:
      "A hand-formed Early Minoan ceramic vessel recovered from Koumasa, Crete, preserving traces of mineral-based surface slip and painted decorative bands.",
    professorDefaultNote:
      "Lecture Talking Points (ARCH 3102):\n• Draw attention to the hand-built wall irregularity along the rim (Annotation #1).\n• Switch to Raking Left lighting and adjust Brightness to ~115% to highlight mineral slip remnants.\n• Discussion prompt: Compare storage capacity and firing atmosphere against Messara Plain domestic wares.",
    restricted: false,
    hotspots: [
      {
        id: "jar-rim",
        label: "Rim & Mouth Profile",
        tag: "Morphology",
        rayOrigin: [0.0, 0.226, 0.075],
        rayTarget: [0.0, 0.05, 0.0],
        cameraOffset: [0.138, 0.113, 0.188],
        description:
          "Slightly everted vessel rim showing wheel-free hand-building irregularities typical of Early Minoan domestic and funerary storage wares."
      },
      {
        id: "jar-paint",
        label: "Painted Surface Slip",
        tag: "Decoration",
        rayOrigin: [0.175, 0.025, 0.175],
        rayTarget: [0.0, 0.0, 0.0],
        cameraOffset: [0.188, 0.038, 0.188],
        description:
          "Remnants of dark iron-oxide painted slip across the vessel shoulder. Switch to Raking Left lighting or Clay mode to inspect underlying burnishing marks."
      },
      {
        id: "jar-base",
        label: "Lower Body & Base Wear",
        tag: "Use-Wear",
        rayOrigin: [-0.125, -0.175, 0.15],
        rayTarget: [0.0, -0.05, 0.0],
        cameraOffset: [-0.163, -0.063, 0.213],
        description:
          "Abrasion and mineral encrustation along the lower wall consistent with long-term contact with calcareous Cretan soil."
      }
    ]
  },
  {
    id: "faunal_cu542",
    category: "Faunal Bones",
    categorySlug: "faunal-bones",
    title: "Headgrunt (Pomadasys argenteus) Skull",
    titleHtml: "Headgrunt (<em>Pomadasys argenteus</em>) Skull",
    sampleNo: "HKAS-F114",
    site: "Sam Wan Tsuen, Chek Lap Kok",
    period: "(unknown)",
    speciesHtml: "Headgrunt (<em>Pomadasys argenteus</em>)",
    element: "Skull",
    objectType: "Skull",
    material: "Faunal Bone",
    scannedBy: "Mandy So (Abound)",
    modelPath: "assets/models/faunal_cu542.glb",
    thumbnail: "assets/thumbnails/faunal_cu542.png?v=3",
    defaultCameraDir: [0.95, 0.18, 0.25],
    unit: "cm",
    dimsMeters: { x: 0.136, y: 0.182, z: 0.258 },
    summary:
      "High-resolution photogrammetric scan of a Headgrunt (Pomadasys argenteus) skull from Sam Wan Tsuen, Chek Lap Kok, used in zooarchaeological coastal subsistence analysis.",
    summaryHtml:
      "High-resolution photogrammetric scan of a Headgrunt (<em>Pomadasys argenteus</em>) skull from Sam Wan Tsuen, Chek Lap Kok, used in zooarchaeological coastal subsistence analysis.",
    professorDefaultNote:
      "Zooarchaeology Practical Notes:\n• Ask students to identify the supraoccipital crest (Annotation #1) diagnostic of Haemulidae.\n• Use the Caliper tool to measure neurocranium length and estimate live fish standard length.\n• Connect to seasonal inshore fishing strategies at Chek Lap Kok.",
    restricted: false,
    hotspots: [
      {
        id: "cu542-cranium",
        label: "Neurocranium & Supraoccipital Crest",
        tag: "Osteology",
        rayOrigin: [0.0, 0.5, 0.5],
        rayTarget: [0.0, 0.02, 0.0],
        cameraOffset: [0.22, 0.18, 0.30],
        description:
          "Prominent supraoccipital crest characteristic of Pomadasys argenteus, serving as a key diagnostic landmark in fragmented Hong Kong coastal assemblages."
      },
      {
        id: "cu542-orbit",
        label: "Orbital Margin & Frontal Ridge",
        tag: "Anatomy",
        rayOrigin: [0.5, 0.15, 0.35],
        rayTarget: [0.0, 0.0, 0.02],
        cameraOffset: [0.30, 0.10, 0.22],
        description:
          "Well-preserved orbital rim illustrating bone density variation. Enable Wireframe Overlay to examine how photogrammetry resolves thin cranial lamellae."
      },
      {
        id: "cu542-ventral",
        label: "Ventral Articulation Surface",
        tag: "Morphometrics",
        rayOrigin: [-0.4, -0.35, 0.4],
        rayTarget: [0.0, -0.02, 0.0],
        cameraOffset: [-0.25, -0.12, 0.28],
        description:
          "Toggle the Scale Ruler or Point-to-Point Caliper to take comparative osteometric measurements directly on the 3D surface."
      }
    ]
  },
  {
    id: "tholos_a",
    category: "Archaeological Features/Sites",
    categorySlug: "features",
    title: "Koumasa Tholos Alpha & Ossuary",
    sampleNo: "KOU-FEA-THA",
    site: "Koumasa, Crete, Greece",
    period: "Early Minoan (c. 3000–2000 BCE)",
    objectType: "Circular Communal Tomb & Ossuary",
    material: "Limestone Masonry & Bedrock",
    scannedBy: "Prof. Christina Cheung (Polycam)",
    modelPath: "assets/models/feature_tholos_a.glb",
    thumbnail: "assets/thumbnails/feature_tholos_a.png?v=3",
    defaultCameraDir: [0.45, 0.72, 0.65],
    unit: "m",
    dimsMeters: { x: 10.8, y: 9.33, z: 2.67 },
    summary:
      "3D architectural photogrammetry of Tholos Alpha and its adjacent ossuary at Koumasa in southern Crete—a hallmark Early Minoan circular funerary complex recorded at 1:1 metric scale.",
    professorDefaultNote:
      "Spatial Fieldwork Seminar Notes:\n• Switch lighting to Overhead and enable the metre Scale Ruler.\n• Demonstrate internal chamber diameter vs. wall masonry thickness using the Caliper tool.\n• Discuss collective secondary burial practices between Tholos Alpha and the adjoining ossuary.",
    restricted: false,
    hotspots: [
      {
        id: "tholos-ring",
        label: "Circular Tholos Perimeter Wall",
        tag: "Architecture",
        rayOrigin: [0.0, 8.0, 5.0],
        rayTarget: [0.0, 0.0, 0.0],
        cameraOffset: [6.0, 8.5, 9.5],
        description:
          "Dry-stone circular masonry forming the main funerary chamber of Tholos Alpha, constructed of unworked local limestone blocks."
      },
      {
        id: "tholos-ossuary",
        label: "Adjacent Ossuary Enclosure",
        tag: "Funerary Context",
        rayOrigin: [7.0, 5.5, 4.0],
        rayTarget: [2.2, -0.3, 0.5],
        cameraOffset: [8.5, 5.0, 6.5],
        description:
          "Secondary deposition zone adjacent to the main tholos, associated with multi-generational collective burial practices in Early Minoan Messara."
      },
      {
        id: "tholos-entrance",
        label: "Threshold & Access Orientation",
        tag: "Stratigraphy",
        rayOrigin: [-6.5, 4.5, 5.5],
        rayTarget: [-1.8, -0.4, 0.5],
        cameraOffset: [-7.5, 4.5, 7.5],
        description:
          "Switch to Overhead lighting and enable the Scale Ruler to evaluate chamber orientation, wall preservation, and excavation trench boundaries."
      }
    ]
  },
  {
    id: "human_femur",
    category: "Human Bones",
    categorySlug: "human-bones",
    title: "Medieval Human Right Femur (Pathological)",
    sampleNo: "15 GRESOP TB12 US82",
    site: "Grezzana (Piazza Ederle), Italy",
    period: "Medieval",
    objectType: "Human Right Femur",
    material: "Human Osteological Specimen",
    scannedBy: "Andrew Cai & Roland Tsang (Abound)",
    modelPath: "assets/models/human_femur.glb",
    thumbnail: "assets/thumbnails/human_femur.png?v=3",
    defaultCameraDir: [0.97, 0.22, 0.10],
    unit: "cm",
    dimsMeters: { x: 0.131, y: 0.419, z: 0.079 },
    summary:
      "A complete Medieval human right femur excavated from Grezzana, Italy, exhibiting pronounced abnormal heterotopic bone growth near the posterior proximal shaft—an exceptional teaching specimen for palaeopathology.",
    professorDefaultNote:
      "Palaeopathology Case Seminar (Instructor Only):\n• Differential diagnosis: Post-traumatic myositis ossificans traumatica vs. osteochondroma along the posterior proximal diaphysis (gluteal tuberosity / linea aspera).\n• Switch to Clay Relief + Raking Left lighting to examine cortical continuity and healed muscle avulsion trauma.\n• Total length (41.9 cm) provides an in-class stature estimation exercise using Trotter & Gleser regression.",
    restricted: true,
    hotspots: [
      {
        id: "femur-pathology",
        label: "Abnormal Bone Growth (Proximal Posterior)",
        tag: "Palaeopathology",
        rayOrigin: [0.0, 0.35, -0.09],
        rayTarget: [0.0, 0.0, -0.09],
        cameraOffset: [0.16, 0.16, -0.08],
        description:
          "Pronounced irregular bony exostosis located near the posterior proximal end. Use Raking Left or Raking Right lighting to clearly inspect the trabecular surface texture and base attachment."
      },
      {
        id: "femur-head",
        label: "Proximal Epiphysis & Femoral Neck",
        tag: "Osteology",
        rayOrigin: [0.05, 0.35, -0.17],
        rayTarget: [0.0, 0.0, -0.17],
        cameraOffset: [0.18, 0.18, -0.12],
        description:
          "Proximal articular head and trochanteric region used for estimating biological sex, stature, and biomechanical loading in Medieval populations."
      },
      {
        id: "femur-distal",
        label: "Distal Condyles & Patellar Surface",
        tag: "Morphometrics",
        rayOrigin: [0.0, 0.35, 0.16],
        rayTarget: [0.0, 0.0, 0.16],
        cameraOffset: [0.18, 0.16, 0.14],
        description:
          "Distal femoral condyles. Toggle the Scale Ruler (41.9 cm total length) to estimate living stature using standard European Medieval regression equations."
      }
    ]
  },
  {
    id: "faunal_cu227_dolphin",
    category: "Faunal Bones",
    categorySlug: "faunal-bones",
    title: "Dolphin Vertebra (with Cutmarks)",
    sampleNo: "HKAS-F033 (CU227)",
    site: "Sha Po Tsuen, Lamma Island",
    period: "Six Dynasties",
    speciesHtml: "Dolphin",
    element: "Vertebra",
    objectType: "Vertebra",
    material: "Faunal Bone",
    scannedBy: "Mandy So (Abound)",
    modelPath: "assets/models/faunal_cu227_dolphin.glb?v=scale2",
    thumbnail: "assets/thumbnails/faunal_cu227_dolphin.png?v=3",
    defaultCameraDir: [0.12, 0.34, 0.93],
    unit: "cm",
    dimsMeters: { x: 0.065, y: 0.0288, z: 0.0578 },
    summary:
      "Six Dynasties dolphin vertebra (HKAS-F033 / CU227) excavated from Sha Po Tsuen, Lamma Island, preserving distinct cutmarks indicative of coastal marine mammal processing.",
    professorDefaultNote:
      "Zooarchaeology Practical Notes (HKAS-F033 / CU227):\n• Direct students to inspect the surface cutmarks using Raking Left or Raking Right lighting and Clay Relief mode.\n• Discuss cetacean exploitation and coastal subsistence during the Six Dynasties period at Sha Po Tsuen, Lamma Island.",
    restricted: false,
    hotspots: []
  },
  {
    id: "human_cuhk_cranium",
    category: "Human Bones",
    categorySlug: "human-bones",
    title: "Modern Human Cranium (Vault Removed)",
    sampleNo: "CUHK-human",
    site: "CUHK Anthropology Teaching Collection",
    period: "Modern",
    element: "Cranium with the vault removed",
    objectType: "Cranium (Vault Removed)",
    material: "Human Osteological Specimen",
    scannedBy: "Roland & Minnie (Abound · Edited in Blender)",
    modelPath: "assets/models/human_cuhk_cranium.glb?v=2",
    thumbnail: "assets/thumbnails/human_cuhk_cranium.png?v=3",
    defaultCameraDir: [0.22, 0.14, 0.96],
    unit: "cm",
    dimsMeters: { x: 0.1517, y: 0.1239, z: 0.1738 },
    summary:
      "Modern human cranium with the cranial vault removed from the CUHK teaching collection, exhibiting a suspected slash mark superior to the right eye socket and bilateral absence of third molars (M3).",
    professorDefaultNote:
      "Osteology Teaching Notes (CUHK-human Cranium):\n• Note: Suspected slash mark on top of the right eye socket; missing M3 on both sides.\n• Use Raking lighting or Clay Relief to examine the superior orbital margin and dental arcade.",
    restricted: true,
    hotspots: []
  },
  {
    id: "human_cuhk_l_pelvis",
    category: "Human Bones",
    categorySlug: "human-bones",
    title: "Modern Human Left Pelvis",
    sampleNo: "CUHK-human",
    site: "CUHK Anthropology Teaching Collection",
    period: "Modern",
    element: "Left pelvis",
    objectType: "Left Os Coxae (Pelvis)",
    material: "Human Osteological Specimen",
    scannedBy: "Cheukwing & Andrew (Abound)",
    modelPath: "assets/models/human_cuhk_l_pelvis.glb",
    thumbnail: "assets/thumbnails/human_cuhk_l_pelvis.png?v=3",
    defaultCameraDir: [0.06, 0.28, -0.96],
    unit: "cm",
    dimsMeters: { x: 0.178, y: 0.1023, z: 0.1359 },
    summary:
      "Modern human left os coxae (pelvis) from the CUHK teaching collection, digitized for bioarchaeological sex estimation and age-at-death assessment practicals.",
    professorDefaultNote:
      "Osteology Teaching Notes (CUHK-human Left Pelvis):\n• Examine the greater sciatic notch, auricular surface, and pubic symphysis morphology for biological sex and age-at-death estimation.",
    restricted: true,
    hotspots: []
  },
  {
    id: "human_cuhk_r_pelvis",
    category: "Human Bones",
    categorySlug: "human-bones",
    title: "Modern Human Right Pelvis",
    sampleNo: "CUHK-human",
    site: "CUHK Anthropology Teaching Collection",
    period: "Modern",
    element: "Right pelvis",
    objectType: "Right Os Coxae (Pelvis)",
    material: "Human Osteological Specimen",
    scannedBy: "Susan & Luna (Abound)",
    modelPath: "assets/models/human_cuhk_r_pelvis.glb",
    thumbnail: "assets/thumbnails/human_cuhk_r_pelvis.png?v=3",
    defaultCameraDir: [0.96, 0.28, 0.06],
    unit: "cm",
    dimsMeters: { x: 0.1312, y: 0.1038, z: 0.1903 },
    summary:
      "Modern human right os coxae (pelvis) from the CUHK teaching collection, paired for comparative osteological identification and pelvic sexing exercises.",
    professorDefaultNote:
      "Osteology Teaching Notes (CUHK-human Right Pelvis):\n• Compare the acetabulum, iliac blade, and sciatic notch landmarks against the paired left pelvis specimen.",
    restricted: true,
    hotspots: []
  },
  {
    id: "human_cuhk_r_scapula",
    category: "Human Bones",
    categorySlug: "human-bones",
    title: "Modern Human Right Scapula",
    sampleNo: "CUHK-human",
    site: "CUHK Anthropology Teaching Collection",
    period: "Modern",
    element: "Right scapula",
    objectType: "Right Scapula",
    material: "Human Osteological Specimen",
    scannedBy: "Marie & Lindsay (Abound)",
    modelPath: "assets/models/human_cuhk_r_scapula.glb",
    thumbnail: "assets/thumbnails/human_cuhk_r_scapula.png?v=1",
    defaultCameraDir: [0.72, 0.68, 0.14],
    unit: "cm",
    dimsMeters: { x: 0.1278, y: 0.0659, z: 0.1567 },
    summary:
      "Modern human right scapula from the CUHK Anthropology teaching collection, preserving the scapular spine, acromion, coracoid process, and glenoid cavity for comparative osteology instruction.",
    professorDefaultNote:
      "Osteology Teaching Notes (CUHK-human Right Scapula):\n• Note: Preliminary Abound scan (flagged for future rescanning).\n• Use Raking lighting or Clay Relief to highlight the glenoid fossa, acromion, coracoid process, and subscapular fossa for siding exercises.",
    restricted: true,
    hotspots: []
  },
  {
    id: "human_cuhk_mandible",
    category: "Human Bones",
    categorySlug: "human-bones",
    title: "Modern Human Mandible (Dental Pathology)",
    sampleNo: "CUHK-human",
    site: "CUHK Anthropology Teaching Collection",
    period: "Modern",
    element: "Mandible",
    objectType: "Mandible",
    material: "Human Osteological Specimen",
    scannedBy: "Victoria & Selena (Polycam)",
    modelPath: "assets/models/human_cuhk_mandible.glb?v=scale2",
    thumbnail: "assets/thumbnails/human_cuhk_mandible.png?v=3",
    defaultCameraDir: [0.42, 0.38, 0.82],
    unit: "cm",
    dimsMeters: { x: 0.114, y: 0.0726, z: 0.1132 },
    summary:
      "Modern human mandible showing antemortem loss of one incisor, congenital or antemortem absence of the left third molar (M3), and severe dental caries on the right first molar (M1).",
    professorDefaultNote:
      "Dental Pathology Teaching Notes (CUHK-human Mandible):\n• Missing one incisor (antemortem tooth loss with alveolar resorption).\n• Missing left M3; severe dental caries on right M1.\n• Encourage students to zoom in and use Pan mode to inspect the occlusal caries lesion.",
    restricted: true,
    hotspots: []
  },
  {
    id: "human_sdl24_mandible",
    category: "Human Bones",
    categorySlug: "human-bones",
    title: "Medieval Human Mandible (SDL24 TB18 US934)",
    sampleNo: "SDL24 TB18 US934",
    site: "San Donato de Lamon, Italy",
    period: "Medieval",
    element: "Mandible",
    objectType: "Mandible",
    material: "Human Osteological Specimen",
    scannedBy: "Luna (Abound)",
    modelPath: "assets/models/human_sdl24_mandible.glb",
    thumbnail: "assets/thumbnails/human_sdl24_mandible.png?v=3",
    defaultCameraDir: [0.16, 0.34, 0.93],
    unit: "cm",
    dimsMeters: { x: 0.1149, y: 0.0672, z: 0.0948 },
    summary:
      "Medieval human mandible excavated from San Donato de Lamon, preserving 8 tooth alveoli with 4 teeth still retained in situ.",
    professorDefaultNote:
      "Bioarchaeology Teaching Notes (SDL24 TB18 US934):\n• Note: 8 alveoli with only 4 teeth remaining.\n• Discuss distinguishing postmortem tooth loss (open sharp-rimmed alveoli) from antemortem loss (alveolar remodelling).",
    restricted: true,
    hotspots: []
  },
  {
    id: "human_sdl25_mandible",
    category: "Human Bones",
    categorySlug: "human-bones",
    title: "Medieval Human Left Mandible (SDL25 T27 US973)",
    sampleNo: "SDL25 T27 US973",
    site: "San Donato de Lamon, Italy",
    period: "Medieval",
    element: "L. mandible",
    objectType: "Fragmented Left Mandible",
    material: "Human Osteological Specimen",
    scannedBy: "Victoria (Abound)",
    modelPath: "assets/models/human_sdl25_mandible.glb?v=scale2",
    thumbnail: "assets/thumbnails/human_sdl25_mandible.png?v=3",
    defaultCameraDir: [0.96, 0.26, 0.12],
    unit: "cm",
    dimsMeters: { x: 0.0619, y: 0.0496, z: 0.096 },
    summary:
      "Fragmented Medieval left human mandible from San Donato de Lamon, with the canine and premolar still retained within their alveoli.",
    professorDefaultNote:
      "Bioarchaeology Teaching Notes (SDL25 T27 US973):\n• Note: Fragmented left mandible; canine and premolar still seated in alveoli.\n• Inspect dental wear and fracture edges using Raking lighting and Wireframe Overlay.",
    restricted: true,
    hotspots: []
  },
  {
    id: "human_gresop_r_pelvis",
    category: "Human Bones",
    categorySlug: "human-bones",
    title: "Medieval Human Right Pelvis (15 GRESOP TB12 US82)",
    sampleNo: "15 GRESOP TB12 US82",
    site: "Grezzana, Italy",
    period: "Medieval",
    element: "Right pelvis",
    objectType: "Right Os Coxae (Pelvis)",
    material: "Human Osteological Specimen",
    scannedBy: "Marie & Lindsay (Abound)",
    modelPath: "assets/models/human_gresop_r_pelvis.glb",
    thumbnail: "assets/thumbnails/human_gresop_r_pelvis.png",
    defaultCameraDir: [0.0, 0.12, 1.0],
    unit: "cm",
    dimsMeters: { x: 0.2059, y: 0.1471, z: 0.0972 },
    summary:
      "Medieval human right os coxae (pelvis) excavated from Grezzana, Italy (15 GRESOP TB12 US82), preserving the iliac blade, greater sciatic notch, and acetabular region for bioarchaeological sex and age-at-death assessment.",
    professorDefaultNote:
      "Bioarchaeology Teaching Notes (15 GRESOP TB12 US82 — Right Pelvis):\n• Examine the greater sciatic notch contour, auricular surface, and iliac blade morphology for biological sex and age-at-death estimation.\n• Compare alongside the associated right femur and right ischium from the same Grezzana burial context (TB12 US82).",
    restricted: true,
    hotspots: []
  },
  {
    id: "human_gresop_r_ischium",
    category: "Human Bones",
    categorySlug: "human-bones",
    title: "Medieval Human Right Ischium (15 GRESOP TB12 US82)",
    sampleNo: "15 GRESOP TB12 US82",
    site: "Grezzana, Italy",
    period: "Medieval",
    element: "Right ischium",
    objectType: "Right Ischium",
    material: "Human Osteological Specimen",
    scannedBy: "Andrew & Cheukwing (Abound)",
    modelPath: "assets/models/human_gresop_r_ischium.glb",
    thumbnail: "assets/thumbnails/human_gresop_r_ischium.png",
    defaultCameraDir: [0.0, 0.12, 1.0],
    unit: "cm",
    dimsMeters: { x: 0.0889, y: 0.0724, z: 0.0509 },
    summary:
      "Medieval human right ischium excavated from Grezzana, Italy (15 GRESOP TB12 US82), showing the ischial tuberosity, ischial body, and ramus fragment for comparative pelvic osteology instruction.",
    professorDefaultNote:
      "Bioarchaeology Teaching Notes (15 GRESOP TB12 US82 — Right Ischium):\n• Inspect the ischial tuberosity surface and acetabular margin using Raking lighting or Clay Relief mode.\n• Can be paired in Side-by-Side Compare with the right pelvis (15 GRESOP TB12 US82) to demonstrate os coxae articulation and fragmentation.",
    restricted: true,
    hotspots: []
  },
  {
    id: "human_sdl25_us1008_mandible",
    category: "Human Bones",
    categorySlug: "human-bones",
    title: "Medieval Human Mandible (SDL25 T33 US1008)",
    sampleNo: "SDL25 T33 US1008",
    site: "San Donato de Lamon, Italy",
    period: "Medieval",
    element: "Mandible",
    objectType: "Fragmented Mandible",
    material: "Human Osteological Specimen",
    scannedBy: "CUHK Bioarchaeology Team (Abound)",
    modelPath: "assets/models/human_sdl25_us1008_mandible.glb",
    thumbnail: "assets/thumbnails/human_sdl25_us1008_mandible.png",
    defaultCameraDir: [0.05, 0.45, 1.0],
    unit: "cm",
    dimsMeters: { x: 0.0947, y: 0.0418, z: 0.0596 },
    summary:
      "Fragmented Medieval human mandible from San Donato de Lamon (SDL25 T33 US1008), retaining a single molar with extensive alveolar resorption and no adjacent alveoli nearby.",
    professorDefaultNote:
      "Bioarchaeology Teaching Notes (SDL25 T33 US1008 — Mandible):\n• Note: Fragmented mandible; one molar remaining with no alveoli near it (antemortem tooth loss and alveolar remodelling).\n• Contrast the resorbed posterior alveolar ridge against the open postmortem anterior tooth sockets.",
    restricted: true,
    hotspots: []
  }
];

export const STUDENT_PORTFOLIOS = [
  {
    id: "portfolio-mandy",
    student: "Mandy So",
    programme: "B.A. Anthropology · CUHK",
    year: "2025–2026",
    specimenId: "faunal_cu542",
    category: "Faunal Bones",
    title: "3D Zooarchaeological Documentation of Hong Kong Coastal Fish Remains",
    method: "Abound Mobile Photogrammetry · 4K PBR Texture Pipeline",
    excerpt:
      "Evaluating structured-light and mobile photogrammetry workflows for documenting delicate teleost fish crania (Headgrunt, <em>Pomadasys argenteus</em>, HKAS-F114) excavated from Sam Wan Tsuen, Chek Lap Kok.",
    fullReport:
      "This portfolio investigates rapid, non-destructive 3D capture protocols for fragile Hong Kong zooarchaeological collections. Using Abound multi-pass scanning and Blender mesh calibration, specimen HKAS-F114 (Headgrunt, <em>Pomadasys argenteus</em>) achieved sub-millimetre fidelity across 100,000 polygons with 4K diffuse, normal, roughness, and ambient occlusion maps. The digital model enables remote comparative osteometry for undergraduate zooarchaeology tutorials without risking mechanical damage to the original specimen.",
    metrics: ["100,000 Polygons", "4K PBR Maps", "Sam Wan Tsuen, Chek Lap Kok"]
  },
  {
    id: "portfolio-andrew-roland",
    student: "Andrew Cai & Roland Tsang",
    programme: "B.A. Anthropology · CUHK",
    year: "2025–2026",
    specimenId: "human_femur",
    category: "Human Bones",
    title: "Palaeopathological 3D Analysis of Medieval Femoral Exostosis (Grezzana, Italy)",
    method: "Abound High-Density Capture · Differential Diagnosis Study",
    excerpt:
      "High-resolution osteological digitization of Medieval right femur 15 GRESOP TB12 US82, highlighting abnormal posterior proximal bone proliferation for bioarchaeology teaching.",
    fullReport:
      "Produced in collaboration with Italian bioarchaeological partners (University of Bologna & University of Verona), this student research portfolio documents specimen 15 GRESOP TB12 US82 across 163,514 triangles at true 1:1 metric scale (41.9 cm). By combining raking digital illumination with interactive anatomical annotations, students can inspect cortical continuity and differential diagnoses for trauma-induced heterotopic ossification.",
    metrics: ["163,514 Triangles", "41.9 cm True Scale", "Grezzana, Italy"]
  }
];

export const TEAM_DATA = {
  lead: [
    {
      name: "Prof. Christina Cheung",
      role: "Project Lead · Assistant Professor",
      affiliation: "Department of Anthropology & Department of Earth and Environmental Sciences (by courtesy), The Chinese University of Hong Kong",
      bio: "Anthropological archaeologist and bioarchaeologist specializing in reconstructing past human lifeways, diets, and mobility patterns through stable isotope analysis and osteology. Leads the Beyond Boundaries digital 3D archaeological teaching initiative and digitized Early Minoan Tholos Alpha and Ossuary at Koumasa, Crete.",
      focus: "Bioarchaeology, Stable Isotope Analysis, Palaeodiet & Palaeomobility, Medieval Italy, Prehistoric Hong Kong, Gender Archaeology",
      specimenId: "tholos_a"
    }
  ],
  faculty: [
    {
      name: "CUHK – Teaching Development and Language Enhancement Grant (TDLEG)",
      role: "Funding & Pedagogical Support",
      affiliation: "The Chinese University of Hong Kong"
    },
    {
      name: "CUHK – Faculty of Arts, Research Institute for the Humanities (RiH)",
      role: "Research Institute Collaborator",
      affiliation: "The Chinese University of Hong Kong"
    },
    {
      name: "CUHK – Department of Anthropology",
      role: "Host Academic Department",
      affiliation: "The Chinese University of Hong Kong"
    },
    {
      name: "CUHK – Centre for Archaeology and Cultural Heritage Studies (CACHS)",
      role: "Archaeology & Heritage Research Partner",
      affiliation: "The Chinese University of Hong Kong"
    }
  ],
  students: [
    {
      name: "Mandy So",
      role: "Student Researcher · Zooarchaeology Digitization",
      affiliation: "Department of Anthropology, CUHK",
      contribution: "3D photogrammetry capture & processing of Headgrunt (<em>Pomadasys argenteus</em>) skull (HKAS-F114) from Sam Wan Tsuen, Chek Lap Kok, and Six Dynasties dolphin vertebra with cutmarks (HKAS-F033 / CU227) from Sha Po Tsuen, Lamma Island using Abound.",
      specimenId: "faunal_cu542"
    },
    {
      name: "Andrew Cai",
      role: "Student Researcher · Osteological Scanning",
      affiliation: "Department of Anthropology, CUHK",
      contribution: "Co-digitized Medieval human right femur and right ischium (15 GRESOP TB12 US82) from Grezzana, Italy, and Modern human left pelvis (CUHK-human) using Abound.",
      specimenId: "human_femur"
    },
    {
      name: "Roland Tsang",
      role: "Student Researcher · Osteological Scanning & 3D Editing",
      affiliation: "Department of Anthropology, CUHK",
      contribution: "Co-digitized Medieval human right femur (15 GRESOP TB12 US82) and Modern human cranium with vault removed (CUHK-human) using Abound and Blender post-processing.",
      specimenId: "human_cuhk_cranium"
    },
    {
      name: "Minnie",
      role: "Student Researcher · Osteological Scanning & 3D Editing",
      affiliation: "Department of Anthropology, CUHK",
      contribution: "Co-digitized Modern human cranium with vault removed (CUHK-human) with Roland Tsang using Abound and Blender post-processing.",
      specimenId: "human_cuhk_cranium"
    },
    {
      name: "Cheukwing",
      role: "Student Researcher · Osteological Scanning",
      affiliation: "Department of Anthropology, CUHK",
      contribution: "Co-digitized Modern human left pelvis (CUHK-human) and Medieval human right ischium (15 GRESOP TB12 US82) from Grezzana, Italy, with Andrew Cai using Abound.",
      specimenId: "human_cuhk_l_pelvis"
    },
    {
      name: "Victoria",
      role: "Student Researcher · Osteological Scanning",
      affiliation: "Department of Anthropology, CUHK",
      contribution: "Co-digitized Modern human mandible (CUHK-human) with Selena using Polycam, and digitized fragmented Medieval left mandible (SDL25 T27 US973) from San Donato de Lamon using Abound.",
      specimenId: "human_cuhk_mandible"
    },
    {
      name: "Selena",
      role: "Student Researcher · Osteological Scanning",
      affiliation: "Department of Anthropology, CUHK",
      contribution: "Co-digitized Modern human mandible with dental pathology (CUHK-human) with Victoria using Polycam.",
      specimenId: "human_cuhk_mandible"
    },
    {
      name: "Susan",
      role: "Student Researcher · Osteological Scanning",
      affiliation: "Department of Anthropology, CUHK",
      contribution: "Co-digitized Modern human right pelvis (CUHK-human) from the CUHK teaching collection with Luna using Abound.",
      specimenId: "human_cuhk_r_pelvis"
    },
    {
      name: "Luna",
      role: "Student Researcher · Osteological Scanning",
      affiliation: "Department of Anthropology, CUHK",
      contribution: "Co-digitized Modern human right pelvis (CUHK-human) with Susan and digitized Medieval human mandible (SDL24 TB18 US934) from San Donato de Lamon using Abound.",
      specimenId: "human_sdl24_mandible"
    },
    {
      name: "Marie",
      role: "Student Researcher · Osteological Scanning",
      affiliation: "Department of Anthropology, CUHK",
      contribution: "Co-digitized Modern human right scapula (CUHK-human) and Medieval human right pelvis (15 GRESOP TB12 US82) from Grezzana, Italy, with Lindsay using Abound.",
      specimenId: "human_cuhk_r_scapula"
    },
    {
      name: "Lindsay",
      role: "Student Researcher · Osteological Scanning",
      affiliation: "Department of Anthropology, CUHK",
      contribution: "Co-digitized Modern human right scapula (CUHK-human) and Medieval human right pelvis (15 GRESOP TB12 US82) from Grezzana, Italy, with Marie using Abound.",
      specimenId: "human_cuhk_r_scapula"
    }
  ]
};

export const PARTNER_LOGOS = [
  {
    name: "Department of Anthropology · The Chinese University of Hong Kong",
    src: "assets/logos/anthropology.png"
  },
  {
    name: "Alma Mater Studiorum · Università di Bologna",
    src: "assets/logos/alma.png"
  },
  {
    name: "The Chinese University of Hong Kong Library",
    src: "assets/logos/cu_library.png"
  },
  {
    name: "CU Medicine · The Chinese University of Hong Kong",
    src: "assets/logos/cu_medicine.png"
  },
  {
    name: "Università degli Studi di Verona",
    src: "assets/logos/verona.png"
  }
];
