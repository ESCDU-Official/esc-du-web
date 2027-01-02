import type { TextareaField } from "payload";
import { publicReadsPublished, signedIn } from "../cms/access";
import { characterCount, paragraph, paragraphs } from "../cms/fields";
import { previewUrl } from "../cms/preview-url";
import { keepContactDetailsOut } from "../cms/public-text";
import { publishableGlobal } from "../cms/publishing";
import { ARCHIVE, disciplineKeys, disciplines } from "../content/books";
import { pageIntros } from "../content/site";

/** What the Book Archive says about itself. It works without this, so it can be unpublished again. */
export const BookArchive = publishableGlobal(
  {
    slug: "book-archive",
    label: "Book Archive Page",
    typescript: { interface: "BookArchive" },
    admin: {
      group: "Publications and resources",
      description: "The introductions of the Book Archive and its five disciplines, published together. The books are under Books.",
      preview: () => previewUrl("book-archive"),
    },
    access: { read: publicReadsPublished, readVersions: signedIn, update: signedIn },
    hooks: { beforeChange: [keepContactDetailsOut] },
    fields: [
      {
        type: "tabs",
        tabs: [
          {
            label: "Book Archive",
            description: `The top of ${ARCHIVE}.`,
            fields: [
              {
                ...paragraph("introduction", 300, { label: "Opening introduction", required: true, defaultValue: pageIntros.bookArchive.description }),
                admin: { description: "One or two sentences: what visitors find here. Search engines show it as well.", components: characterCount("introduction", 160) },
              } as TextareaField,
              {
                ...paragraphs("about", 2000, { label: "More about the archive" }),
                admin: { description: "Optional. For example how it began, who wrote the synopses, or how to suggest a book.", components: characterCount("about", 700) },
              } as TextareaField,
            ],
          },
          {
            label: "Disciplines",
            description: "Optional. One or two sentences at the top of each discipline.",
            fields: [
              {
                name: "disciplines",
                type: "group",
                label: false,
                admin: { hideGutter: true },
                // A field name cannot have a hyphen.
                fields: disciplineKeys.map(
                  (key) =>
                    ({
                      ...paragraph(key.replace("-", "_"), 400, { label: disciplines[key] }),
                      admin: { description: `The top of ${ARCHIVE}/${key}.`, components: characterCount(`disciplines.${key.replace("-", "_")}`, 220) },
                    }) as TextareaField,
                ),
              },
            ],
          },
        ],
      },
    ],
  },
  { withdrawable: true },
);
