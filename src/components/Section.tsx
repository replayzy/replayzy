import type { ReactNode } from 'react';
import { useId } from 'react';
import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';

interface Props {
  title: string;
  lead?: string;
  link?: { to: string; label: string };
  children: ReactNode;
}

export function Section({ title, lead, link, children }: Props) {
  const id = useId();
  return (
    <section className="section" aria-labelledby={id}>
      <header className="section__header">
        <div>
          <h2 id={id}>{title}</h2>
          {lead && <p>{lead}</p>}
        </div>
        {link && <Link className="section__link" to={link.to}>{link.label} <ArrowRight aria-hidden size={16} /></Link>}
      </header>
      {children}
    </section>
  );
}
