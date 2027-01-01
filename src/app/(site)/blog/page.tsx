import type { Metadata } from "next";
import { ArticleList } from "@/components/blog/article-list";
import { PagePlaceholder } from "@/components/layout/page-placeholder";
import { BLOG_PAGE, type BlogTopic } from "@/content/blog";
import { pageIntros } from "@/content/site";
import { getArticles, type ArticleSummary } from "@/lib/cms/queries";
import { pageTags } from "@/lib/cms/share";

const intro = pageIntros.blog;

export const generateMetadata = async (): Promise<Metadata> => ({
  title: "ESC Blog",
  description: intro.description,
  // Searches and filters are in the address, but they are all this one page.
  ...(await pageTags("/blog")),
});

/** What there is to choose from, so that no filter is offered without a meaningful choice. */
function choicesIn(articles: ArticleSummary[]) {
  const years = new Map<number, Map<number, number>>();
  const topics = new Set<BlogTopic>();
  const languages = new Set<"bn" | "en">();
  for (const { date, language, topic } of articles) {
    const [year, month] = date.split("-").map(Number);
    const months = years.get(year) ?? new Map<number, number>();
    years.set(year, months.set(month, (months.get(month) ?? 0) + 1));
    if (topic) topics.add(topic);
    languages.add(language);
  }
  return {
    years: [...years].map(([year, months]) => ({ year, months: [...months].sort(([a], [b]) => a - b) })),
    topics: [...topics],
    languages: [...languages],
  };
}

export default async function BlogPage() {
  const { articles, lead, preview } = await getArticles();
  // Until something is published, the page stays as it is.
  if (!lead) return <PagePlaceholder {...intro} />;

  // The page itself carries the lead and the first part of the list. The browser fetches the rest
  // when it is needed. A preview carries everything, because drafts are never in that file.
  const others = articles.filter(({ slug }) => slug !== lead.slug);
  const whole = preview || others.length <= BLOG_PAGE;
  const first = [articles.find(({ slug }) => slug === lead.slug)!, ...(whole ? others : others.slice(0, BLOG_PAGE))];

  return (
    <PagePlaceholder {...intro}>
      <ArticleList choices={choicesIn(articles)} first={first} lead={lead} total={articles.length} />
    </PagePlaceholder>
  );
}
