import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { CommitteePage } from "@/components/committee/committee-page";
import { getArchive, getCommittee } from "@/lib/cms/queries";
import { pageTags } from "@/lib/cms/share";
import { languageOf } from "@/lib/committee";

type Props = PageProps<"/hall-of-fame/[session]">;

// Built on the first visit, then kept until something is published.
export const generateStaticParams = () => [];

async function find({ params }: Props) {
  const { session } = await params;
  const { current, former } = await getArchive();
  // A former committee can be put back in office. Links to its old address then lead to where it is now.
  if (current?.address === session) redirect("/executive-committee");
  const at = former.findIndex(({ address }) => address === session);
  const committee = at < 0 ? null : await getCommittee(former[at].id);
  return committee && { at, committee, former };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const found = await find(props);
  if (!found) return { title: "Page not found", robots: { index: false } };
  const { introduction, photo, title } = found.committee;
  return {
    title: `${title}, Hall of Fame`,
    description: introduction ?? `The members of the ${title} executive committee of the Economics Study Center.`,
    ...(await pageTags(`/hall-of-fame/${found.former[found.at].address}`, photo)),
  };
}

export default async function SessionPage(props: Props) {
  const found = await find(props);
  if (!found) notFound();
  const { at, committee, former } = found;
  const neighbours = [
    { label: "Earlier", session: former[at + 1], icon: ArrowLeft },
    { label: "Later", session: former[at - 1], icon: ArrowRight },
  ];

  return (
    <CommitteePage
      archive
      committee={committee}
      eyebrow="Hall of Fame"
      back={{ label: "Back to the Hall of Fame", href: "/hall-of-fame" }}
      aside={
        former.length > 1 && (
          <nav aria-label="Sessions" className="lg:sticky lg:top-28 lg:max-h-[calc(100vh-9rem)] lg:overflow-y-auto">
            <ul className="flex flex-wrap gap-x-5 gap-y-1 font-serif text-lg tabular-nums lg:block">
              {former.map(({ address, title }, i) => (
                <li key={address} lang={languageOf(title)}>
                  <Link
                    href={`/hall-of-fame/${address}`}
                    aria-current={i === at ? "page" : undefined}
                    className="block border-b-2 border-transparent py-1.5 break-words text-charcoal/65 transition-colors duration-300 hover:text-forest aria-[current]:border-crimson aria-[current]:text-forest lg:border-b-0 lg:border-l-2 lg:pl-4"
                  >
                    {title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )
      }
    >
      {former.length > 1 && (
        <nav aria-label="Neighbouring sessions" className="mt-20 grid grid-cols-2 gap-6 border-y border-charcoal/15 py-8">
          {neighbours.map(({ icon: Icon, label, session }, i) =>
            session ? (
              <Link key={label} href={`/hall-of-fame/${session.address}`} className={`group min-w-0 ${i ? "col-start-2 text-right" : ""}`}>
                <span className={`flex items-center gap-2 text-sm text-charcoal/65 ${i ? "flex-row-reverse" : ""}`}>
                  <Icon className="size-4" aria-hidden="true" />
                  {label}
                </span>
                <span lang={languageOf(session.title)} className="mt-2 block font-serif text-2xl tracking-tight break-words tabular-nums transition-colors duration-300 group-hover:text-forest sm:text-3xl">
                  {session.title}
                </span>
              </Link>
            ) : null,
          )}
        </nav>
      )}
    </CommitteePage>
  );
}
