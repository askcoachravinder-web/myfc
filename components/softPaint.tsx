import { useId } from "react";

/** The colour with a little over half white mixed in: the lit side of a figure. */
const lit = (c: string) =>
  `#${[1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * 0.45 + 255 * 0.55).toString(16).padStart(2, "0")).join("")}`;

/**
 * Soft light from the top left, made from the figure's own colour. Put `defs` inside the svg and
 * use `paint` where the colour would go. Long pieces (`longH` = their drawing height) are lit from above.
 * The true colour is reached early, so figures stay easy to tell apart and pale ones keep their edge.
 */
export function useSoftPaint(color: string, longH?: number) {
  // Each drawing has its own gradient: one shared by several would vanish when its owner is hidden.
  const id = `soft${useId().replace(/\W/g, "")}`;
  if (!/^#[\da-f]{6}$/i.test(color)) return { defs: null, paint: color };
  const stops = (
    <>
      <stop stopColor={lit(color)} />
      <stop offset=".62" stopColor={color} />
    </>
  );
  return {
    paint: `url(#${id})`,
    // Measured in drawing units, so all parts of a figure share one light and straight strokes work too.
    defs: (
      <defs>
        {longH ? (
          <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={longH}>{stops}</linearGradient>
        ) : (
          <radialGradient id={id} gradientUnits="userSpaceOnUse" cx="34" cy="30" r="71">{stops}</radialGradient>
        )}
      </defs>
    ),
  };
}
