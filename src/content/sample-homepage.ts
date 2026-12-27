import { publicationSeries, seriesKeys, type SeriesKey } from "./publications";
import { about, hero, type HomepageContent, type ShelfIssue } from "./site";

/**
 * TEMPORARY sample content. Each homepage section shows its sample until that
 * section is published in the CMS, and never again after that.
 *
 * Before launch, when every section is published: delete this file, its use in
 * getHomepage() (lib/cms/queries.ts), the "enabled" switches (globals/homepage.ts),
 * Homepage Events (globals/homepage-events.ts), Publication Feed
 * (globals/publication-series.ts), PlaceholderPortrait
 * (components/sections/committee.tsx) and the Unsplash entry in next.config.ts.
 */

/** Temporary Unsplash helper — replace with local /public images later. */
const unsplash = (id: string, w = 1800) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;

const placeholderEntries = Array.from({ length: 3 }, () => ({
  title: "Article title placeholder",
  detail: "Author Name",
  note: "Vol. —, Issue —",
}));

const sampleIssue = (series: SeriesKey, n: number): ShelfIssue => ({
  key: `${series}-${n}`,
  href: `/publications/${series}`,
  cover: { series, number: `Issue ${String(n).padStart(2, "0")}`, date: "Vol. — · Year —", curve: n },
  label: `${publicationSeries[series].kind} · Issue placeholder`,
  title: publicationSeries[series].name,
});

export const sampleHomepage: HomepageContent = {
  hero: { lead: hero.lead },
  about: {
    ...about,
    paragraph:
      "Placeholder copy: an official overview of the Center’s mission, history and role within the Department will be provided here. This paragraph should describe what the Center does and who it serves.",
    facts: [
      { label: "Established", value: "1973" },
      { label: "Affiliation", value: "Department of Economics, University of Dhaka" },
      { label: "Mission", value: "Official mission statement to be added" },
    ],
  },
  activities: {
    description: "Placeholder: a short introduction to the Center’s activities will appear here.",
    items: [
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
        tags: ["Ceteris Paribus", "BSDED"],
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
    ],
  },
  committee: {
    sample: true,
    description:
      "Placeholder: a short introduction to the current executive committee and its role will appear here.",
    members: Array.from({ length: 8 }, () => ({
      name: "Member Name",
      role: "Position Title",
      session: "Session 20XX–XX",
    })),
  },
  publications: {
    description:
      "Placeholder: an introduction to the Center’s student publications and editorial process will appear here. Covers shown are design placeholders.",
    shelf: [3, 2, 1].flatMap((n) => seriesKeys.map((series) => sampleIssue(series, n))),
    journals: [
      {
        series: "ceteris-paribus",
        description:
          "Placeholder: an official description of Ceteris Paribus — its scope, audience and editorial focus — will appear here.",
        href: "/publications/ceteris-paribus",
        rows: placeholderEntries,
      },
      {
        series: "bsded",
        description:
          "Placeholder: an official description of BSDED — its scope, audience and editorial focus — will appear here.",
        href: "/publications/bsded",
        rows: placeholderEntries,
      },
    ],
  },
  events: {
    description: "Sample listings — official dates, speakers and venues will be announced.",
    items: [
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
    ],
  },
  gallery: {
    description: "Placeholder imagery — to be replaced with photographs from ESCDU events and activities.",
    photos: [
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
    ],
  },
};
