import type { RepKind } from "@/lib/store";

/** Everything that can be added to the board, and the one group each piece lives in. */
export type Piece = { id: string; label: string } & (
  | { type: "token"; kind: RepKind; c: string }
  | { type: "field" }
  | { type: "line" }
  | { type: "arrow" }
  | { type: "emoji"; glyph: string }
);
export type GroupId = "people" | "things" | "lines" | "feelings";

const field = (id: string, label: string): Piece => ({ type: "field", id, label });
const emoji = (id: string, glyph: string, label: string): Piece => ({ type: "emoji", id, glyph, label });

/** Added in one tap from the rail; the phone lists them with the people. */
export const ROLE_PIECES: Piece[] = [
  { type: "token", id: "role", kind: "child", c: "#2456C8", label: "Role" },
  { type: "token", id: "event", kind: "neutral", c: "#1F1F1F", label: "Event" },
];

export const PIECE_GROUPS: { id: GroupId; name: string; items: Piece[] }[] = [
  {
    id: "people", name: "People",
    items: [
      { type: "token", id: "anyone", kind: "person", c: "#7FD08A", label: "Anyone" },
      field("man", "Man"), field("woman", "Woman"), field("boy", "Boy"), field("girl", "Girl"), field("elder", "Elder"),
    ],
  },
  {
    id: "things", name: "Things",
    items: [
      { type: "token", id: "object", kind: "object", c: "#D93A2B", label: "Any object" },
      field("house", "House"), field("door", "Door"), field("chair", "Empty chair"), field("mirror", "Mirror"),
      field("stone", "Stone"), field("crystal", "Crystal"), field("water", "Water"), field("flame", "Flame"),
      field("feather", "Feather"), field("flower", "Flower"), field("tree", "Tree"), field("dog", "Dog"), field("dove", "Dove"),
    ],
  },
  {
    id: "lines", name: "Lines",
    items: [
      { type: "line", id: "line", label: "Line" }, { type: "arrow", id: "arrow", label: "Arrow" },
      field("rope", "Rope"), field("chain", "Chain"), field("barrier", "Barrier"), field("circle", "Circle"),
    ],
  },
  {
    id: "feelings", name: "Feelings",
    items: [
      emoji("smiley", "😀", "Smiley"), emoji("sad", "😢", "Sad"), emoji("angry", "😡", "Angry"), emoji("afraid", "😱", "Afraid"),
      emoji("heart", "❤️", "Heart"), emoji("broken-heart", "💔", "Broken heart"), emoji("open-hands", "🤲", "Open hands"), emoji("prayer", "🙏", "Prayer"),
    ],
  },
];

const ALL = [...ROLE_PIECES, ...PIECE_GROUPS.flatMap((g) => g.items)];
export const pieceById = (id: string) => ALL.find((p) => p.id === id);
