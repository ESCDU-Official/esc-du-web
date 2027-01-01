import type { Metadata } from "next";
import { Mail, MapPin, Phone } from "lucide-react";
import { PagePlaceholder } from "@/components/layout/page-placeholder";
import { Stagger, StaggerItem } from "@/components/motion/reveal";
import { TextLink } from "@/components/ui/button";
import { pageIntros } from "@/content/site";
import { getSiteSettings } from "@/lib/cms/queries";
import { pageTags } from "@/lib/cms/share";

const intro = pageIntros.contact;

export const generateMetadata = async (): Promise<Metadata> => ({
  title: "Contact",
  description: intro.description,
  ...(await pageTags("/contact")),
});

const label = "text-xs font-medium uppercase tracking-[0.22em] text-charcoal/65";
const value = "mt-3 font-serif text-2xl leading-snug tracking-tight break-words";
const link = "transition-colors duration-300 hover:text-forest";

export default async function ContactPage() {
  const contact = await getSiteSettings();
  // Until real details are published, the page stays as it is.
  if (!contact.published) return <PagePlaceholder {...intro} />;

  return (
    <PagePlaceholder {...intro}>
      <Stagger className="mt-14 grid gap-x-12 border-t border-charcoal/15 sm:grid-cols-2 lg:grid-cols-3">
        {contact.address && (
          <StaggerItem className="border-b border-charcoal/15 py-8">
            <MapPin className="mb-5 size-5 text-forest" aria-hidden="true" />
            <h2 className={label}>Office</h2>
            <p className={`${value} whitespace-pre-line`}>{contact.address}</p>
            {contact.mapUrl && (
              <TextLink href={contact.mapUrl} className="mt-5 text-forest">
                Open in Google Maps
              </TextLink>
            )}
          </StaggerItem>
        )}
        {contact.email && (
          <StaggerItem className="border-b border-charcoal/15 py-8">
            <Mail className="mb-5 size-5 text-forest" aria-hidden="true" />
            <h2 className={label}>Email</h2>
            <p className={value}>
              <a href={`mailto:${contact.email}`} className={link}>
                {contact.email}
              </a>
            </p>
          </StaggerItem>
        )}
        {contact.phone && (
          <StaggerItem className="border-b border-charcoal/15 py-8">
            <Phone className="mb-5 size-5 text-forest" aria-hidden="true" />
            <h2 className={label}>Phone</h2>
            <p className={value}>
              <a href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`} className={link}>
                {contact.phone}
              </a>
            </p>
          </StaggerItem>
        )}
      </Stagger>
      {contact.socials.length > 0 && (
        <nav aria-label="Social media" className="mt-10">
          <h2 className={label}>Follow</h2>
          <ul className="mt-4 flex flex-wrap gap-x-8 gap-y-3">
            {contact.socials.map((social, i) => (
              <li key={i}>
                <TextLink href={social.href} className="text-forest">
                  {social.label}
                </TextLink>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </PagePlaceholder>
  );
}
