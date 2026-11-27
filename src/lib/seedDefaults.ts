import {
  AboutContent,
  CategoryItem,
  ContactContent,
  HomeContent,
  ProjectItem,
  ServiceItem,
  SettingsContent,
  TestimonialItem,
} from '../types/portfolio';

export const DEFAULT_BRAND_LOGO_URL = '/assets/aistudio/image_3191fa9f.png';
export const DEFAULT_ABOUT_PHOTO_URL = '/assets/aistudio/TEMPLE_TWINSTA_3c62a353.jpg';
export const DEFAULT_OG_IMAGE_URL =
  '/assets/aistudio/360_F_2177790990_4YFBVhuVFNrn9X7eA9mAq8QduAaH1D8d_d186c985.jpg';

export const DEFAULT_HOME_CONTENT: HomeContent = {
  docType: 'home',
  brandName: 'Temple Sylvester',
  studioName: 'Twinstamedia',
  logoUrl: DEFAULT_BRAND_LOGO_URL,
  headline: 'Identity systems, visual culture, and tactile brand worlds.',
  introduction:
    'Independent graphic designer and brand architect crafting sharp typographic identities, print artifacts, and digital experiences with enduring clarity.',
  navSelectedDesc: 'Explore my creative work.',
  navServicesDesc: 'What I do and how I help.',
  navAboutDesc: 'My background and approach.',
  navContactDesc: "Let's work together.",
  footerText: 'Twinstamedia — Independent Brand Identity & Graphic Design Studio.',
};

export const DEFAULT_ABOUT_CONTENT: AboutContent = {
  docType: 'about',
  fullName: 'Temple Sylvester',
  roleTitle: 'Brand Identity & Graphic Designer · Twinstamedia',
  profilePhotoUrl: DEFAULT_ABOUT_PHOTO_URL,
  aboutIntro:
    'I partner with founders, cultural institutions, and studios to shape unmistakable visual identities built to outlast trends.',
  biography:
    'Over the past decade across editorial print, packaging, and digital product design, my practice at Twinstamedia has centered on stripping away visual noise until only the defining idea remains. Every engagement begins with strategic positioning, followed by bespoke typography, material tactile testing, and cohesive digital execution.\n\nEach collaboration is tailored closely to the client’s audience and commercial ambitions, uniting tactile craft with disciplined visual architecture.',
  philosophy:
    'Restraint creates presence. When form, typography, and negative space are calibrated with precision, a single crimson stroke or embossed seal speaks louder than a crowded layout.',
  experience: [
    'Principal Brand Designer — Twinstamedia (2021 – Present)',
    'Senior Visual Designer — Atelier Nord (2018 – 2021)',
    'Graphic & Editorial Designer — Form & Matter Press (2015 – 2018)',
  ],
  skills: [
    'Brand Architecture',
    'Visual Identity Systems',
    'Custom Logotype & Wordmarks',
    'Editorial & Print Direction',
    'Packaging Design',
    'Campaign Art Direction',
    'UI/UX Interface Design',
    'Motion Storyboarding',
  ],
  tools: [
    'Adobe Illustrator',
    'Adobe InDesign',
    'Adobe Photoshop',
    'Figma',
    'Adobe After Effects',
    'Cinema 4D',
    'Glyphs',
    'Lightroom Classic',
  ],
  location: 'London · Available Worldwide',
  availability: 'Accepting select commissions',
};

export const DEFAULT_CONTACT_CONTENT: ContactContent = {
  docType: 'contact',
  email: '',
  whatsapp: '',
  linkedin: '',
  behance: '',
  instagram: '',
  otherLinks: [],
};

export const DEFAULT_SETTINGS_CONTENT: SettingsContent = {
  docType: 'settings',
  brandName: 'Temple Sylvester',
  studioName: 'Twinstamedia',
  logoUrl: DEFAULT_BRAND_LOGO_URL,
  seoTitle: 'Temple Sylvester · Twinstamedia — Brand Identity & Graphic Design Studio',
  seoDescription:
    'Explore selected brand identity systems, art direction, editorial design, and digital experiences by Temple Sylvester (Twinstamedia).',
  ogImage: DEFAULT_OG_IMAGE_URL,
  ogSiteName: 'Twinstamedia — Temple Sylvester',
  twitterCard: 'summary_large_image',
};

export const DEFAULT_TESTIMONIALS: TestimonialItem[] = [
  {
    id: 'test-aether-architects',
    quote:
      'Temple Sylvester stripped away every unnecessary ornament until our architectural identity felt carved out of basalt and light. Our tender win rate climbed immediately after launching the new monograph and stationery system.',
    authorName: 'Henrik Lindqvist',
    authorRole: 'Founding Partner',
    company: 'Aether Architects',
    projectTitle: 'Aether Architects — Tactile Identity System',
    sortOrder: 1,
    visible: true,
  },
  {
    id: 'test-neue-konkrete',
    quote:
      'Twinstamedia brought rare Swiss typographic discipline to our exhibition cycle. With just two spot inks, the poster architecture turned transit corridors and raw concrete galleries into an unmistakable visual event.',
    authorName: 'Clara Vetter',
    authorRole: 'Curatorial Director',
    company: 'Kunsthalle Zürich Archive',
    projectTitle: 'Neue Konkrete — Exhibition Poster Series',
    sortOrder: 2,
    visible: true,
  },
  {
    id: 'test-aethelred',
    quote:
      'From tactile rigid cartons to the hand-stamped crimson wax seal, every physical touchpoint was engineered for shelf presence under dim boutique lighting. Stockists noticed the difference on day one.',
    authorName: 'Miriam Okafor',
    authorRole: 'Creative Founder',
    company: 'Aethelred Botanicals',
    projectTitle: 'Aethelred — Reserve Apothecary Packaging',
    sortOrder: 3,
    visible: true,
  },
  {
    id: 'test-form-matter',
    quote:
      'Bridging a 280-page cloth-bound monograph with an effortless dark-mode tablet archive without losing editorial pacing is no small feat. Temple delivered both with surgical clarity.',
    authorName: 'Julian Vance',
    authorRole: 'Senior Editor',
    company: 'Form & Matter Press',
    projectTitle: 'Architectural Form — Print & Digital Flagship',
    sortOrder: 4,
    visible: true,
  },
];

export const DEFAULT_CATEGORIES: CategoryItem[] = [
  {
    id: 'brand-identity',
    name: 'Brand Identity',
    slug: 'brand-identity',
    description: 'Comprehensive visual identities, logotypes, and brand systems.',
    sortOrder: 1,
  },
  {
    id: 'advertising-design',
    name: 'Advertising Design',
    slug: 'advertising-design',
    description: 'High-impact campaign visuals and directional art systems.',
    sortOrder: 2,
  },
  {
    id: 'social-media-design',
    name: 'Social Media Design',
    slug: 'social-media-design',
    description: 'Modular editorial templates and digital campaign storytelling.',
    sortOrder: 3,
  },
  {
    id: 'print-production',
    name: 'Print & Production',
    slug: 'print-production',
    description: 'Monographs, tactile stationery, packaging, and foil production.',
    sortOrder: 4,
  },
  {
    id: 'digital-design',
    name: 'Digital Design',
    slug: 'digital-design',
    description: 'Web experiences, interactive showcases, and art-directed interfaces.',
    sortOrder: 5,
  },
  {
    id: 'ui-ux-design',
    name: 'UI/UX Design',
    slug: 'ui-ux-design',
    description: 'Human-centered product systems, wireframes, and design tokens.',
    sortOrder: 6,
  },
  {
    id: 'photography-manipulation',
    name: 'Photography & Photo Manipulation',
    slug: 'photography-manipulation',
    description: 'Studio retouching, archival restoration, and composite imagery.',
    sortOrder: 7,
  },
  {
    id: 'motion-graphics',
    name: 'Motion Graphics',
    slug: 'motion-graphics',
    description: 'Kinetic typography, brand stings, and spatial transition direction.',
    sortOrder: 8,
  },
];

export const DEFAULT_SERVICES: ServiceItem[] = [
  {
    id: 'srv-brand-identity',
    title: 'Brand Identity Design',
    description:
      'End-to-end visual identity systems encompassing logotypes, bespoke marks, colour architecture, typographic hierarchies, and comprehensive brand guidelines.',
    iconName: 'Compass',
    sortOrder: 1,
    visible: true,
  },
  {
    id: 'srv-graphic-design',
    title: 'Graphic Design',
    description:
      'Editorial layouts, exhibition posters, publication design, and visual communication artifacts crafted with Swiss grid discipline.',
    iconName: 'Layers',
    sortOrder: 2,
    visible: true,
  },
  {
    id: 'srv-advertising-campaign',
    title: 'Advertising & Campaign Design',
    description:
      'Cohesive launch campaigns spanning print, out-of-home billboards, and digital key visuals built around a singular narrative hook.',
    iconName: 'Sparkles',
    sortOrder: 3,
    visible: true,
  },
  {
    id: 'srv-web-design',
    title: 'Web Design',
    description:
      'Bespoke editorial websites, interactive product showcases, and responsive digital flagship experiences with intentional motion.',
    iconName: 'Globe',
    sortOrder: 4,
    visible: true,
  },
  {
    id: 'srv-ui-ux',
    title: 'UI/UX Design',
    description:
      'Structured interface architectures, component libraries, and user journeys balancing aesthetic restraint with effortless usability.',
    iconName: 'LayoutGrid',
    sortOrder: 5,
    visible: true,
  },
  {
    id: 'srv-print-visual',
    title: 'Print & Visual Media',
    description:
      'Tactile packaging, embossed stationery, foil stamping specifications, and press-ready production oversight.',
    iconName: 'BookOpen',
    sortOrder: 6,
    visible: true,
  },
  {
    id: 'srv-photo-restoration',
    title: 'Photo Restoration & Manipulation',
    description:
      'Precision retouching, archival photograph restoration, colour grading, and surreal editorial compositing.',
    iconName: 'Image',
    sortOrder: 7,
    visible: true,
  },
  {
    id: 'srv-motion-graphics',
    title: 'Motion Graphics',
    description:
      'Kinetic brand expressions, title sequences, and smooth micro-interaction choreography for digital products and campaigns.',
    iconName: 'Film',
    sortOrder: 8,
    visible: true,
  },
];

export const DEFAULT_PROJECTS: ProjectItem[] = [
  {
    id: 'aether-architects-identity',
    title: 'Aether Architects — Tactile Identity System',
    slug: 'aether-architects-identity',
    client: 'Aether Architects',
    categoryId: 'brand-identity',
    categoryName: 'Brand Identity',
    year: '2025',
    shortDescription:
      'Architectural stationery, blind-debossed wordmark, and crimson edge-painted correspondence suite for an avant-garde structural practice.',
    overview:
      'Aether Architects sought an identity system that echoed the permanence of basalt stone and the precision of steel tension joints. We developed a geometric stencil-free wordmark paired with heavyweight cotton black stock and crimson-foiled edges.',
    objectives:
      'Establish immediate recognition across physical project tenders, site signage, and architectural monographs while maintaining minimal reproduction overhead.',
    creativeDirection:
      'Low-key materiality: matte obsidian papers, blind letterpress impression, and restrained metallic copper/crimson edge detailing.',
    designStrategy:
      'Centered on a modular 12-column blueprint grid that scales seamlessly from a 55x85mm calling card to a 320-page hardcover monograph.',
    logoNotes:
      'Constructed with subtle optical ink traps at acute intersections so small blind-debossed impressions stay razor-sharp on uncoated cotton stock.',
    typographyNotes:
      'Bricolage Grotesque for architectural display headers paired with Plus Jakarta Sans for specifications and tabular index coordinates.',
    brandApplications:
      'Business cards with crimson edge gilding, blueprint folders, presentation binders, digital portfolio architecture.',
    colorPalette: ['#170000 · Near-Black Red', '#690000 · Deep Crimson', '#AA0000 · Scarlet Edge', '#FAF6F6 · Limestone'],
    coverImageUrl: '/src/assets/images/project_obsidian_identity_1795194779223.jpg',
    galleryItems: [
      {
        url: '/src/assets/images/project_obsidian_identity_1795194779223.jpg',
        caption: 'Blind-debossed obsidian stationery suite with crimson foil edge.',
      },
      {
        url: '/src/assets/images/project_atelier_editorial_1795194778867.jpg',
        caption: 'Monograph spread and companion digital exhibition index.',
      },
      {
        url: '/src/assets/images/project_kinetic_poster_1795194778954.jpg',
        caption: 'Architectural signage and exhibition wayfinding application.',
      },
    ],
    performanceMetrics: [
      { label: 'Engagement', score: 92, unit: '%' },
      { label: 'Impact', score: 88, unit: '%' },
      { label: 'Brand Recall', score: 95, unit: '%' },
      { label: 'Tender Win Lift', score: 74, unit: '%' },
    ],
    status: 'published',
    featured: true,
    sortOrder: 1,
  },
  {
    id: 'zurich-concrete-typografie',
    title: 'Neue Konkrete — Exhibition Poster Series',
    slug: 'zurich-concrete-typografie',
    client: 'Kunsthalle Zürich Archive',
    categoryId: 'print-production',
    categoryName: 'Print & Production',
    year: '2025',
    shortDescription:
      'Constructivist Swiss exhibition poster cycle balancing asymmetric crimson geometry against raw gallery concrete.',
    overview:
      'A kinetic poster and wayfinding campaign celebrating mid-century geometric abstraction through contemporary asymmetrical grid tensions.',
    objectives:
      'Command attention across indoor museum corridors and city-scale transit columns using strictly two spot inks on archival warm stock.',
    creativeDirection:
      'High-contrast crimson and bone-white modular blocks anchored by tight condensed grotesque headlines.',
    designStrategy:
      'Each poster variation rotates the central typographic axis by 15 degrees while keeping date and venue coordinates locked to the lower baseline.',
    logoNotes:
      'Custom geometric monogram built from interlocking rectangular proportions derived from the exhibition floorplan.',
    typographyNotes:
      'Tight-tracked Neo-Grotesque headlines set at steep diagonal tensions against tabular exhibition dates.',
    brandApplications:
      'F4 street posters, gallery wall vinyl, exhibition catalogue cover, digital ticket stubs.',
    colorPalette: ['#C8102E · Vermilion Ink', '#EAE4D8 · Warm Cotton', '#141416 · Carbon Black'],
    coverImageUrl: '/src/assets/images/project_kinetic_poster_1795194778954.jpg',
    galleryItems: [
      {
        url: '/src/assets/images/project_kinetic_poster_1795194778954.jpg',
        caption: 'Framed F4 lithograph print installed on raw board-formed concrete.',
      },
      {
        url: '/src/assets/images/project_atelier_editorial_1795194778867.jpg',
        caption: 'Companion exhibition monograph and grid documentation.',
      },
    ],
    performanceMetrics: [
      { label: 'Engagement', score: 89, unit: '%' },
      { label: 'Impact', score: 94, unit: '%' },
      { label: 'Footfall Lift', score: 81, unit: '%' },
      { label: 'Print Retention', score: 86, unit: '%' },
    ],
    status: 'published',
    featured: true,
    sortOrder: 2,
  },
  {
    id: 'aethelred-botanical-packaging',
    title: 'Aethelred — Reserve Apothecary Packaging',
    slug: 'aethelred-botanical-packaging',
    client: 'Aethelred Botanicals',
    categoryId: 'brand-identity',
    categoryName: 'Brand Identity',
    year: '2024',
    shortDescription:
      'Low-key matte glass vessel, rigid charcoal carton, and hand-stamped crimson wax seal for a small-batch botanical oil.',
    overview:
      'Aethelred required packaging that stood apart from clinical white skincare shelves by embracing nocturnal botanical restraint and apothecary heritage.',
    objectives:
      'Create an unboxing ritual that communicates artisanal scarcity and elevates shelf presence under dim boutique lighting.',
    creativeDirection:
      'Tonal black-on-black typography revealed through directional light, anchored by a singular deep crimson wax crest.',
    designStrategy:
      'Paired engraved serif wordmarks with clinical batch-numbered metadata so tradition and formulation rigour coexist.',
    logoNotes:
      'Bespoke flared serif capitals matched with a botanical sprig crest cast into a custom brass wax stamp.',
    typographyNotes:
      'Classic Roman proportions for the brand mark paired with clean grotesque dosage and origin notes.',
    brandApplications:
      '30ml matte glass dropper, rigid flute carton, embossed batch seal, boutique counter display plinth.',
    colorPalette: ['#0B0B0E · Matte Obsidian', '#262523 · Smoked Charcoal', '#8B1E24 · Wax Crimson'],
    coverImageUrl: '/src/assets/images/project_monolith_packaging_1795194779390.jpg',
    galleryItems: [
      {
        url: '/src/assets/images/project_monolith_packaging_1795194779390.jpg',
        caption: 'Rigid charcoal carton and matte black vessel with custom crimson wax seal.',
      },
      {
        url: '/src/assets/images/project_obsidian_identity_1795194779223.jpg',
        caption: 'Tactile stock calibration and foil detail study.',
      },
    ],
    performanceMetrics: [
      { label: 'Engagement', score: 91, unit: '%' },
      { label: 'Impact', score: 87, unit: '%' },
      { label: 'Shelf Recall', score: 93, unit: '%' },
      { label: 'Reorder Rate', score: 78, unit: '%' },
    ],
    status: 'published',
    featured: true,
    sortOrder: 3,
  },
  {
    id: 'architectural-form-monograph',
    title: 'Architectural Form — Print & Digital Flagship',
    slug: 'architectural-form-monograph',
    client: 'Form & Matter Press',
    categoryId: 'digital-design',
    categoryName: 'Digital Design',
    year: '2024',
    shortDescription:
      'Synchronized hardcover monograph and dark-mode tablet reading experience bridging physical architectural sketches with interactive indexes.',
    overview:
      'A dual-medium commission uniting a 280-page hardcover treatise on brutalist spatial composition with an interactive companion archive for tablets.',
    objectives:
      'Preserve the editorial pacing and crimson margin rules of the printed book inside a fluid digital interface.',
    creativeDirection:
      'Clean alabaster spreads in print contrasted against obsidian dark surfaces on screen, unified by crimson structural rules.',
    designStrategy:
      'Shared typographic scale and numbering taxonomy across both print folios and digital route slugs.',
    typographyNotes:
      'Expressive grotesque titles paired with disciplined multi-column body measure for extended architectural reading.',
    brandApplications:
      'Hardcover cloth-bound book, responsive tablet archive, bookmark slipcase.',
    colorPalette: ['#170000 · Screen Obsidian Red', '#AA0000 · Structural Rule', '#FAF6F6 · Archival Paper'],
    coverImageUrl: '/src/assets/images/project_atelier_editorial_1795194778867.jpg',
    galleryItems: [
      {
        url: '/src/assets/images/project_atelier_editorial_1795194778867.jpg',
        caption: 'Print monograph spread paired with companion dark-mode tablet index.',
      },
      {
        url: '/src/assets/images/project_kinetic_poster_1795194778954.jpg',
        caption: 'Architectural grid poster extension for gallery launch.',
      },
    ],
    performanceMetrics: [
      { label: 'Engagement', score: 85, unit: '%' },
      { label: 'Impact', score: 90, unit: '%' },
      { label: 'Reader Depth', score: 88, unit: '%' },
      { label: 'Edition Sell-Through', score: 96, unit: '%' },
    ],
    status: 'published',
    featured: false,
    sortOrder: 4,
  },
];
