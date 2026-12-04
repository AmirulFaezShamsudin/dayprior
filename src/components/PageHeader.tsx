import type { ReactNode } from 'react';

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="pt-safe">
      <h1 className="mt-2 text-[28px] leading-tight font-bold">{title}</h1>
      {children}
    </header>
  );
}

export function ListGroup({ title, count, children, empty }: { title: string; count?: number; children: ReactNode; empty?: string }) {
  const isEmpty = count === 0;
  return (
    <section className="mt-6">
      <h2 className="px-1 text-[13px] font-semibold tracking-wide text-muted uppercase">
        {title}
        {count !== undefined && ` (${count})`}
      </h2>
      {isEmpty ? (
        <p className="mt-2 rounded-2xl bg-card px-4 py-4 text-[15px] text-muted">{empty ?? 'Nothing here.'}</p>
      ) : (
        <ul className="mt-2 overflow-hidden rounded-2xl bg-card">{children}</ul>
      )}
    </section>
  );
}
