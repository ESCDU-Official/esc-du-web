import { publicReadsPublished, signedIn } from "../cms/access";
import { previewUrl } from "../cms/preview-url";
import { publishableGlobal } from "../cms/publishing";
import { webAddress } from "../cms/validate";

export const socialPlatforms = {
  facebook: "Facebook",
  linkedin: "LinkedIn",
  youtube: "YouTube",
  instagram: "Instagram",
  x: "X",
} as const;

export const SiteSettings = publishableGlobal({
  slug: "site-settings",
  label: "Site Settings",
  admin: {
    group: "Website",
    description: "Contact details and defaults for the whole website. Changes go live when you publish.",
    preview: () => previewUrl("site-settings"),
    // These settings cannot be unpublished, so the button is left out.
    components: { elements: { UnpublishButton: "/admin/fields/nothing#Nothing" } },
  },
  access: { read: publicReadsPublished, readVersions: signedIn, update: signedIn },
  fields: [
    {
      type: "tabs",
      tabs: [
        {
          label: "Contact",
          description: "Shown in the footer of every page and on the Contact page.",
          fields: [
            {
              type: "row",
              fields: [
                { name: "email", label: "Official email", type: "email", required: true, admin: { width: "50%" } },
                {
                  name: "phone",
                  label: "Official phone number",
                  type: "text",
                  maxLength: 40,
                  validate: (value: string | null | undefined) =>
                    !value || /^\+?[\d\s()-]{6,}$/.test(value) || "Use digits, spaces and an optional + at the start",
                  admin: { width: "50%", description: "Optional. Leave empty to show no number." },
                },
              ],
            },
            { name: "address", label: "Office address", type: "textarea", required: true, maxLength: 300 },
            {
              name: "mapUrl",
              label: "Google Maps link",
              type: "text",
              validate: (value: string | null | undefined) => webAddress(value),
              admin: { description: "Optional. In Google Maps, choose Share, then Copy link.", placeholder: "https://" },
            },
          ],
        },
        {
          label: "Social media",
          description: "Shown in the footer and on the Contact page, in this order. Drag to reorder.",
          fields: [
            {
              name: "socialLinks",
              label: "Social media links",
              labels: { singular: "Link", plural: "Links" },
              type: "array",
              maxRows: 8,
              admin: { components: { RowLabel: "/admin/fields/social-row-label#SocialRowLabel" } },
              fields: [
                {
                  type: "row",
                  fields: [
                    {
                      name: "platform",
                      type: "select",
                      required: true,
                      options: Object.entries(socialPlatforms).map(([value, label]) => ({ label, value })),
                      admin: { width: "35%" },
                    },
                    {
                      name: "url",
                      label: "Page address",
                      type: "text",
                      required: true,
                      validate: (value: string | null | undefined) => (value ? webAddress(value) : "Add the page address"),
                      admin: { width: "65%", placeholder: "https://" },
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: "Search & sharing",
          description: "Used wherever a page has no description or image of its own.",
          fields: [
            {
              name: "seoDescription",
              label: "Default search description",
              type: "textarea",
              maxLength: 200,
              admin: {
                description: "Leave empty to keep the website’s built-in description.",
                components: {
                  afterInput: [
                    { path: "/admin/fields/character-count#CharacterCount", clientProps: { path: "seoDescription", ideal: 160 } },
                  ],
                },
              },
            },
            {
              name: "shareImage",
              label: "Default sharing image",
              type: "upload",
              relationTo: "media",
              admin: { description: "Shown when a page is shared on social media. 1200 × 630 pixels is ideal." },
            },
          ],
        },
      ],
    },
  ],
});
