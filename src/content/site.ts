/**
 * Centralised homepage content.
 *
 * Everything here is PLACEHOLDER content for v0.1 unless noted otherwise.
 * The shapes below are intentionally simple so they can later be swapped
 * for data fetched from a CMS without touching the section components.
 */

export type NavLink = {
  label: string;
  href: string;
  /** Off-site destination: opens in a new tab. */
  external?: boolean;
  /** Pages that sit under this one, listed beneath it in the menus. */
  children?: NavLink[];
};

/** A top-level menu item. With `children` it opens a dropdown. */
export type NavItem = NavLink;

export type Photo = { src: string; alt: string };

export type Activity = {
  title: string;
  description: string;
  tags: string[];
  image: Photo;
};

export type CommitteeMember = {
  name: string;
  role: string;
  session: string;
  /** Leave undefined to render the placeholder portrait. */
  image?: Photo;
};

export type PublicationEntry = { title: string; author: string; issue: string };

export type Publication = {
  slug: string;
  abbreviation: string;
  title: string;
  description: string;
  coverTone: "forest" | "charcoal";
  /** How many placeholder issue covers to show in the carousel. */
  issueCount: number;
  entries: PublicationEntry[];
  href: string;
};

export type EventItem = {
  slug: string;
  status: "upcoming" | "past";
  title: string;
  category: string;
  /** ISO 8601 with Dhaka offset. */
  date: string;
  time: string;
  venue: string;
  description: string;
  image: Photo;
  href: string;
};

export type GalleryItem = Photo & { caption: string; year: string };

/** Temporary Unsplash helper — replace with local /public images later. */
const unsplash = (id: string, w = 1800) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;

export const site = {
  name: "Economics Study Center",
  shortName: "ESCDU",
  university: "University of Dhaka",
  department: "Department of Economics",
  established: 1973,
  motto: ["Decipher the data.", "Go beyond the graphs."],
};

/**
 * Official ESCDU logo assets (supplied by the club), in /public/brand.
 * - logo:      original lockup, black lettering — for light backgrounds
 * - logoLight: official reversed variant, ivory lettering — for dark backgrounds
 *              (generated from the original by recolouring only the lettering)
 * - mark:      the axis-and-curve symbol alone
 */
export const brand = {
  logo: {
    src: "/brand/escdu-logo.png",
    width: 1800,
    height: 426,
    alt: "Economics Study Center, University of Dhaka",
  },
  logoLight: {
    src: "/brand/escdu-logo-light.png",
    width: 1800,
    height: 426,
    alt: "Economics Study Center, University of Dhaka",
  },
  mark: { src: "/brand/escdu-mark.png", width: 862, height: 951, alt: "ESCDU logo mark" },
};

/** Summit editions, newest first. */
export const summitLinks: NavLink[] = [
  { label: "5th Summit, 2024", href: "/summits/2024" },
  { label: "4th Summit, 2022", href: "/summits/2022" },
  { label: "3rd Summit, 2020", href: "/summits/2020" },
];

/** The disciplines of the ESC Book Archive. */
export const bookLinks: NavLink[] = [
  { label: "Microeconomics", href: "/book-archive/microeconomics" },
  { label: "Macroeconomics", href: "/book-archive/macroeconomics" },
  { label: "Development Economics", href: "/book-archive/development-economics" },
  { label: "Behavioral Economics", href: "/book-archive/behavioral-economics" },
  { label: "Political Economy", href: "/book-archive/political-economy" },
];

export const navItems: NavItem[] = [
  { label: "Home", href: "/" },
  {
    label: "About",
    href: "/about",
    children: [
      { label: "About ESCDU", href: "/about" },
      { label: "Executive Committee", href: "/executive-committee" },
      { label: "Hall of Fame", href: "/hall-of-fame" },
      { label: "Announcements", href: "/announcements" },
      { label: "Fairwork Pledge", href: "/fairwork-pledge" },
    ],
  },
  {
    label: "Events",
    href: "/events",
    children: [
      { label: "News & Events", href: "/events" },
      { label: "Bangladesh Economics Summit", href: "/summits", children: summitLinks },
    ],
  },
  {
    label: "Publications",
    href: "/publications",
    children: [
      { label: "Ceteris Paribus & BSDED", href: "/publications" },
      { label: "ESC Blog", href: "/blog" },
      { label: "Monthly Digest", href: "/monthly-digest" },
    ],
  },
  { label: "Gallery", href: "/gallery" },
  {
    label: "Resources",
    href: "/resources",
    children: [
      { label: "Study Resources", href: "/resources" },
      { label: "Research", href: "/research" },
      { label: "ESC Research Portal", href: "https://escdu.github.io/escrp/", external: true },
      { label: "Digital Library", href: "/digital-library" },
      { label: "Book Archive", href: "/book-archive", children: bookLinks },
    ],
  },
  { label: "Contact", href: "/contact" },
];

/** Copy for the routes that are still placeholders. */
export const pageIntros = {
  about: {
    eyebrow: "About ESCDU",
    title: "About the Economics Study Center",
    description:
      "The story, mission and people of the Economics Study Center, University of Dhaka — established 1973.",
  },
  events: {
    eyebrow: "Events",
    title: "Events",
    description: "Seminars, workshops, discussions and competitions organised by ESCDU.",
  },
  publications: {
    eyebrow: "Publications",
    title: "Publications",
    description:
      "Ceteris Paribus (CETPAR) and the Bangladesh Students’ Digest on Economics and Development (BSDED).",
  },
  gallery: {
    eyebrow: "Memory Lane",
    title: "Gallery",
    description: "Photographs from ESCDU events and activities through the years.",
  },
  resources: {
    eyebrow: "Study Resources",
    title: "Resources",
    description: "Reading lists, study materials and useful links for students of economics.",
  },
  contact: {
    eyebrow: "Contact",
    title: "Get in touch",
    description: "Reach the Economics Study Center at the Department of Economics, University of Dhaka.",
  },
  executiveCommittee: {
    eyebrow: "About ESCDU",
    title: "Executive Committee",
    description: "The members of the current executive committee of the Economics Study Center.",
  },
  hallOfFame: {
    eyebrow: "About ESCDU",
    title: "Hall of Fame",
    description: "The past executive committees of the Economics Study Center, year by year.",
  },
  announcements: {
    eyebrow: "About ESCDU",
    title: "Announcements",
    description: "Notices from the Center, including calls for papers and calls for write-ups.",
  },
  fairworkPledge: {
    eyebrow: "About ESCDU",
    title: "Fairwork Pledge Supporter",
    description:
      "The Center’s pledge as a Fairwork Supporter, for a fairer future of work in the digital platform economy.",
  },
  summits: {
    eyebrow: "Events",
    title: "Bangladesh Economics Summit",
    description: "The summit organised by the Economics Study Center, edition by edition.",
  },
  blog: {
    eyebrow: "Publications",
    title: "ESC Blog",
    description: "Articles and write-ups on economics, published by the Economics Study Center.",
  },
  monthlyDigest: {
    eyebrow: "Publications",
    title: "Monthly Digest",
    description: "The ESC Monthly Digest, issue by issue.",
  },
  research: {
    eyebrow: "Resources",
    title: "Research",
    description: "Research published by the Economics Study Center.",
  },
  digitalLibrary: {
    eyebrow: "Resources",
    title: "Digital Library",
    description: "Documents from the Economics Study Center to read and download.",
  },
  // Themes and dates are from the summits’ own banners.
  summit2024: {
    eyebrow: "Bangladesh Economics Summit",
    title: "5th Bangladesh Economics Summit",
    description:
      "4IR: Navigating the Challenges and Opportunities of the New Industrial Revolution. 15–17 February 2024.",
  },
  summit2022: {
    eyebrow: "Bangladesh Economics Summit",
    title: "4th Bangladesh Economics Summit",
    description:
      "Economics of Change: Developing in a Dynamic World. 24 February – 3 March 2022.",
  },
  summit2020: {
    eyebrow: "Bangladesh Economics Summit",
    title: "3rd Bangladesh Economics Summit",
    description:
      "The Impact of COVID-19: Exposing the Fault Lines of Bangladesh Economy. 12–19 September 2020.",
  },
  bookArchive: {
    eyebrow: "Resources",
    title: "Book Archive",
    description:
      "Economics books by discipline, each with a synopsis, where to find it and its price range.",
  },
  microeconomics: {
    eyebrow: "Book Archive",
    title: "Microeconomics",
    description:
      "Books on microeconomics from the ESC Book Archive: synopses, where to find them and price ranges.",
  },
  macroeconomics: {
    eyebrow: "Book Archive",
    title: "Macroeconomics",
    description:
      "Books on macroeconomics from the ESC Book Archive: synopses, where to find them and price ranges.",
  },
  developmentEconomics: {
    eyebrow: "Book Archive",
    title: "Development Economics",
    description:
      "Books on development economics from the ESC Book Archive: synopses, where to find them and price ranges.",
  },
  behavioralEconomics: {
    eyebrow: "Book Archive",
    title: "Behavioral Economics",
    description:
      "Books on behavioral economics from the ESC Book Archive: synopses, where to find them and price ranges.",
  },
  politicalEconomy: {
    eyebrow: "Book Archive",
    title: "Political Economy",
    description:
      "Books on political economy from the ESC Book Archive: synopses, where to find them and price ranges.",
  },
} satisfies Record<string, { eyebrow: string; title: string; description: string }>;

export const hero = {
  lead: "A home for economic inquiry within the Department of Economics, University of Dhaka — since 1973.",
  /** Statement written inside the logo's axes as the hero scrolls away. */
  closingStatement: "Since 1973, at the heart of the University of Dhaka.",
  /** Concepts for the continuous ticker (vocabulary, not data). */
  concepts: [
    "Opportunity cost",
    "Elasticity",
    "Comparative advantage",
    "Marginal utility",
    "Gini coefficient",
    "Purchasing power parity",
    "Market equilibrium",
    "Human development",
    "Public goods",
    "Ceteris paribus",
  ],
  themes: [
    "Macroeconomics",
    "Development Economics",
    "Public Policy",
    "Econometrics",
    "Political Economy",
    "Behavioural Economics",
    "International Trade",
    "Economic History",
  ],
};

export const intro = {
  heading: "A home for economic inquiry at the University of Dhaka.",
  paragraphs: [
    "The Economics Study Center (ESCDU) was established in 1973 and is associated with the Department of Economics, University of Dhaka.",
    "Placeholder copy: an official overview of the Center’s mission, history and role within the Department will be provided here. This paragraph should describe what the Center does and who it serves.",
  ],
  facts: [
    { label: "Established", value: "1973" },
    { label: "Affiliation", value: "Department of Economics, University of Dhaka" },
    { label: "Mission", value: "Official mission statement to be added" },
  ],
};

export const activities: Activity[] = [
  {
    title: "Academic Discussions",
    description:
      "Placeholder: open discussions where students examine economic questions, theories and current debates together.",
    tags: ["Discussion circles", "Debates"],
    image: {
      src: unsplash("1517048676732-d65bc937f952", 1400),
      alt: "Placeholder: students in discussion around a table",
    },
  },
  {
    title: "Research & Publications",
    description:
      "Placeholder: student writing and research shared through the Center’s publications.",
    tags: ["CETPAR", "BSDED"],
    image: {
      src: unsplash("1481627834876-b7833e8f5570", 1400),
      alt: "Placeholder: shelves of books in a library",
    },
  },
  {
    title: "Seminars & Workshops",
    description:
      "Placeholder: talks and hands-on sessions on economic analysis, data and research methods.",
    tags: ["Guest lectures", "Skills sessions"],
    image: {
      src: unsplash("1540575467063-178a50c2df87", 1400),
      alt: "Placeholder: an audience attending a seminar",
    },
  },
  {
    title: "Student Engagement",
    description:
      "Placeholder: programmes and events that bring students across batches together.",
    tags: ["Competitions", "Community"],
    image: {
      src: unsplash("1522202176988-66273c2fd55f", 1400),
      alt: "Placeholder: a group of students working together",
    },
  },
];

export const committee: CommitteeMember[] = Array.from({ length: 8 }, () => ({
  name: "Member Name",
  role: "Position Title",
  session: "Session 20XX–XX",
}));

export const committeeHref = "/executive-committee";

export const publications: Publication[] = [
  {
    slug: "cetpar",
    abbreviation: "CETPAR",
    title: "Ceteris Paribus",
    description:
      "Placeholder: an official description of Ceteris Paribus — its scope, audience and editorial focus — will appear here.",
    coverTone: "forest",
    issueCount: 3,
    href: "/publications",
    entries: [
      { title: "Article title placeholder", author: "Author Name", issue: "Vol. —, Issue —" },
      { title: "Article title placeholder", author: "Author Name", issue: "Vol. —, Issue —" },
      { title: "Article title placeholder", author: "Author Name", issue: "Vol. —, Issue —" },
    ],
  },
  {
    slug: "bsded",
    abbreviation: "BSDED",
    title: "Bangladesh Students’ Digest on Economics and Development",
    description:
      "Placeholder: an official description of BSDED — its scope, audience and editorial focus — will appear here.",
    coverTone: "charcoal",
    issueCount: 3,
    href: "/publications",
    entries: [
      { title: "Article title placeholder", author: "Author Name", issue: "Vol. —, Issue —" },
      { title: "Article title placeholder", author: "Author Name", issue: "Vol. —, Issue —" },
      { title: "Article title placeholder", author: "Author Name", issue: "Vol. —, Issue —" },
    ],
  },
];

export const events: EventItem[] = [
  {
    slug: "seminar",
    status: "upcoming",
    title: "Seminar Title Placeholder",
    category: "Seminar",
    date: "2027-01-21T15:00:00+06:00",
    time: "Time TBA",
    venue: "Venue TBA",
    description:
      "Placeholder event description. Replace with the official summary, speakers and registration details.",
    image: { src: unsplash("1524178232363-1fb2b075b655", 2000), alt: "Placeholder: a lecture hall" },
    href: "/events",
  },
  {
    slug: "workshop",
    status: "upcoming",
    title: "Workshop Title Placeholder",
    category: "Workshop",
    date: "2027-02-08T11:00:00+06:00",
    time: "Time TBA",
    venue: "Venue TBA",
    description: "Placeholder event description for a hands-on session.",
    image: { src: unsplash("1460925895917-afdab827c52f", 1600), alt: "Placeholder: a laptop showing charts" },
    href: "/events",
  },
  {
    slug: "discussion",
    status: "upcoming",
    title: "Discussion Session Placeholder",
    category: "Discussion",
    date: "2027-03-02T16:00:00+06:00",
    time: "Time TBA",
    venue: "Venue TBA",
    description: "Placeholder event description for an open discussion.",
    image: { src: unsplash("1434030216411-0b793f4b4173", 1600), alt: "Placeholder: a student writing notes at a desk" },
    href: "/events",
  },
  {
    slug: "past-lecture",
    status: "past",
    title: "Past Event Placeholder",
    category: "Lecture",
    date: "2026-10-14T15:00:00+06:00",
    time: "Time TBA",
    venue: "Venue TBA",
    description: "Placeholder summary of a past event.",
    image: { src: unsplash("1540575467063-178a50c2df87", 1600), alt: "Placeholder: an audience at a lecture" },
    href: "/events",
  },
  {
    slug: "past-competition",
    status: "past",
    title: "Past Event Placeholder",
    category: "Competition",
    date: "2026-08-03T10:00:00+06:00",
    time: "Time TBA",
    venue: "Venue TBA",
    description: "Placeholder summary of a past event.",
    image: { src: unsplash("1522202176988-66273c2fd55f", 1600), alt: "Placeholder: students working together" },
    href: "/events",
  },
];


export const gallery: GalleryItem[] = [
  {
    src: unsplash("1544531586-fde5298cdd40", 2400),
    alt: "Placeholder: a speaker addressing a large audience",
    caption: "Lecture",
    year: "Year",
  },
  {
    src: unsplash("1571260899304-425eee4c7efc", 2400),
    alt: "Placeholder: students in a classroom",
    caption: "Classroom",
    year: "Year",
  },
  {
    src: unsplash("1475721027785-f74eccf877e2", 2400),
    alt: "Placeholder: a microphone in front of an audience",
    caption: "Open floor",
    year: "Year",
  },
  {
    src: unsplash("1498243691581-b145c3f54a5a", 2400),
    alt: "Placeholder: an aisle of library shelves",
    caption: "The stacks",
    year: "Year",
  },
  {
    src: unsplash("1529070538774-1843cb3265df", 2400),
    alt: "Placeholder: an audience taking notes during a session",
    caption: "In session",
    year: "Year",
  },
  {
    src: unsplash("1552664730-d307ca884978", 2400),
    alt: "Placeholder: participants at a workshop with notes on a wall",
    caption: "Workshop",
    year: "Year",
  },
];

export const contact = {
  email: "email@placeholder.escdu",
  phone: "+880 XXXX-XXXXXX",
  address: "Department of Economics, University of Dhaka, Dhaka, Bangladesh",
  socials: [
    { label: "Facebook", href: "#" },
    { label: "LinkedIn", href: "#" },
    { label: "YouTube", href: "#" },
    { label: "Instagram", href: "#" },
  ],
};

/**
 * Economic Words section: the vocabulary of the discipline, shown as a
 * moving field. Terms only — no claims about the Center.
 */
export const economicWords = {
  eyebrow: "The Lexicon",
  title: "The language of",
  accent: "economics.",
  description: "The ideas economists return to again and again, each one a way of reading the world.",
  terms: [
    "Economics",
    "Inflation",
    "GDP",
    "Development",
    "Elasticity",
    "Equilibrium",
    "Fiscal Policy",
    "Globalization",
    "Sustainability",
    "Econometrics",
    "Monetary Policy",
    "Opportunity Cost",
    "Scarcity",
    "Game Theory",
    "Externalities",
    "Comparative Advantage",
  ],
};
