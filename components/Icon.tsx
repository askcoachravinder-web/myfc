/** One line-icon set for the board, all on a 24px grid with the same stroke. */
const PATHS = {
  back: "M15 5l-7 7 7 7",
  undo: "M9 6L4 11l5 5M4 11h10a5 5 0 0 1 0 10h-3",
  redo: "M15 6l5 5-5 5M20 11H10a5 5 0 0 0 0 10h3",
  play: "M8 5l11 7-11 7z",
  pause: "M8 5v14M16 5v14",
  camera: "M4 8h4l2-3h4l2 3h4v11H4zM12 16.5a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6",
  note: "M6 3h9l4 4v14H6zM9 11h7M9 15h7",
  more: "M5 11.5v1M12 11.5v1M19 11.5v1",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  fit: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
  tools: "M14 6a4 4 0 0 0-5 5L3 17l4 4 6-6a4 4 0 0 0 5-5l-3 3-3-1-1-3z",
  turn: "M20 12a8 8 0 1 1-2.5-5.8M20 4v5h-5",
  copy: "M9 9h11v11H9zM5 15H4V4h11v1",
  bin: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13",
  edit: "M4 20l1-4L16 5l3 3L8 19z",
  x: "M6 6l12 12M18 6L6 18",
  text: "M5 6V4h14v2M12 4v16M9 20h6",
  arrow: "M4 12h16M14 6l6 6-6 6",
  pen: "M4 20l3-1L19 7l-2-2L5 17z",
  picture: "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4",
  face: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M9 10h.01M15 10h.01M8.5 14.5a4.5 4.5 0 0 0 7 0",
  group: "M4 4h9v9H4zM11 11h9v9h-9z",
  ungroup: "M4 4h7v7H4zM14 14h6v6h-6z",
  things: "M12 3l4 7H8zM4 14h6v6H4zM17 20a3 3 0 1 0 0-6 3 3 0 0 0 0 6",
  people: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M2.5 20a6.5 6.5 0 0 1 13 0M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.2a6.5 6.5 0 0 1 3.5 5.8",
  lines: "M4 7h16M4 16h15M15 12l4 4-4 4",
  drop: "M12 3s7 7 7 11a7 7 0 0 1-14 0c0-4 7-11 7-11z",
  lock: "M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3",
  tag: "M4 12V4h8l8 8-8 8zM8 8h.01",
  breath: "M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6",
  flag: "M6 21V4h12l-3 4 3 4H6",
  move: "M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3",
  keys: "M3 6h18v12H3zM7 10h.01M11 10h.01M15 10h.01M8 14h8",
  end: "M6 6h12v12H6z",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ n }: { n: IconName }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[n]} />
    </svg>
  );
}
