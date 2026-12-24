import path from "path";
import { fileURLToPath } from "url";
import { mongooseAdapter } from "@payloadcms/db-mongodb";
import { lexicalEditor } from "@payloadcms/richtext-lexical";
import { buildConfig } from "payload";
import { Users } from "./collections/users";

const dirname = path.dirname(fileURLToPath(import.meta.url));

export default buildConfig({
  routes: { admin: "/admin", api: "/api" },
  admin: {
    user: Users.slug,
    importMap: { baseDir: dirname },
    meta: {
      titleSuffix: " | ESCDU Admin",
      description: "Website administration for the Economics Study Center, University of Dhaka.",
      icons: [{ rel: "icon", type: "image/png", url: "/brand/escdu-mark.png" }],
      defaultOGImageType: "off",
    },
    // ESCDU branding. Everything else in the admin is Payload's own interface,
    // coloured by app/(payload)/admin-theme.css.
    components: {
      graphics: { Logo: "/admin/branding#AdminLogo", Icon: "/admin/branding#AdminIcon" },
      beforeLogin: ["/admin/branding#LoginIntro"],
      beforeNav: ["/admin/branding#NavBrand"],
      afterNavLinks: ["/admin/branding#NavWebsiteLink"],
      beforeDashboard: ["/admin/welcome#Welcome"],
    },
  },
  collections: [Users],
  editor: lexicalEditor(),
  db: mongooseAdapter({ url: process.env.DATABASE_URI || "" }),
  secret: process.env.PAYLOAD_SECRET || "",
  graphQL: { disable: true },
  typescript: { outputFile: path.resolve(dirname, "payload-types.ts") },
});
