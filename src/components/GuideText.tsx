import type { Guide } from '@/platform/content/content';
import { RichText } from './RichText';

/** Guía escrita: de qué va, trucos y preguntas. */
export function GuideText({ guide, title }: { guide: Guide; title: string }) {
  return (
    <section className="guide" aria-labelledby="guide">
      <h2 id="guide">{title}</h2>
      {guide.intro.map((text) => <p key={text}><RichText>{text}</RichText></p>)}
      <div className="guide__columns">
        <div>
          <h3>Trucos</h3>
          <ul className="bullets">{guide.tips.map((text) => <li key={text}><RichText>{text}</RichText></li>)}</ul>
        </div>
        <div>
          <h3>Preguntas frecuentes</h3>
          <dl>{guide.faq.map(([ask, answer]) => <div key={ask}><dt>{ask}</dt><dd><RichText>{answer}</RichText></dd></div>)}</dl>
        </div>
      </div>
    </section>
  );
}
