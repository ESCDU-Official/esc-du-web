/** Kept apart from the CMS so that the website and the admin share one list. */
export const announcementCategories = {
  notice: "Notice",
  "call-for-papers": "Call for Papers",
  "call-for-write-ups": "Call for Write-Ups",
} as const;

export type AnnouncementCategory = keyof typeof announcementCategories;
