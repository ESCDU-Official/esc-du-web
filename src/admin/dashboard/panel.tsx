import { Link } from "@payloadcms/ui";

/** The frame around every dashboard widget. */
export function Panel({
  action,
  children,
  id,
  title,
}: {
  action?: { label: string; href: string };
  children: React.ReactNode;
  id: string;
  title: string;
}) {
  return (
    <section className="escdu-panel" aria-labelledby={`escdu-${id}`}>
      <header>
        <h2 id={`escdu-${id}`}>{title}</h2>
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
