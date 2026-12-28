const BANGLA = /[\u0980-\u09ff]/g;
/** A Bangla word or phrase inside other text, with the spaces and signs between its words. */
const PHRASE = /([\u0980-\u09ff](?:[\u0980-\u09ff\u200c\u200d\u0964\s,;:’'-]*[\u0980-\u09ff\u0964])?)/;

/** The language a text is mostly in. An English sentence that names something in Bangla stays English. */
export const mainLanguageOf = (text: string) => {
  const bangla = text.match(BANGLA)?.length ?? 0;
  return bangla > (text.match(/[a-z]/gi)?.length ?? 0) ? "bn" : undefined;
};

/** The language of a text of its own, whatever the page around it is in. */
export const textLanguage = (text: string) => mainLanguageOf(text) ?? "en";

/** A text whose Bangla phrases are marked as Bangla, for the right lettering and for screen readers. */
export function Mixed({ serif, text }: { serif?: boolean; text: string }) {
  if (mainLanguageOf(text) || !PHRASE.test(text)) return text;
  return text.split(PHRASE).map((part, i) =>
    i % 2 ? (
      <span key={i} lang="bn" className={serif ? "font-serif" : undefined}>
        {part}
      </span>
    ) : (
      part
    ),
  );
}

/** Text from a plain field, in which every line is a paragraph. */
export function Prose({ className = "", serif, text }: { className?: string; serif?: boolean; text: string }) {
  return (
    <div className={`space-y-5 break-words ${className}`}>
      {text
        .split(/\n+/)
        .filter(Boolean)
        .map((paragraph, i) => (
          <p key={i} lang={mainLanguageOf(paragraph)} className={serif ? "font-serif" : undefined}>
            <Mixed text={paragraph} serif={serif} />
          </p>
        ))}
    </div>
  );
}
