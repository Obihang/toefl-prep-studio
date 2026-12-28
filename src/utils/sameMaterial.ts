type Material = {title: string; passage?: string; script?: string; lecture?: string; text?: string};
const words = (s: string) => s.toLowerCase().match(/[a-z]{4,}/g) ?? [];

export function sameMaterial(a: Material, b: Material) {
  const title = new Set(words(a.title));
  if (a.title && a.title.trim().toLowerCase() === b.title.trim().toLowerCase()) return true;
  const common = [...new Set(words(b.title))].filter(w => title.has(w) &&
    !/^(with|from|that|this|their|about|academic|lecture|talk|reading|history|study|science|into|through)$/.test(w));
  if (common.length >= 2) return true;
  const body = (x: Material) => words(x.passage || x.script || x.lecture || x.text || '').join(' ');
  const source = body(a);
  const tokens = body(b).split(' ');
  for (let i = 0; i + 8 <= tokens.length; i++) {
    if (source.includes(tokens.slice(i, i + 8).join(' '))) return true;
  }
  return false;
}

export function preferFreshMaterial<T>(pool: T[], type: string, history: {section: string; taskTitle: string}[]) {
  const other = type === 'reading-academic' ? 'Listening' : type === 'listening-academic-talk' ? 'Reading' : '';
  if (!other) return pool;
  const titles = history.filter(h => h.section === other && h.taskTitle);
  const fresh = pool.filter(item => {
    const title = (item as {title?: string}).title;
    return !title || !titles.some(h => sameMaterial({title}, {title: h.taskTitle}));
  });
  return fresh.length ? fresh : pool;
}
