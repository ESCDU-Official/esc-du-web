import type { WidgetServerProps } from "payload";
import { getDashboard } from "./data";
import { Empty, Panel } from "./panel";

export async function SeoReadiness({ req }: WidgetServerProps) {
  if (!req.user) return null;
  const { checks } = await getDashboard(req.payload, req.user);
  return (
    <Panel id="seo" title="Search readiness">
      <p className="escdu-panel__lead">How well Google and social media can show your published pages.</p>
      {checks.length ? (
        <ul className="escdu-checks">
          {checks.map(({ done, help, label, total }) => (
            <li key={label} data-complete={done === total || undefined}>
              <div>
                <strong>{label}</strong>
                <span>{help}</span>
              </div>
              <b>{total === 1 ? (done ? "Done" : "To do") : `${done} of ${total}`}</b>
            </li>
          ))}
        </ul>
      ) : (
        <Empty title="Nothing to check yet">Once content is published, this checks its search titles, descriptions and images.</Empty>
      )}
    </Panel>
  );
}
