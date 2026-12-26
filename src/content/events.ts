/** Kept apart from the CMS so that the website and the admin share one list. */
export const eventCategories = {
  seminar: "Seminar",
  lecture: "Lecture",
  workshop: "Workshop",
  competition: "Competition",
  summit: "Summit",
  conference: "Conference",
  discussion: "Discussion",
  other: "Other",
} as const;

export type EventCategory = keyof typeof eventCategories;
