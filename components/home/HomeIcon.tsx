const PATHS = {
  check: "m5 13 4 4L19 7",
  arrow: "M5 12h14M13 6l6 6-6 6",
  menu: "M4 7h16M4 12h16M4 17h16",
  close: "M6 6l12 12M18 6 6 18",
  turn: "M20 11a8 8 0 1 0-2.3 6.2M20 4v7h-7",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  reset: "M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3",
  camera: "M22 18a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h3.5L9 4h6l1.5 3H20a2 2 0 0 1 2 2zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z",
  place: "M12 15.4a3.4 3.4 0 1 0 0-6.8 3.4 3.4 0 0 0 0 6.8zM12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4",
  call: "M5 6.5h7a3 3 0 0 1 3 3v5a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3v-5a3 3 0 0 1 3-3zM15 10.5l6.5-3.2v9.4L15 13.5",
  pieces: "M5 3h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM17.5 3l4 7h-8zM6.5 21a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM17.5 14v7M14 17.5h7",
  list: "M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01",
  link: "M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71",
  save: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3",
  story: "M12 6c-2.5-2-6-2-9-1v13c3-1 6.500-1 9 1 2.500-2 6-2 9-1V5c-3-1-6.500-1-9 1zM12 6v13",
};

export type HomeIconName = keyof typeof PATHS;

export function HomeIcon({ n, size = 18 }: { n: HomeIconName; size?: number }) {
  return (
    <svg
      viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
    >
      <path d={PATHS[n]} />
    </svg>
  );
}
