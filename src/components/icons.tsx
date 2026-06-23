// Icônes inline (aucune dépendance externe). Stroke = currentColor.
type P = { className?: string };
const S = (d: string) => (p: P) => (
  <svg className={p.className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" width="1em" height="1em">{pathify(d)}</svg>
);
function pathify(d: string) { return d.split("|").map((seg, i) => <path key={i} d={seg} />); }

export const Icon = {
  dash: S("M3 13h8V3H3zM13 21h8V11h-8zM13 3v6h8V3zM3 21h8v-6H3z"),
  teacher: S("M12 3a4 4 0 100 8 4 4 0 000-8z|M4 21v-1a6 6 0 0112 0v1"),
  room: S("M3 21V7l9-4 9 4v14|M9 21v-6h6v6"),
  subject: S("M4 4h16v16H4z|M8 4v16|M4 9h4|M4 14h4"),
  klass: S("M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2|M9 11a4 4 0 100-8 4 4 0 000 8|M23 21v-2a4 4 0 00-3-3.9|M16 3.1a4 4 0 010 7.8"),
  clock: S("M12 22a10 10 0 100-20 10 10 0 000 20z|M12 6v6l4 2"),
  link: S("M9 17H7A5 5 0 017 7h2|M15 7h2a5 5 0 010 10h-2|M8 12h8"),
  bolt: S("M13 2L3 14h7l-1 8 10-12h-7z"),
  grid: S("M3 3h7v7H3z|M14 3h7v7h-7z|M14 14h7v7h-7z|M3 14h7v7H3z"),
  plus: S("M12 5v14|M5 12h14"),
  edit: S("M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7|M18.5 2.5a2.1 2.1 0 013 3L12 15l-4 1 1-4z"),
  trash: S("M3 6h18|M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2|M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"),
  close: S("M18 6L6 18|M6 6l12 12"),
  upload: S("M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4|M17 8l-5-5-5 5|M12 3v12"),
  download: S("M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4|M7 10l5 5 5-5|M12 15V3"),
  print: S("M6 9V2h12v7|M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2|M6 14h12v8H6z"),
  check: S("M20 6L9 17l-5-5"),
  warn: S("M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L14.4 3.9a2 2 0 00-3.4 0z|M12 9v4|M12 17h.01"),
  cal: S("M3 4h18v18H3z|M3 9h18|M8 2v4|M16 2v4"),
  users: S("M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2|M9 11a4 4 0 100-8 4 4 0 000 8|M23 21v-2a4 4 0 00-3-3.9|M16 3.1a4 4 0 010 7.8"),
  gear: S("M12 15a3 3 0 100-6 3 3 0 000 6z|M19.4 15a1.6 1.6 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.6 1.6 0 00-2.7 1.1V21a2 2 0 11-4 0v-.1A1.6 1.6 0 007 19.4a1.6 1.6 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.6 1.6 0 00-1.1-2.7H1a2 2 0 110-4h.1A1.6 1.6 0 002.6 7a1.6 1.6 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1A1.6 1.6 0 009 2.6a1.6 1.6 0 001-1.5V1a2 2 0 114 0v.1a1.6 1.6 0 001 1.5 1.6 1.6 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.6 1.6 0 00-.3 1.8V7a1.6 1.6 0 001.5 1H23a2 2 0 110 4h-.1a1.6 1.6 0 00-1.5 1z"),
  search: S("M11 19a8 8 0 100-16 8 8 0 000 16z|M21 21l-4.3-4.3"),
  chart: S("M3 3v18h18|M18 9l-5 5-3-3-4 4"),
  logout: S("M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4|M16 17l5-5-5-5|M21 12H9"),
};
