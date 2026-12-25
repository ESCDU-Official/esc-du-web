import { Link } from "@payloadcms/ui";
import type { WidgetServerProps } from "payload";
import { getDashboard } from "./data";
import { Empty, Panel } from "./panel";

const SHOWN = 5;

export async function Attention({ req }: WidgetServerProps) {
  if (!req.user) return null;
  const { tasks } = await getDashboard(req.payload, req.user);
  return (
    <Panel id="attention" title="Needs attention">
      {tasks.length ? (
        <>
          <ul className="escdu-tasks">
            {tasks.slice(0, SHOWN).map((task) => (
              <li key={task.href}>
                <Link href={task.href} prefetch={false}>
                  <strong>{task.title}</strong>
                  <span>{task.detail}</span>
                </Link>
              </li>
            ))}
          </ul>
          {tasks.length > SHOWN && <p className="escdu-more">And {tasks.length - SHOWN} more.</p>}
        </>
      ) : (
        <Empty title="All clear">Unfinished drafts, unpublished changes and images without alt text appear here.</Empty>
      )}
    </Panel>
  );
}
