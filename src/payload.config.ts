import path from "path";
import { fileURLToPath } from "url";
import { mongooseAdapter } from "@payloadcms/db-mongodb";
import { lexicalEditor } from "@payloadcms/richtext-lexical";
import { buildConfig } from "payload";
import { withAfterCommit } from "./cms/after-commit";
import { explainTooLarge } from "./cms/form-limits";
import { explainRefusal } from "./cms/refusal";
import { storagePlugins, uploadLimits } from "./cms/storage";
import { Albums } from "./collections/albums";
import { Announcements } from "./collections/announcements";
import { Blog } from "./collections/blog";
import { Books } from "./collections/books";
import { Committees } from "./collections/committees";
import { Documents } from "./collections/documents";
import { Events } from "./collections/events";
import { Media } from "./collections/media";
import { MonthlyDigest } from "./collections/monthly-digest";
import { Publications } from "./collections/publications";
import { Resources } from "./collections/resources";
import { Summits } from "./collections/summits";
import { Users } from "./collections/users";
import { About } from "./globals/about";
import { BookArchive } from "./globals/book-archive";
import { CurrentCommittee } from "./globals/current-committee";
import { FairworkPledge } from "./globals/fairwork-pledge";
import { Homepage } from "./globals/homepage";
import { HomepageEvents } from "./globals/homepage-events";
import { PublicationFeed, PublicationSeries } from "./globals/publication-series";
import { ResourcePages } from "./globals/resource-pages";
import { SiteSettings } from "./globals/site-settings";
import { SummitOverview } from "./globals/summit-overview";
import { ownOrigins } from "./lib/site-url";

const dirname = path.dirname(fileURLToPath(import.meta.url));

export default buildConfig({
  routes: { admin: "/admin", api: "/api" },
  admin: {
    user: Users.slug,
    // A plain symbol. By default Payload asks gravatar.com, with a code made from the administrator's email address.
    avatar: "default",
    importMap: { baseDir: dirname },
    meta: {
      titleSuffix: " | ESCDU Admin",
      description: "Website administration for the Economics Study Center, University of Dhaka.",
      icons: [{ rel: "icon", type: "image/png", url: "/brand/escdu-mark.png" }],
      defaultOGImageType: "off",
    },
    dateFormat: "d MMM yyyy, h:mm a",
    // Twice as long as usual, because some notices give a reason. They wait while the pointer is on them.
    toast: { duration: 8000 },
    // ESCDU branding. Everything else in the admin is Payload's own interface,
    // coloured by app/(payload)/admin-theme.css.
    components: {
      graphics: { Logo: "/admin/branding#AdminLogo", Icon: "/admin/branding#AdminIcon" },
      beforeLogin: ["/admin/branding#LoginIntro"],
      beforeNav: ["/admin/branding#NavBrand"],
      afterNavLinks: ["/admin/branding#NavWebsiteLink"],
      beforeDashboard: ["/admin/dashboard/welcome#Welcome"],
      providers: ["/admin/form-size#FormSize"],
    },
    // Payload's own widget system: "Edit dashboard" can move, resize and restore these.
    dashboard: {
      widgets: [
        { slug: "content-overview", label: "Content overview", Component: "/admin/dashboard/overview#Overview", minWidth: "medium" },
        { slug: "recent-content", label: "Recently updated", Component: "/admin/dashboard/recent-content#RecentContent", minWidth: "medium" },
        { slug: "attention", label: "Needs attention", Component: "/admin/dashboard/attention#Attention", minWidth: "small" },
        { slug: "recent-media", label: "Recent images", Component: "/admin/dashboard/recent-media#RecentMedia", minWidth: "small" },
        { slug: "seo-readiness", label: "Search readiness", Component: "/admin/dashboard/seo-readiness#SeoReadiness", minWidth: "small" },
      ],
      defaultLayout: [
        { widgetSlug: "content-overview", width: "full" },
        { widgetSlug: "recent-content", width: "large" },
        { widgetSlug: "attention", width: "small" },
        { widgetSlug: "recent-media", width: "medium" },
        { widgetSlug: "seo-readiness", width: "medium" },
      ],
    },
  },
  // Sidebar order follows these lists.
  collections: [Announcements, Events, Summits, Blog, Publications, MonthlyDigest, Resources, Books, Committees, Albums, Media, Documents, Users],
  globals: [SummitOverview, PublicationSeries, ResourcePages, BookArchive, Homepage, HomepageEvents, About, FairworkPledge, SiteSettings, CurrentCommittee, PublicationFeed],
  editor: lexicalEditor(),
  // Payload's Restore button never says why the server refused, so its one sentence names what can be the matter.
  i18n: {
    translations: {
      en: {
        // An empty place in a list. Payload writes "<No Language>".
        general: { noLabel: "—" },
        // Payload's page says "Email sent" whatever the server answers. Remove these three together with
        // `recoverOnlyByEmail` in collections/users.ts once the website can send emails.
        authentication: {
          forgotPasswordEmailInstructions: "This website cannot send emails. Whoever looks after the website can set a new password: see “A forgotten password” in its deployment guide.",
          emailSent: "No email was sent",
          checkYourEmailForPasswordReset: "This website cannot send emails. Whoever looks after the website can set a new password: see “A forgotten password” in its deployment guide.",
        },
        version: {
          problemRestoringVersion:
            "Not restored, and nothing has changed. Perhaps another entry, also one in the trash, has the same number, month, address, ISBN, PDF or link by now. Or another change is being saved: then try again in a moment.",
        },
      },
    },
  },
  hooks: { afterError: [explainTooLarge, explainRefusal] },
  db: withAfterCommit(
    mongooseAdapter({
      url: process.env.DATABASE_URI || "",
      connectOptions: {
        // Without an answer a page tries twice, so its error page appears after 20 seconds instead of a minute.
        serverSelectionTimeoutMS: 10_000,
        // Vercel runs several copies of this server, and a free Atlas database accepts 500 connections in all.
        ...(process.env.VERCEL && { maxPoolSize: 10, maxIdleTimeMS: 60_000 }),
      },
    }),
  ),
  upload: uploadLimits,
  plugins: storagePlugins,
  secret: process.env.PAYLOAD_SECRET || "",
  // A sign-in counts only in requests that come from this website itself.
  csrf: ownOrigins,
  graphQL: { disable: true },
  typescript: { outputFile: path.resolve(dirname, "payload-types.ts") },
});
