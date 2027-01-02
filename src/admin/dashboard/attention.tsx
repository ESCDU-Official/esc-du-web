import { Link } from "@payloadcms/ui";
import type { WidgetServerProps } from "payload";
import { getDashboard, type Task } from "./data";
import { Empty, Panel } from "./panel";

const SHOWN = 5;

const Tasks = ({ tasks }: { tasks: Task[] }) => (
  <ul className="escdu-tasks">
    {tasks.map((task) => (
      <li key={task.href + task.title}>
        <Link href={task.href} prefetch={false}>
          <strong>{task.title}</strong>
          <span>{task.detail}</span>
        </Link>
      </li>
    ))}
  </ul>
);

export async function Attention({ req }: WidgetServerProps) {
  if (!req.user) return null;
  const { tasks } = await getDashboard(req.payload, req.user);
  const rest = tasks.slice(SHOWN);
  return (
    <Panel id="attention" title="Needs attention" count={tasks.length}>
      {tasks.length ? (
        <>
          <Tasks tasks={tasks.slice(0, SHOWN)} />
          {rest.length > 0 && (
            <details className="escdu-rest">
              <summary>Show {rest.length} more</summary>
              <Tasks tasks={rest} />
            </details>
          )}
        </>
      ) : (
        <Empty title="All clear">Unfinished drafts, unpublished changes and images without alt text appear here.</Empty>
      )}
    </Panel>
  );
}
