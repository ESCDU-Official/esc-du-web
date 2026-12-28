import { RichText, type JSXConvertersFunction } from "@payloadcms/richtext-lexical/react";
import { Mixed, textLanguage } from "@/components/about/prose";
import { widthWithin } from "@/components/about/section";
import { articleConverters } from "@/components/announcements/article-body";
import { nodesIn, notesIn } from "@/content/blog";
import type { ArticlePage } from "@/lib/cms/queries";

type Text = Pick<ArticlePage, "body" | "preview" | "references">;
/** For one of several texts on a page: their notes and references must not share addresses, and their headings stand under its title. */
type Within = { anchor: string; name: string };
const at = (within: Within | undefined, id: string) => (within ? `${within.anchor}-${id}` : id);

const mark = "article-mark";

/**
 * The text of an article: what every formatted text can hold, and also notes,
 * citations and tables. Notes are numbered here, in the order of the text, so
 * that adding one never leaves a wrong number behind.
 */
const converters =
  ({ body, preview, references }: Text, within?: Within): JSXConvertersFunction =>
  (args) => {
    const notes = notesIn(body);
    const tables = [...nodesIn(body?.root)].filter((node) => node.type === "table");
    return {
      ...articleConverters(preview, { widthOf: (image) => widthWithin(image, "85vh") })(args),
      ...(within && {
        heading: ({ node, nodesToJSX }) => {
          const Heading = `h${Number(node.tag.slice(1)) + 1}` as "h3";
          return <Heading>{nodesToJSX({ nodes: node.children })}</Heading>;
        },
      }),
      table: ({ node, nodesToJSX }) => (
        // Wide tables scroll sideways by themselves, with the keyboard too.
        <div className="article-table" role="region" aria-label={[`Table ${tables.indexOf(node as never) + 1}`, within?.name].filter(Boolean).join(", ")} tabIndex={0}>
          <table>
            <tbody>{nodesToJSX({ nodes: node.children })}</tbody>
          </table>
        </div>
      ),
      tablerow: ({ node, nodesToJSX }) => <tr>{nodesToJSX({ nodes: node.children })}</tr>,
      tablecell: ({ node, nodesToJSX }) => {
        const Cell = node.headerState ? "th" : "td";
        const span = (count: unknown) => (typeof count === "number" && count > 1 ? count : undefined);
        return (
          // 1 and 3 are cells of the top row, 2 of the first column.
          <Cell scope={node.headerState ? (node.headerState === 2 ? "row" : "col") : undefined} colSpan={span(node.colSpan)} rowSpan={span(node.rowSpan)}>
            {nodesToJSX({ nodes: node.children })}
          </Cell>
        );
      },
      inlineBlocks: {
        note: ({ node }: { node: unknown }) => {
          const number = notes.indexOf(node as never) + 1;
          return (
            <sup>
              <a id={at(within, `note-${number}-mark`)} href={`#${at(within, `note-${number}`)}`} aria-label={`Note ${number}`} className={mark}>
                {number}
              </a>
            </sup>
          );
        },
        citation: ({ node }: { node: { fields: { reference?: number } } }) => {
          const number = Number(node.fields.reference);
          // Only in a draft can a citation have no reference.
          return references[number - 1] ? (
            <a href={`#${at(within, `reference-${number}`)}`} aria-label={`Reference ${number}`} className={mark}>
              [{number}]
            </a>
          ) : (
            `[${number || "?"}]`
          );
        },
      },
    };
  };

export function ReaderBody({ article, within }: { article: Text; within?: Within }) {
  if (!article.body) return null;
  return <RichText data={article.body} converters={converters(article, within)} className="article-body article-long" />;
}

const heading = "font-serif text-2xl tracking-tight";
const list = "mt-5 list-decimal space-y-3 pl-6 text-[0.9375rem] leading-relaxed break-words text-charcoal/80 marker:text-charcoal/60 marker:tabular-nums";
const target = "scroll-mt-28 pl-1.5 focus:bg-mint/25 target:bg-mint/25";

export function Notes({ body, within }: Pick<ArticlePage, "body"> & { within?: Within }) {
  const notes = notesIn(body);
  if (!notes.length) return null;
  const Heading = within ? "h3" : "h2";
  return (
    <section lang="en" aria-labelledby={at(within, "notes-title")} className="mt-14 border-t border-charcoal/15 pt-8">
      <Heading id={at(within, "notes-title")} className={heading}>
        Notes
      </Heading>
      <ol className={list}>
        {notes.map(({ fields }, i) => {
          const text = String(fields?.text ?? "");
          return (
            <li key={i} id={at(within, `note-${i + 1}`)} className={target}>
              <span lang={textLanguage(text)} className="whitespace-pre-line">
                <Mixed text={text} />
              </span>{" "}
              <a href={`#${at(within, `note-${i + 1}-mark`)}`} aria-label={`Back to note ${i + 1} in the text`} className="px-1 text-forest hover:underline">
                {/* The added sign keeps phones from drawing an emoji. */}
                {"↩\ufe0e"}
              </a>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export function References({ references, within }: Pick<ArticlePage, "references"> & { within?: Within }) {
  if (!references.length) return null;
  const Heading = within ? "h3" : "h2";
  return (
    <section lang="en" aria-labelledby={at(within, "references-title")} className="mt-14 border-t border-charcoal/15 pt-8">
      <Heading id={at(within, "references-title")} className={heading}>
        References
      </Heading>
      <ol className={list}>
        {references.map(({ text, url }, i) => (
          <li key={i} id={at(within, `reference-${i + 1}`)} className={target}>
            {text && (
              <span lang={textLanguage(text)}>
                <Mixed text={text} />{" "}
              </span>
            )}
            {url && (
              <a href={url} target="_blank" rel="noopener noreferrer" className="break-all text-forest underline decoration-forest/40 underline-offset-4 hover:decoration-forest">
                {url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
