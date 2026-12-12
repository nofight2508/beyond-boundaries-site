// Real archaeological specimen catalogue, categories, team & partner data

export const CATEGORIES = [
  {
    slug: "artefacts",
    index: "01",
    name: "Artefacts",
    shortDesc: "Ceramics & material culture",
    subtitle: "Portable Material Culture",
    restricted: false,
    description: "Digitized portable ceramics and worked artefacts for typology and surface study."
  },
  {
    slug: "faunal-bones",
    index: "02",
    name: "Faunal Bones",
    shortDesc: "Zooarchaeological reference",
    subtitle: "Zooarchaeology",
    restricted: false,
    description: "Comparative faunal remains from Hong Kong and regional archaeological sites."
  },
  {
    slug: "features",
    index: "03",
    name: "Archaeological Features/Sites",
    shortDesc: "Tombs & site architecture",
    subtitle: "Spatial Architecture",
    restricted: false,
    description: "Metre-scale 3D recordings of architectural structures and excavation contexts."
  },
  {
    slug: "human-bones",
    index: "04",
    name: "Human Bones",
    shortDesc: "Student access required",
    subtitle: "Bioarchaeology",
    restricted: true,
    description: "Human osteological specimens for bioarchaeology teaching (registered students only)."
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
    modelPath: "assets/models/artefact_jar.glb",
    thumbnail: "assets/thumbnails/artefact_jar.png",
    unit: "cm",
    dimsMeters: { x: 0.73, y: 0.59, z: 0.35 },
    summary:
      "A hand-formed Early Minoan ceramic vessel recovered from Koumasa, Crete, preserving traces of mineral-based surface slip and painted decorative bands.",
    professorDefaultNote:
      "Lecture Talking Points (ARCH 3102):\n• Draw attention to the hand-built wall irregularity along the rim (Hotspot #1).\n• Switch to Raking Left lighting and adjust Brightness to ~115% to highlight mineral slip remnants.\n• Discussion prompt: Compare storage capacity and firing atmosphere against Messara Plain domestic wares.",
    restricted: false,
    hotspots: [
      {
        id: "jar-rim",
        label: "Rim & Mouth Profile",
        tag: "Morphology",
        rayOrigin: [0.0, 0.9, 0.3],
        rayTarget: [0.0, 0.2, 0.0],
        cameraOffset: [0.55, 0.45, 0.75],
        description:
          "Slightly everted vessel rim showing wheel-free hand-building irregularities typical of Early Minoan domestic and funerary storage wares."
      },
      {
        id: "jar-paint",
        label: "Painted Surface Slip",
        tag: "Decoration",
        rayOrigin: [0.7, 0.1, 0.7],
        rayTarget: [0.0, 0.0, 0.0],
        cameraOffset: [0.75, 0.15, 0.75],
        description:
          "Remnants of dark iron-oxide painted slip across the vessel shoulder. Switch to Raking Left lighting or Clay mode to inspect underlying burnishing marks."
      },
      {
        id: "jar-base",
        label: "Lower Body & Base Wear",
        tag: "Use-Wear",
        rayOrigin: [-0.5, -0.7, 0.6],
        rayTarget: [0.0, -0.2, 0.0],
        cameraOffset: [-0.65, -0.25, 0.85],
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
    thumbnail: "assets/thumbnails/faunal_cu542.png",
    unit: "cm",
    dimsMeters: { x: 0.136, y: 0.182, z: 0.258 },
    summary:
      "High-resolution photogrammetric scan of a Headgrunt (Pomadasys argenteus) skull from Sam Wan Tsuen, Chek Lap Kok, used in zooarchaeological coastal subsistence analysis.",
    summaryHtml:
      "High-resolution photogrammetric scan of a Headgrunt (<em>Pomadasys argenteus</em>) skull from Sam Wan Tsuen, Chek Lap Kok, used in zooarchaeological coastal subsistence analysis.",
    professorDefaultNote:
      "Zooarchaeology Practical Notes:\n• Ask students to identify the supraoccipital crest (Hotspot #1) diagnostic of Haemulidae.\n• Use the Caliper tool to measure neurocranium length and estimate live fish standard length.\n• Connect to seasonal inshore fishing strategies at Chek Lap Kok.",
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
    scannedBy: "Chris Cheung (Polycam)",
    modelPath: "assets/models/feature_tholos_a.glb",
    thumbnail: "assets/thumbnails/feature_tholos_a.png",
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
    thumbnail: "assets/thumbnails/human_femur.png",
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
    id: "portfolio-chris",
    student: "Chris Cheung",
    programme: "M.A. Anthropology · CUHK",
    year: "2025–2026",
    specimenId: "tholos_a",
    category: "Archaeological Features/Sites",
    title: "Digital Architectural Recording of Early Minoan Funerary Space at Koumasa",
    method: "Polycam Field Photogrammetry · Multi-Tile 2K Texture Atlas",
    excerpt:
      "Large-scale 3D spatial documentation of Tholos Alpha and its adjacent ossuary in southern Crete, preserving metre-scale architectural relationships for virtual fieldwork seminars.",
    fullReport:
      "Conducted during field documentation at Koumasa, Crete, this project captures the full 10.8 m × 9.3 m footprint of Early Minoan Tholos Alpha and its adjoining ossuary. Five tiled texture maps were generated and web-optimized to allow real-time classroom walkthroughs, spatial measurements, and stratigraphic discussion for students unable to visit the excavation site in person.",
    metrics: ["10.8 m × 9.3 m Scale", "5 Texture Atlases", "Koumasa, Crete"]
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
      "Produced in collaboration with Italian bioarchaeological partners (University of Bologna & University of Verona), this student research portfolio documents specimen 15 GRESOP TB12 US82 across 163,514 triangles at true 1:1 metric scale (41.9 cm). By combining raking digital illumination with interactive anatomical hotspots, students can inspect cortical continuity and differential diagnoses for trauma-induced heterotopic ossification.",
    metrics: ["163,514 Triangles", "41.9 cm True Scale", "Grezzana, Italy"]
  }
];

export const TEAM_DATA = {
  faculty: [
    {
      name: "Project Principal Investigator",
      role: "Professor of Archaeology · Department of Anthropology, CUHK",
      affiliation: "The Chinese University of Hong Kong",
      focus: "Bioarchaeology, Aegean & Mediterranean Archaeology, Digital Heritage Pedagogy",
      bio: "Leads the Beyond Boundaries initiative, integrating 3D photogrammetry and interactive osteological collections into undergraduate and postgraduate archaeology seminars at CUHK."
    },
    {
      name: "Bioarchaeology & Osteology Collaborators",
      role: "Partner Faculty & Research Team",
      affiliation: "Università di Bologna & Università degli Studi di Verona",
      focus: "Medieval Italian Bioarchaeology, Grezzana Excavations, Palaeopathology",
      bio: "International academic collaborators providing osteological provenance, excavation context, and joint digital heritage research for Medieval skeletal assemblages from Northern Italy."
    },
    {
      name: "Digital Scholarship & Medical Anatomy Partners",
      role: "Institutional Support",
      affiliation: "CUHK Library & Faculty of Medicine (CU Medicine)",
      focus: "3D Archival Preservation, Anatomical Reference & Teaching Technology",
      bio: "Supporting open digital scholarship workflows, anatomical comparative consultation, and long-term educational technology infrastructure across CUHK."
    }
  ],
  students: [
    {
      name: "Mandy So",
      role: "Student Researcher · Zooarchaeology Digitization",
      affiliation: "Department of Anthropology, CUHK",
      contribution: "3D photogrammetry capture & processing of Headgrunt (<em>Pomadasys argenteus</em>) skull (HKAS-F114) from Sam Wan Tsuen, Chek Lap Kok.",
      specimenId: "faunal_cu542"
    },
    {
      name: "Chris Cheung",
      role: "Student Researcher · Field Photogrammetry",
      affiliation: "Department of Anthropology, CUHK",
      contribution: "Architectural 3D field scanning of Early Minoan Tholos Alpha and Ossuary at Koumasa, Crete.",
      specimenId: "tholos_a"
    },
    {
      name: "Andrew Cai",
      role: "Student Researcher · Osteological Scanning",
      affiliation: "Department of Anthropology, CUHK",
      contribution: "Co-digitized Medieval human right femur (15 GRESOP TB12 US82) from Grezzana, Italy using high-density Abound capture.",
      specimenId: "human_femur"
    },
    {
      name: "Roland Tsang",
      role: "Student Researcher · Osteological Scanning",
      affiliation: "Department of Anthropology, CUHK",
      contribution: "Co-digitized Medieval human right femur (15 GRESOP TB12 US82) and assisted with 3D model calibration.",
      specimenId: "human_femur"
    }
  ]
};

export const PARTNER_LOGOS = [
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
