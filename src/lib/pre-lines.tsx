// Code text for a server-rendered <pre>, one <span> per line with each line's
// newline inside its span. Astro's HTML compression collapses a newline that is
// followed by indentation, so a single text node lost every leading tab
// ("\n\tg.adj…" became "\ng.adj…") and no longer matched the client's text on
// hydration. With the newline closing each span, no indentation ever follows one.
export function preLines(text: string = "") {
  const lines = text.split('\n');
  if (lines[lines.length - 1] === '') lines.pop();
  return lines.map((line, i) => <span key={i}>{line + (i < lines.length - 1 || text.endsWith('\n') ? '\n' : '')}</span>);
}
