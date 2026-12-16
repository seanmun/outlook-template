import { z } from "zod";
import { AlignSchema, ColorSchema, PaddingSchema } from "../fields";
import { safeColor, style } from "../html";
import { defineModule } from "./types";
import { alignedBlock, moduleRow, TABLE_ATTRS } from "./shared";

/**
 * Seasonal decorations drawn with nothing but coloured table cells and text characters, so they
 * need no picture and survive Outlook's Word engine: a pixel-art Christmas tree, a snowman with
 * a present, a candy cane stripe and a row of snowflakes.
 */
export const DECORATION_DESIGNS = ["tree", "snowman", "candy", "snow"] as const;
export type DecorationDesign = (typeof DECORATION_DESIGNS)[number];

const Content = z.object({});
const Settings = z.object({
  design: z.enum(DECORATION_DESIGNS),
  size: z.number().int().min(1).max(3),
  align: AlignSchema,
  backgroundColor: ColorSchema,
  color: ColorSchema,
  accentColor: ColorSchema,
  padding: PaddingSchema,
});
type C = z.infer<typeof Content>;
type S = z.infer<typeof Settings>;

/**
 * The tree, one character per square: G tree, S star, O ornament, T trunk, "." nothing.
 * Every row is the same length, so each renders as a table of the same width and they stack exactly.
 */
const TREE = [
  ".......S.......",
  "......SSS......",
  ".......G.......",
  "......GGG......",
  ".....GGOGG.....",
  "....GGGGGGG....",
  ".....GGGGG.....",
  "....GGGGOGG....",
  "...GGOGGGGGG...",
  "..GGGGGGGGGGG..",
  "....GGGGGGG....",
  "...GGGGOGGGG...",
  "..GGGGGGGGGOG..",
  ".GGOGGGGGGGGGG.",
  "GGGGGGGGGGGGGGG",
  "......TTT......",
  "......TTT......",
];
const TRUNK = "#7a4a21";
/** Square size in px for sizes 1 to 3. */
const TREE_SQUARE = [8, 12, 16];

/** The snowman: K outline, hat, eyes and buttons, W snow, N nose, C scarf. Drawn with an outline so it shows on white. */
const SNOWMAN = [
  "....KKKKK....",
  "....KKKKK....",
  "....KKKKK....",
  "..KKKKKKKKK..",
  "...KWWWWWK...",
  "..KWWKWKWWK..",
  "..KWWWNNNWK..",
  "..KWWWWWWWK..",
  "...KWWWWWK...",
  "..CCCCCCCCC..",
  ".KWWWWWWCCWK.",
  "KWWWWWKWCCWWK",
  "KWWWWWWWWWWWK",
  "KWWWWWKWWWWWK",
  "KWWWWWWWWWWWK",
  "KWWWWWKWWWWWK",
  "KWWWWWWWWWWWK",
  ".KWWWWWWWWWK.",
  "..KKKKKKKKK..",
];
/** The present that stands beside the snowman, on the same ground: P box, R ribbon and bow. */
const PRESENT = ["..RR.RR..", "...RRR...", "PPPPRPPPP", "PPPPRPPPP", ".PPPRPPP.", ".PPPRPPP.", ".RRRRRRR.", ".PPPRPPP.", ".PPPRPPP.", ".PPPRPPP."];
const SNOWMAN_SCENE = SNOWMAN.map((row, i) => `${row}.${PRESENT[i - (SNOWMAN.length - PRESENT.length)] ?? ".".repeat(PRESENT[0].length)}`);
const SNOWMAN_SQUARE = [7, 10, 14];
const INK = "#2b2f36";
const CARROT = "#f28c28";
/** Stripe height in px for sizes 1 to 3. */
const CANDY_HEIGHT = [6, 10, 14];
/** Snowflake text size in px for sizes 1 to 3. */
const SNOW_SIZE = [16, 22, 30];

/** A cell that is only a block of colour. The same recipe as the divider line, which Outlook is known to draw. */
function block(width: number, height: number, color: string | null): string {
  const bg = color ? ` bgcolor="${color}"` : "";
  return `<td width="${width}" height="${height}"${bg} style="${style({
    width: `${width}px`,
    height: `${height}px`,
    "background-color": color,
    "font-size": 0,
    "line-height": 0,
    "mso-line-height-rule": "exactly",
  })}">&nbsp;</td>`;
}

function fixedTable(width: number, cells: string): string {
  return `<table ${TABLE_ATTRS} width="${width}" style="${style({ width: `${width}px`, "border-collapse": "collapse" })}"><tr>${cells}</tr></table>`;
}

/** A picture made of squares: one character per square, each row its own table of the same width. */
function squares(grid: string[], u: number, colors: Record<string, string | null>): string {
  const width = grid[0].length * u;
  const rows = grid.map((row) => {
    // Neighbouring squares of one colour become a single wider cell.
    const runs = row.match(/(.)\1*/g) ?? [];
    return `<tr><td style="font-size:0;line-height:0;">${fixedTable(width, runs.map((run) => block(run.length * u, u, colors[run[0]])).join(""))}</td></tr>`;
  });
  return `<table ${TABLE_ATTRS} width="${width}" style="${style({ width: `${width}px`, "border-collapse": "collapse" })}">${rows.join("")}</table>`;
}

function tree(s: S): string {
  return squares(TREE, TREE_SQUARE[s.size - 1], { G: safeColor(s.color), S: safeColor(s.accentColor), O: safeColor(s.accentColor), T: TRUNK, ".": null });
}

function snowman(s: S): string {
  return squares(SNOWMAN_SCENE, SNOWMAN_SQUARE[s.size - 1], { K: INK, W: "#ffffff", N: CARROT, C: safeColor(s.color), P: safeColor(s.color), R: safeColor(s.accentColor), ".": null });
}

function candy(s: S, available: number): string {
  const height = CANDY_HEIGHT[s.size - 1];
  // An odd number of stripes, so the strip starts and ends on the main colour.
  let count = Math.max(3, Math.round(available / (height * 3)));
  if (count % 2 === 0) count -= 1;
  const each = Math.floor(available / count);
  const cells = Array.from({ length: count }, (_, i) => block(i === count - 1 ? available - each * (count - 1) : each, height, safeColor(i % 2 === 0 ? s.color : s.accentColor)));
  return fixedTable(available, cells.join(""));
}

function snow(s: S, available: number, fontFamily: string): string {
  const size = SNOW_SIZE[s.size - 1];
  // Two snowflake characters that have no emoji form, so they stay one flat colour everywhere.
  const count = Math.max(3, Math.min(15, Math.floor(available / (size * 2.4))));
  const flakes = Array.from({ length: count }, (_, i) => (i % 2 === 0 ? "&#10053;" : "&#10054;")).join("&nbsp;&nbsp;&nbsp;");
  return `<table ${TABLE_ATTRS} style="border-collapse:collapse;"><tr><td aria-hidden="true" style="${style({
    "font-family": `'Segoe UI Symbol', ${fontFamily}`,
    "font-size": size,
    "line-height": `${Math.round(size * 1.3)}px`,
    "mso-line-height-rule": "exactly",
    color: safeColor(s.color),
    "white-space": "nowrap",
  })}">${flakes}</td></tr></table>`;
}

export const decorationModule = defineModule<C, S>({
  type: "decoration",
  name: "Holiday decoration",
  description: "A seasonal decoration made without pictures: a Christmas tree, a snowman with a present, a candy cane stripe or a row of snowflakes.",
  brands: "all",
  contentSchema: Content,
  settingsSchema: Settings,
  defaults: (brand) => ({
    content: {},
    settings: {
      design: "tree",
      size: 2,
      align: "center",
      backgroundColor: brand.colors.contentBackground,
      color: "#1f7a3d",
      accentColor: "#f2b705",
      padding: { top: 20, right: 40, bottom: 20, left: 40 },
    },
  }),
  contentFields: [],
  settingFields: [
    {
      key: "design",
      label: "Design",
      kind: "select",
      options: [
        { value: "tree", label: "Christmas tree" },
        { value: "snowman", label: "Snowman with a present" },
        { value: "candy", label: "Candy cane stripe" },
        { value: "snow", label: "Snowflakes" },
      ],
    },
    {
      key: "size",
      label: "Size",
      kind: "select",
      options: [
        { value: 1, label: "Small" },
        { value: 2, label: "Medium" },
        { value: 3, label: "Large" },
      ],
    },
    { key: "align", label: "Alignment", kind: "align" },
    { key: "backgroundColor", label: "Background", kind: "color" },
    { key: "color", label: "Main colour", kind: "color" },
    { key: "accentColor", label: "Second colour", kind: "color" },
    { key: "padding", label: "Padding", kind: "padding" },
  ],
  aiGuidance:
    'For seasonal and holiday emails only; never add one to an ordinary email. design "tree" is a green tree (color) with a star and ornaments (accentColor). design "snowman" is a snowman beside a present: the scarf and the box take color, the ribbon accentColor (red #c8102e with gold #f2b705 look right). design "candy" is a full-width stripe alternating color and accentColor (red #c8102e and white #ffffff look right). design "snow" is a row of snowflakes in color; give it a backgroundColor they stand out against.',
  render: (ctx) => {
    const s = ctx.settings;
    const available = Math.max(60, ctx.contentWidth - s.padding.left - s.padding.right);
    const inner = s.design === "tree" ? tree(s) : s.design === "snowman" ? snowman(s) : s.design === "candy" ? candy(s, available) : snow(s, available, ctx.brand.fontFamily);
    return moduleRow({ rowAttrs: ctx.rowAttrs, background: s.backgroundColor, padding: s.padding, align: s.align, inner: alignedBlock(s.align, inner) });
  },
});
