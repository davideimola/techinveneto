import { Fragment, type ReactNode } from "react";

/**
 * An Event's description, written by its Source, shown as text. It is never rendered as HTML:
 * only `[label](url)` and bare http(s) links become links, so a feed cannot put markup or
 * scripts on the page.
 */
export function Description({ text }: { text: string }) {
  const paragraphs = text.split(/\n{2,}/).filter((p) => p.trim());
  if (paragraphs.length === 0) return null;
  return (
    <div className="description">
      {paragraphs.map((p, i) => (
        // Paragraphs have no identity of their own; their order never changes.
        // biome-ignore lint/suspicious/noArrayIndexKey: static text
        <p key={i}>{linkify(p)}</p>
      ))}
    </div>
  );
}

const LINK = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)|(https?:\/\/[^\s)\]]+)/g;

function linkify(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(LINK)) {
    const at = m.index ?? 0;
    out.push(<Fragment key={`t${at}`}>{text.slice(last, at)}</Fragment>);
    const href = m[2] ?? m[3];
    out.push(
      <a key={`a${at}`} href={href} rel="noopener nofollow">
        {m[1] ?? href}
      </a>
    );
    last = at + m[0].length;
  }
  out.push(<Fragment key="end">{text.slice(last)}</Fragment>);
  return out;
}
