import Link from "next/link";
import { ArrowUp, Mail, MapPin, Phone } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { ButtonLink } from "@/components/ui/button";
import { CurveMotif, RevealWords } from "@/components/motion/kinetic-text";
import { navItems, site } from "@/content/site";
import { getSiteSettings } from "@/lib/cms/queries";

async function CopyrightYear() {
  return <>{new Date().getFullYear()}</>;
}

const heading = "text-[0.68rem] font-medium uppercase tracking-[0.24em] text-ivory/45";
const link =
  "inline-flex items-center gap-2 text-ivory/75 transition-colors duration-300 hover:text-ivory before:h-px before:w-0 before:bg-crimson before:transition-[width] before:duration-300 hover:before:w-4";

export async function Footer() {
  const contact = await getSiteSettings();

  return (
    <footer className="bg-atmosphere-dark grain relative overflow-hidden text-ivory">
      {/* soft light bloom */}
      <div
        aria-hidden="true"
        className="motion-decor pointer-events-none absolute -top-1/3 left-1/2 h-[80%] w-[70%] -translate-x-1/2 animate-glow rounded-full bg-[radial-gradient(closest-side,rgb(35_138_76/0.35),transparent)]"
      />

      {/* ——— Closing statement ——— */}
      <div className="container-x relative grid items-end gap-12 pt-24 pb-20 sm:pt-32 lg:grid-cols-12 lg:pb-28">
        <div className="lg:col-span-9">
          <p className="font-serif text-[clamp(2.8rem,8vw,8.5rem)] leading-[0.92] font-light tracking-[-0.035em]">
            <RevealWords text={site.motto[0]} />
            <br />
            <RevealWords text="" accent={site.motto[1]} accentClassName="text-gradient-mint" delay={0.25} />
          </p>
          <div className="mt-12 flex flex-wrap gap-3">
            <ButtonLink href="/contact" variant="light">
              Get in touch
            </ButtonLink>
            <ButtonLink href="/about" variant="ghost">
              Explore ESCDU
            </ButtonLink>
          </div>
        </div>
        <CurveMotif className="hidden w-full max-w-[15rem] justify-self-end lg:col-span-3 lg:block" axisClassName="stroke-leaf" />
      </div>

      {/* ——— Directory ——— */}
      <div className="container-x relative grid gap-12 border-t border-ivory/10 py-16 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-4">
          <Logo tone="light" className="h-12 sm:h-14" />
          <p className="mt-6 max-w-sm text-sm leading-relaxed text-ivory/55">
            {site.name}, {site.department}, {site.university}. Established {site.established}.
          </p>
        </div>

        <nav aria-label="Footer" className="lg:col-span-2 lg:col-start-6">
          <h2 className={heading}>Explore</h2>
          <ul className="mt-6 space-y-3">
            {navItems.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className={link}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="lg:col-span-3">
          <h2 className={heading}>Contact</h2>
          <address className="mt-6 space-y-4 text-sm not-italic text-ivory/75">
            <p className="flex gap-3">
              <MapPin className="mt-0.5 size-4 shrink-0 text-mint/60" aria-hidden="true" />
              {contact.mapUrl ? (
                <a href={contact.mapUrl} className="whitespace-pre-line transition-colors hover:text-ivory">
                  {contact.address}
                </a>
              ) : (
                <span className="whitespace-pre-line">{contact.address}</span>
              )}
            </p>
            {contact.email && (
              <p className="flex gap-3">
                <Mail className="mt-0.5 size-4 shrink-0 text-mint/60" aria-hidden="true" />
                <a href={`mailto:${contact.email}`} className="min-w-0 break-words transition-colors hover:text-ivory">
                  {contact.email}
                </a>
              </p>
            )}
            {contact.phone && (
              <p className="flex gap-3">
                <Phone className="mt-0.5 size-4 shrink-0 text-mint/60" aria-hidden="true" />
                <a href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`} className="transition-colors hover:text-ivory">
                  {contact.phone}
                </a>
              </p>
            )}
          </address>
        </div>

        {contact.socials.length > 0 && (
          <div className="lg:col-span-2">
            <h2 className={heading}>Follow</h2>
            <ul className="mt-6 space-y-3">
              {contact.socials.map((s, i) => (
                <li key={i}>
                  <a href={s.href} className={link}>
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* ——— Base ——— */}
      <div className="relative border-t border-ivory/10">
        <div className="container-x flex flex-col gap-4 py-6 text-xs text-ivory/45 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © <CopyrightYear /> {site.name}, {site.university}. All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            <p>Affiliated with the {site.department}, {site.university}.</p>
            <a
              href="#main"
              className="group inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-ivory/20 transition-colors duration-300 hover:bg-ivory hover:text-forest-deep"
              aria-label="Back to top"
            >
              <ArrowUp className="size-4 transition-transform duration-500 ease-editorial group-hover:-translate-y-0.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
