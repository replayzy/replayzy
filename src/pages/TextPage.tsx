import { Suspense } from 'react';
import { RichText } from '@/components/RichText';
import { Section } from '@/components/Section';
import { useTextPage } from '@/platform/content/content';

/** Página de solo texto (`/about`, `/contact`, `/terms`), escrita en `src/content/`. */
export function TextPage({ id }: { id: string }) {
  return <Suspense fallback={<div className="page page--text" />}><Content id={id} /></Suspense>;
}

function Content({ id }: { id: string }) {
  const page = useTextPage(id);
  if (!page) return null;
  return (
    <div className="page page--text">
      <header className="page__header">
        <h1>{page.title}</h1>
        <p>{page.lead}</p>
      </header>
      {page.sections.map(({ title, text, list }) => (
        <Section key={title} title={title}>
          {text.map((line) => <p key={line}><RichText>{line}</RichText></p>)}
          {list && <ul className="bullets">{list.map((line) => <li key={line}><RichText>{line}</RichText></li>)}</ul>}
        </Section>
      ))}
    </div>
  );
}
