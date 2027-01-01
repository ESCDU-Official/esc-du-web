/**
 * Fixed website content, and the shapes the homepage sections accept. The
 * sections receive their content as props: from the CMS (lib/cms/queries.ts),
 * or from sample-homepage.ts until a section is published there.
 */

import type { SeriesKey } from "@/content/publications";
import type { EventSpan, EventStatus } from "@/lib/event-times";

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

export type Photo = {
  src: string;
  alt: string;
  /** Draft images in a preview, which the image optimizer may not fetch. */
  unoptimized?: boolean;
  /** Which part shows when the frame crops it, as a CSS object-position. */
  position?: string;
  /** How many times wider than its frame it is, when it is cropped at the sides. */
  spread?: number;
};

export type Activity = {
  title: string;
  description: string;
  tags: string[];
  /** Only ever missing in a preview of an unfinished draft. */
  image?: Photo;
};

export type CommitteeMember = {
  name: string;
  /** Missing when it is not known. */
  role?: string;
  session: string;
  /** Without one, the card shows the logo's curve in the portrait frame. */
  image?: Photo;
};

/** The front of an issue. Without a `photo`, a cover is drawn from the rest. */
export type IssueCover = {
  series: SeriesKey;
  photo?: Photo & { width: number; height: number };
  /** Top right on the drawn cover, such as "Volume 07". */
  number: string;
  theme?: string;
  /** At the foot of the drawn cover, when it is known. */
  date?: string;
  /** Which of the drawn curves it has. */
  curve: number;
};

export type ShelfIssue = {
  key: string;
  href: string;
  cover: IssueCover;
  /** Above the title, such as "BSDED". */
  label: string;
  title: string;
};

export type JournalRow = { title: string; detail?: string; note?: string; href?: string };

export type Journal = {
  series: SeriesKey;
  description?: string;
  href: string;
  /** Says whether the rows are articles or volumes. The samples have none. */
  rowsLabel?: string;
  rows: JournalRow[];
};

export type EventItem = {
  slug: string;
  /** When the page was built. The browser works it out again from `span`. */
  status: EventStatus;
  /** Missing for the samples, whose status never changes. */
  span?: EventSpan;
  title: string;
  category: string;
  language?: "bn" | "en";
  /** A day, or ISO 8601 with Dhaka offset. */
  date: string;
  time?: string;
  venue?: string;
  description: string;
  image?: Photo;
  href: string;
};

export type GalleryItem = Photo & { caption?: string; year?: string };

/** Everything on the homepage that editors can change. A missing optional text is simply not shown. */
export type HomepageContent = {
  hero: { lead: string };
  about: { statement: string; heading: string; paragraph?: string; facts: { label: string; value: string }[] };
  activities: { description?: string; items: Activity[] };
  committee: { description?: string; members: CommitteeMember[]; sample?: boolean };
  publications: { description?: string; shelf: ShelfIssue[]; journals: Journal[] };
  /** `builtAt` is when the statuses were worked out. */
  events: { description?: string; items: EventItem[]; builtAt?: number };
  gallery: { description?: string; photos: GalleryItem[] };
};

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

/**
 * Summits whose pages existed before the CMS, newest first. Each keeps its
 * address and this note until that edition is published. Themes and dates are
 * from the Summits’ own banners.
 */
export const summitNotes = [
  { number: 5, year: 2024, name: "5th", dates: "15–17 February 2024", theme: "4IR: Navigating the Challenges and Opportunities of the New Industrial Revolution" },
  { number: 4, year: 2022, name: "4th", dates: "24 February – 3 March 2022", theme: "Economics of Change: Developing in a Dynamic World" },
  { number: 3, year: 2020, name: "3rd", dates: "12–19 September 2020", theme: "The Impact of COVID-19: Exposing the Fault Lines of Bangladesh Economy" },
];

const summitsHref = "/summits";
/** Where the archive of all editions begins on the page about the Summits. */
export const SUMMIT_ARCHIVE = "editions";

/** Without an edition in the CMS, the menus list the pages that existed before it. */
export const summitLinks: NavLink[] = summitNotes.map(({ name, year }) => ({ label: `${name} Summit, ${year}`, href: `${summitsHref}/${year}` }));

/** The disciplines of the ESC Book Archive. */
export const bookLinks: NavLink[] = [
  { label: "Microeconomics", href: "/book-archive/microeconomics" },
  { label: "Macroeconomics", href: "/book-archive/macroeconomics" },
  { label: "Development Economics", href: "/book-archive/development-economics" },
  { label: "Behavioral Economics", href: "/book-archive/behavioral-economics" },
  { label: "Political Economy", href: "/book-archive/political-economy" },
];

/** The Center’s other website for researchers. It stays there: nothing of it is copied. */
export const researchPortal: NavLink = { label: "ESC Research Portal", href: "https://escdu.github.io/escrp/", external: true };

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
      { label: "Bangladesh Economics Summit", href: summitsHref, children: summitLinks },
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
      researchPortal,
      { label: "Digital Library", href: "/digital-library" },
      { label: "Book Archive", href: "/book-archive", children: bookLinks },
    ],
  },
  { label: "Contact", href: "/contact" },
];

/** The same menu, with the Summit editions of the CMS. Everything else stays as it is above. */
export const menuWith = (summits: NavLink[]): NavItem[] =>
  navItems.map((item) => ({ ...item, children: item.children?.map((link) => (link.href === summitsHref ? { ...link, children: summits } : link)) }));

/** Copy for the routes that are still placeholders, and for others until an editor publishes a text of their own. */
export const pageIntros = {
  about: {
    eyebrow: "About ESCDU",
    title: "About the Economics Study Center",
    description:
      "The story, mission and people of the Economics Study Center, University of Dhaka — established 1973.",
  },
  events: {
    eyebrow: "Events",
    title: "News & Events",
    description: "Seminars, workshops, discussions and competitions organised by ESCDU.",
  },
  publications: {
    eyebrow: "Publications",
    title: "Publications",
    description:
      "Ceteris Paribus and the Bangladesh Students’ Digest on Economics and Development (BSDED).",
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
    title: "Fairwork Pledge",
    description: "The Economics Study Center and the Fairwork pledge, on work in the digital platform economy.",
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
};

/** Official About texts, also offered as a starting point in the CMS. */
export const about = {
  statement:
    "The Economics Study Center (ESCDU) was established in 1973 and is associated with the Department of Economics, University of Dhaka.",
  heading: "A home for economic inquiry at the University of Dhaka.",
};

export const committeeHref = "/executive-committee";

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
