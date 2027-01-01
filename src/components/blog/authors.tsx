import { ArrowUpRight } from "lucide-react";
import { Prose, textLanguage } from "@/components/about/prose";
import { Portrait } from "@/components/committee/portrait";
import type { ArticleAuthor } from "@/lib/cms/queries";

/** The words on the link, which its full name also begins with. */
const service = (profile: string) => (/^https:\/\/([\w-]+\.)?linkedin\.com\//i.test(profile) ? "LinkedIn" : "Profile");

/** The writers of whom more than the name is known. The byline already names everyone. */
export function Authors({ writers }: { writers: ArticleAuthor[] }) {
  const known = writers.filter(({ biography, image, position, profile }) => biography || image || position || profile);
  if (!known.length) return null;
  return (
    <section lang="en" aria-labelledby="authors-title" className="mt-14 border-t border-charcoal/15 pt-8">
      <h2 id="authors-title" className="font-serif text-2xl tracking-tight">
        {writers.length === 1 ? "About the author" : "About the authors"}
      </h2>
      <ul className="mt-6 space-y-8">
        {known.map(({ biography, image, name, position, profile }, i) => (
          <li key={i} className="flex items-start gap-5 sm:gap-6">
            {image && (
              <div className="relative aspect-[4/5] w-20 shrink-0 overflow-hidden rounded-xl sm:w-24">
                <Portrait image={image} sizes={(k) => `${6 * k}rem`} />
              </div>
            )}
            <div className="min-w-0">
              <h3 lang={textLanguage(name)} className="font-serif text-xl leading-snug break-words">
                {name}
              </h3>
              {position && (
                <p lang={textLanguage(position)} className="mt-1 text-sm break-words text-forest">
                  {position}
                </p>
              )}
              {biography && <Prose text={biography} className="mt-3 text-[0.9375rem] leading-relaxed text-charcoal/75" />}
              {profile && (
                <a
                  href={profile}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${service(profile)}: ${name} (opens in a new tab)`}
                  className="mt-2 inline-flex items-center gap-1 py-1 text-sm font-medium text-charcoal/75 underline decoration-charcoal/25 underline-offset-4 transition-colors duration-300 hover:text-forest"
                >
                  {service(profile)}
                  <ArrowUpRight className="size-3" aria-hidden="true" />
                </a>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
