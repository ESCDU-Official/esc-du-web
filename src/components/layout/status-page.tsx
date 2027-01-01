import { ButtonLink } from "@/components/ui/button";
import { CurveMotif } from "@/components/motion/kinetic-text";
import { Eyebrow } from "@/components/ui/section-heading";

/** What the website shows instead of a page: an address that does not exist, or something that failed. */
export function StatusPage({ children, label, text, title }: { children?: React.ReactNode; label: string; text: string; title: string }) {
  return (
    <section aria-labelledby="page-title" className="bg-atmosphere-light relative overflow-hidden border-b border-charcoal/10 pt-40 pb-24 sm:pt-48 sm:pb-32">
      <div className="container-x relative">
        <Eyebrow>{label}</Eyebrow>
        <h1 id="page-title" className="mt-6 max-w-4xl font-serif text-[length:min(3rem,12.4vw)] leading-[1.05] font-light tracking-[-0.03em] text-balance sm:text-7xl">
          {title}
        </h1>
        <CurveMotif className="pointer-events-none absolute top-0 right-[4vw] hidden w-44 opacity-80 lg:block" />
        <p className="mt-8 max-w-xl text-lg leading-relaxed text-charcoal/75">{text}</p>
        <div className="mt-10 flex flex-wrap items-center gap-4">
          {children}
          <ButtonLink href="/" variant="outline">
            Go to the homepage
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}

export const WrongAddress = () => (
  <StatusPage label="Page not found" title="There is no page at this address." text="It may have been moved or taken offline, or the address has a typing mistake. The menu above leads to everything on this website." />
);
