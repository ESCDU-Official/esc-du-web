import Link from "next/link";
import { ARCHIVE, disciplineKeys, disciplines, type Discipline } from "@/content/books";
import { cloth } from "./book-cover";

const heights: Record<Discipline, string> = {
  microeconomics: "h-[88%]",
  macroeconomics: "h-[78%]",
  "development-economics": "h-full",
  "behavioral-economics": "h-[93%]",
  "political-economy": "h-[83%]",
};

/** The five disciplines, as five volumes on a shelf. The one that is open is pulled out a little. */
export function Spines({ counts, current }: { counts: Partial<Record<Discipline, number>>; current?: Discipline }) {
  return (
    <nav aria-label="Disciplines" className="w-full max-w-[34rem]">
      <ul className="flex h-[19rem] items-end justify-center gap-1.5 border-b-[10px] border-[#cfc6b1] px-2 shadow-[0_22px_24px_-22px_rgb(10_31_21/0.55)] sm:h-[25rem] sm:gap-2.5 sm:px-5">
        {disciplineKeys.map((key) => {
          const count = counts[key] ?? 0;
          const here = key === current;
          return (
            <li key={key} className={`min-w-0 flex-1 ${heights[key]}`}>
              <Link
                href={`${ARCHIVE}/${key}`}
                aria-current={here ? "page" : undefined}
                className={`relative flex h-full flex-col items-center justify-between rounded-t-[4px] px-1 pt-5 pb-3 shadow-[inset_7px_0_9px_-7px_rgb(255_255_255/0.45),inset_-9px_0_11px_-8px_rgb(0_0_0/0.5)] transition-transform duration-500 ease-editorial hover:-translate-y-2.5 focus-visible:-translate-y-2.5 ${here ? "-translate-y-4" : ""} ${cloth[key]}`}
              >
                <span aria-hidden="true" className="absolute inset-x-0 top-2.5 h-px bg-current opacity-40" />
                <span className="font-serif text-lg leading-none tracking-tight whitespace-nowrap [writing-mode:vertical-rl] sm:text-2xl">{disciplines[key]}</span>
                <span aria-hidden="true" className={`mt-3 border-t border-current/40 pt-2 text-xs tabular-nums ${count ? "" : "opacity-0"}`}>
                  {count}
                </span>
                {count > 0 && <span className="sr-only">, {count === 1 ? "1 book" : `${count} books`}</span>}
                {here && <span aria-hidden="true" className="absolute -top-1 right-2 h-9 w-2 bg-crimson sm:right-3 sm:w-2.5" />}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
