import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { mainLanguageOf, Mixed, Prose } from "@/components/about/prose";
import { AboutSection, Row, Rows, WholePhoto } from "@/components/about/section";
import { ImageCaption } from "@/components/announcements/article-body";
import { Person } from "@/components/committee/directory";
import { Portrait } from "@/components/committee/portrait";
import { PagePlaceholder } from "@/components/layout/page-placeholder";
import { CurveMotif, RevealWords } from "@/components/motion/kinetic-text";
import { ParallaxY } from "@/components/motion/parallax-y";
import { ImageReveal, Reveal } from "@/components/motion/reveal";
import { Eyebrow } from "@/components/ui/section-heading";
import { pageIntros, site, type NavLink } from "@/content/site";
import { getAbout, type AboutPage } from "@/lib/cms/queries";
import { pageTags } from "@/lib/cms/share";

const intro = pageIntros.about;

/** The rest of the story is on pages of their own, so it is linked here and not repeated. */
const further: NavLink[] = [
  { label: "Executive Committee", href: "/executive-committee" },
  { label: "Hall of Fame", href: "/hall-of-fame" },
  { label: "News & Events", href: "/events" },
  { label: "Publications", href: "/publications" },
  { label: "Gallery", href: "/gallery" },
  { label: "Contact", href: "/contact" },
];

export async function generateMetadata(): Promise<Metadata> {
  const about = await getAbout();
  return { title: about?.seo.title ?? "About", description: about?.seo.description ?? intro.description, ...(await pageTags("/about", about?.seo.image)) };
}

export default async function Page() {
  const about = await getAbout();
  if (!about) return <PagePlaceholder {...intro} />;
  const { activities, activitiesPhoto, credentials, figures, highlights, history, historyPhoto, introduction, networks, objectives } = about;

  return (
    <article aria-labelledby="page-title">
      <div className="bg-atmosphere-light relative overflow-x-clip">
        <Opening about={about} />
        <div className="container-x divide-y divide-charcoal/15">
          {introduction && (
            <AboutSection id="who" title="Who we are">
              <Reveal>
                <Prose text={introduction} className="text-lg leading-relaxed text-charcoal/75" />
              </Reveal>
            </AboutSection>
          )}
          {(history || historyPhoto) && (
            <AboutSection id="history" title="History" aside={<FoundingYear />}>
              {history && (
                <Reveal>
                  <Prose text={history} className="text-lg leading-relaxed text-charcoal/75" />
                </Reveal>
              )}
              {historyPhoto && <WholePhoto photo={historyPhoto} className={history ? "mt-12" : ""} />}
            </AboutSection>
          )}
        </div>
      </div>

      <VisionAndMission about={about} />

      {(objectives.length > 0 || activities.length > 0 || activitiesPhoto) && (
        <div className="bg-atmosphere-light overflow-x-clip">
          <div className="container-x divide-y divide-charcoal/15">
            {objectives.length > 0 && (
              <AboutSection id="objectives" title="Objectives">
                <Titled items={objectives} />
              </AboutSection>
            )}
            {(activities.length > 0 || activitiesPhoto) && (
              <AboutSection id="activities" title="What we do">
                {activitiesPhoto && <WholePhoto photo={activitiesPhoto} className={activities.length ? "mb-12" : ""} />}
                {activities.length > 0 && <Titled items={activities} />}
              </AboutSection>
            )}
          </div>
        </div>
      )}

      <People people={about.people} />

      <div className="bg-atmosphere-light overflow-x-clip border-b border-charcoal/10">
        <div className="container-x divide-y divide-charcoal/15">
          {highlights.length > 0 && (
            <AboutSection id="highlights" title="Highlights through the years">
              <Timeline years={highlights} />
            </AboutSection>
          )}
          {figures.length > 0 && (
            <AboutSection id="figures" title="In figures">
              <Reveal>
                <dl className="grid gap-x-8 gap-y-10 border-t border-charcoal/15 pt-8 sm:grid-cols-2">
                  {figures.map(({ label, value }, i) => (
                    <div key={i} className="flex flex-col-reverse justify-end">
                      <dt lang={mainLanguageOf(label)} className="mt-2 break-words text-charcoal/75">
                        {label}
                      </dt>
                      <dd lang={mainLanguageOf(value)} className="font-serif text-5xl tracking-tight break-words text-forest tabular-nums sm:text-6xl">
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>
                {about.figuresAsOf && <p className="mt-8 text-sm text-charcoal/65">As of {about.figuresAsOf}.</p>}
              </Reveal>
            </AboutSection>
          )}
          {credentials.length > 0 && (
            <AboutSection id="credentials" title="Credentials">
              <ul className="border-t border-charcoal/15">
                {credentials.map((text, i) => (
                  <Reveal as="li" key={i} y={16} className="border-b border-charcoal/15 py-5 last:border-b-0">
                    <p lang={mainLanguageOf(text)} className="text-lg leading-relaxed break-words text-charcoal/75">
                      <Mixed text={text} />
                    </p>
                  </Reveal>
                ))}
              </ul>
            </AboutSection>
          )}
          {networks.length > 0 && (
            <AboutSection id="networks" title="Networks">
              <Rows>
                {networks.map(({ description, title, url }, i) => (
                  <Row key={i} title={<RowTitle title={title} />}>
                    {(description || url) && (
                      <div>
                        {description && <RowText text={description} />}
                        {url && (
                          <a
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`${title}: website (opens in a new tab)`}
                            className="mt-2 inline-flex items-center gap-1 py-1 text-sm font-medium text-forest underline decoration-forest/30 underline-offset-4 transition-colors duration-300 hover:decoration-forest"
                          >
                            Website
                            <ArrowUpRight className="size-3.5" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    )}
                  </Row>
                ))}
              </Rows>
            </AboutSection>
          )}
          <Further />
        </div>
      </div>
    </article>
  );
}

function Opening({ about: { lead, photo } }: { about: AboutPage }) {
  return (
    <header className="container-x relative pt-40 pb-12 sm:pt-48 sm:pb-16">
      <Reveal>
        <Eyebrow>{intro.eyebrow}</Eyebrow>
      </Reveal>
      <h1
        id="page-title"
        className="mt-6 max-w-4xl font-serif text-[length:min(3rem,12.4vw)] leading-[1] font-light tracking-[-0.03em] text-balance sm:text-7xl lg:text-8xl"
      >
        <RevealWords text={intro.title} delay={0.1} />
      </h1>
      <CurveMotif className="pointer-events-none absolute top-40 right-[4vw] hidden w-44 opacity-80 lg:block" />
      {lead && (
        <Reveal delay={0.16}>
          <p lang={mainLanguageOf(lead)} className="mt-10 max-w-3xl font-serif text-2xl leading-snug break-words text-forest-deep sm:text-3xl">
            <Mixed text={lead} serif />
          </p>
        </Reveal>
      )}
      {photo && (
        <figure className="mt-14 sm:mt-20">
          <ImageReveal className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-sage sm:aspect-[16/9] lg:aspect-[21/9]">
            <Image
              src={photo.src}
              alt={photo.alt}
              fill
              preload
              sizes="(min-width: 1440px) 84rem, (min-width: 640px) 94vw, 125vw"
              unoptimized={photo.unoptimized}
              className="object-cover"
            />
          </ImageReveal>
          <ImageCaption caption={photo.caption} credit={photo.credit} className="text-charcoal/65" />
        </figure>
      )}
    </header>
  );
}

/** The year of the founding, outlined as on the homepage. */
function FoundingYear() {
  return (
    <div className="mt-8 lg:mt-14">
      <ParallaxY distance={20}>
        <p className="text-outline font-serif text-[clamp(5.5rem,11vw,10rem)] leading-[0.85] font-light tracking-[-0.06em] text-forest">{site.established}</p>
      </ParallaxY>
      <p className="mt-10 flex items-center gap-3 text-sm text-charcoal/65">
        <span className="h-px w-10 bg-crimson" aria-hidden="true" />
        The year the Center was established
      </p>
    </div>
  );
}

function VisionAndMission({ about: { mission, vision } }: { about: AboutPage }) {
  if (!vision && !mission.length) return null;
  const heading = "text-xs font-medium tracking-[0.22em] text-mint uppercase";
  return (
    <div className="bg-atmosphere-dark grain overflow-hidden py-20 text-ivory sm:py-28 lg:py-32">
      <div className="container-x">
        {vision && (
          <section aria-labelledby="vision">
            <Reveal>
              <h2 id="vision" className={heading}>
                Vision
              </h2>
              <p
                lang={mainLanguageOf(vision)}
                className="mt-8 max-w-5xl font-serif text-[clamp(1.75rem,3.6vw,3.25rem)] leading-[1.18] font-light tracking-[-0.015em] text-balance break-words"
              >
                <Mixed text={vision} serif />
              </p>
            </Reveal>
          </section>
        )}
        {mission.length > 0 && (
          <section aria-labelledby="mission" className={vision ? "mt-16 border-t border-ivory/20 pt-12 sm:mt-24 sm:pt-16" : ""}>
            <Reveal>
              <h2 id="mission" className={heading}>
                Mission
              </h2>
            </Reveal>
            {/* Three points stand side by side, and other numbers in pairs, so that no point is left alone in a row of three. */}
            <ol className={`mt-10 grid gap-x-12 gap-y-12 ${mission.length % 3 === 0 ? "lg:grid-cols-3" : mission.length > 1 ? "md:grid-cols-2" : ""}`}>
              {mission.map((text, i) => (
                <Reveal as="li" key={i} delay={(i % 3) * 0.08} className="max-w-xl">
                  <span aria-hidden="true" className="font-serif text-4xl font-light text-mint tabular-nums">
                    {i + 1}
                  </span>
                  <p lang={mainLanguageOf(text)} className="mt-4 text-lg leading-relaxed break-words text-ivory/85">
                    <Mixed text={text} />
                  </p>
                </Reveal>
              ))}
            </ol>
          </section>
        )}
      </div>
    </div>
  );
}

const RowTitle = ({ title }: { title: string }) => (
  <h3 lang={mainLanguageOf(title)} className="font-serif text-2xl leading-snug tracking-tight break-words">
    <Mixed text={title} serif />
  </h3>
);

const RowText = ({ text }: { text: string }) => (
  <p lang={mainLanguageOf(text)} className="leading-relaxed break-words text-charcoal/75">
    <Mixed text={text} />
  </p>
);

const Titled = ({ items }: { items: AboutPage["objectives"] }) => (
  <Rows>
    {items.map(({ description, title }, i) => (
      <Row key={i} title={<RowTitle title={title} />}>
        {description && <RowText text={description} />}
      </Row>
    ))}
  </Rows>
);

/** With portraits, everyone has a frame. Without any, only names and texts are shown. */
function People({ people }: { people: AboutPage["people"] }) {
  if (!people.length) return null;
  const portraits = people.some((person) => person.image);
  // Long texts need the full width. Names alone would look lost in it.
  const wide = people.length === 1 || people.some((person) => person.biography);
  return (
    <section aria-labelledby="people" className="bg-atmosphere-sage py-20 sm:py-28">
      <div className="container-x">
        <Reveal>
          <h2 id="people" className="font-serif text-[length:min(2.25rem,11.25vw)] leading-[1.08] tracking-tight sm:text-5xl">
            Institutional leadership
          </h2>
        </Reveal>
        <ul className={`mt-12 grid gap-x-12 ${wide ? "" : "md:grid-cols-2"}`}>
          {people.map((person, i) => (
            <Reveal
              as="li"
              key={i}
              className={`grid gap-x-12 gap-y-6 border-t border-charcoal/15 py-10 ${portraits ? "sm:grid-cols-[11rem_minmax(0,1fr)] lg:grid-cols-[16rem_minmax(0,1fr)]" : ""}`}
            >
              {portraits && (
                <div className="relative aspect-[4/5] w-full max-w-44 overflow-hidden rounded-[1.25rem] lg:max-w-none">
                  <Portrait image={person.image} sizes={(k) => `(min-width: 1024px) ${16 * k}rem, ${11 * k}rem`} />
                </div>
              )}
              <div className={`min-w-0 ${person.biography ? "" : "self-center"}`}>
                <Person member={person} />
                {person.biography && <Prose text={person.biography} className="mt-5 max-w-3xl leading-relaxed text-charcoal/75" />}
              </div>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Timeline({ years }: { years: AboutPage["highlights"] }) {
  return (
    <ol className="border-l border-charcoal/20">
      {years.map(({ items, year }) => (
        <li key={year ?? "unknown"} className="relative pb-12 pl-8 last:pb-0 sm:pl-12">
          <span
            aria-hidden="true"
            className={`absolute top-3 -left-[5.5px] size-2.5 rounded-full ring-4 ring-ivory ${year ? "bg-crimson" : "bg-charcoal/35"}`}
          />
          <Reveal y={16}>
            <h3 className={year ? "font-serif text-4xl leading-none tracking-tight text-forest tabular-nums" : "pt-1.5 text-sm font-medium text-charcoal/65"}>
              {year ?? (years.length > 1 ? "Year not recorded" : "Significant moments")}
            </h3>
            <ul className="mt-5 space-y-6">
              {items.map(({ description, title }, i) => (
                <li key={i}>
                  <p lang={mainLanguageOf(title)} className="font-serif text-xl leading-snug break-words sm:text-2xl">
                    <Mixed text={title} serif />
                  </p>
                  {description && (
                    <div className="mt-2">
                      <RowText text={description} />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </Reveal>
        </li>
      ))}
    </ol>
  );
}

const Further = () => (
  <nav aria-labelledby="further" className="py-16 sm:py-20 lg:py-24">
    <Reveal>
      <h2 id="further" className="font-serif text-3xl tracking-tight sm:text-4xl">
        Explore the Center
      </h2>
      <ul className="mt-8 grid gap-x-12 border-t border-charcoal/15 sm:grid-cols-2 lg:grid-cols-3">
        {further.map(({ href, label }) => (
          <li key={href} className="border-b border-charcoal/15">
            <Link
              href={href}
              className="group flex items-center justify-between gap-6 py-5 font-serif text-2xl tracking-tight transition-colors duration-300 hover:text-forest"
            >
              <span className="transition-transform duration-500 ease-editorial group-hover:translate-x-1">{label}</span>
              <ArrowUpRight className="size-4 shrink-0 text-charcoal/50" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </Reveal>
  </nav>
);
