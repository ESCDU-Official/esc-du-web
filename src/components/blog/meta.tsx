import { Fragment } from "react";
import { Mixed, textLanguage } from "@/components/about/prose";
import { blogTopics } from "@/content/blog";
import type { ArticleSummary } from "@/lib/cms/queries";
import { dayLabel } from "@/lib/event-times";

/** The names of the authors, each in its own language. */
export const Byline = ({ names }: { names: string[] }) =>
  names.map((name, i) => (
    <Fragment key={i}>
      {i > 0 && ", "}
      <span lang={textLanguage(name)}>{name}</span>
    </Fragment>
  ));

/** The date, the reading time and the topic, in the same order everywhere. */
export function ArticleMeta({ article: a, topic = true }: { article: Pick<ArticleSummary, "date" | "draft" | "minutes" | "topic">; topic?: boolean }) {
  return (
    <p lang="en" className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-charcoal/65">
      {a.draft && <span className="rounded-full bg-crimson/10 px-3 py-1 text-xs font-medium text-charcoal">Draft</span>}
      {topic && a.topic && <span className="font-medium text-forest">{blogTopics[a.topic]}</span>}
      <time dateTime={a.date}>{dayLabel(a.date)}</time>
      {a.minutes > 0 && <span>{a.minutes} min read</span>}
    </p>
  );
}

/** A title in its own language, with Bangla phrases marked. */
export const Titled = ({ text }: { text: string }) => <Mixed serif text={text} />;
