import { Link } from "@payloadcms/ui";

/** The frame around every dashboard widget. */
export function Panel({
  action,
  children,
  count,
  id,
  title,
}: {
  action?: { label: string; href: string };
  children: React.ReactNode;
  /** Beside the title. Nothing for none. */
  count?: number;
  id: string;
  title: string;
}) {
  return (
    <section className="escdu-panel" aria-labelledby={`escdu-${id}`}>
      <header>
        <h2 id={`escdu-${id}`}>
          {title}
          {Boolean(count) && <span className="escdu-panel__count">{count}</span>}
        </h2>
        {action && (
          <Link href={action.href} prefetch={false}>
            {action.label}
          </Link>
        )}
      </header>
      {children}
    </section>
  );
}

export function Empty({ children, title }: { children: React.ReactNode; title: string }) {
  return (
    <div className="escdu-empty">
      <strong>{title}</strong>
      <p>{children}</p>
    </div>
  );
}
