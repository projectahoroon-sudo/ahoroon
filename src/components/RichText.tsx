import { Fragment, type ReactNode } from 'react';

/** Renders the simple markdown used in product descriptions: **bold**, "* " / "- " bullets, blank-line paragraphs. */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).filter(Boolean).map((part, i) =>
    part.startsWith('**') && part.endsWith('**')
      ? <strong key={i} className="font-semibold text-accent-deep">{part.slice(2, -2)}</strong>
      : <Fragment key={i}>{part}</Fragment>
  );
}

export function RichText({ text, className }: { text: string; className?: string }) {
  const blocks: ReactNode[] = [];
  let list: string[] = [];
  const flush = () => {
    if (list.length) {
      blocks.push(
        <ul key={`ul${blocks.length}`} className="list-disc space-y-1.5 pl-5 marker:text-primary">
          {list.map((li, i) => <li key={i}>{inline(li)}</li>)}
        </ul>
      );
      list = [];
    }
  };
  for (const raw of (text || '').split('\n')) {
    const line = raw.trim();
    if (/^[*•-]\s+/.test(line)) { list.push(line.replace(/^[*•-]\s+/, '')); continue; }
    flush();
    if (!line) continue;
    const heading = /^\*\*[^*]+\*\*:?$/.test(line);
    blocks.push(heading
      ? <p key={`h${blocks.length}`} className="pt-1 font-display text-[17px] font-semibold text-accent-deep">{line.replace(/\*\*/g, '')}</p>
      : <p key={`p${blocks.length}`}>{inline(line)}</p>);
  }
  flush();
  return <div className={className}>{blocks}</div>;
}
