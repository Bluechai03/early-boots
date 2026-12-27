import type { Choice, Item } from "@/lib/strapi";

type Name = Choice["picture"] | Item["picture"];

const COLOURS: Record<string, string> = {
  k: "#22093a",
  w: "#ffffff",
  b: "#2f9fd0",
  c: "#58c7e8",
  g: "#2e8b57",
  l: "#7fd6a3",
  o: "#ff7452",
  r: "#c0412a",
  s: "#e8c46a",
  n: "#7a4a2a",
  y: "#ffdc2e",
  a: "#8f9a98",
};

/** Twelve rows of twelve squares. Each letter is a colour, and a dot is empty. */
const PICTURES: Record<Name, string> = {
  Mountain: `
    ............
    .....o......
    ....ooo.....
    ....orr...o.
    ...oorr..ooo
    ..ooorrroorr
    ..ooorrooorr
    .oooorroorrr
    .ooorrrrorrr
    ooorroorrrrr
    oorrooorrrrr
    ssssssssssss`,
  Dam: `
    ............
    ............
    cccccccccccc
    bbbbbbbbbbbb
    aaaaaaaaaaaa
    awawawawawaw
    aaaaaaaaaaaa
    .aaaaaaaaaa.
    .aaaccccaaa.
    ..aaccccaa..
    ..aaccccaa..
    ggggccccgggg`,
  Palms: `
    ...gg..gg...
    ..gllggllg..
    .gl.glllg.g.
    gl.glnlg.lg.
    g.gl.nn.g.lg
    ..g..nn..g.g
    .....nn.....
    ....nn......
    ....nn......
    ....nn......
    ...nnn......
    ssssssssssss`,
  Boots: `
    ............
    ............
    nnnn...nnnn.
    noon...noon.
    noon...noon.
    noonn..noonn
    nooooo.nooo.
    nooooonnoooo
    nnnnnnnnnnnn
    kkkkkkkkkkkk
    k.k.k.k.k.k.
    ............`,
  Lake: `
    ............
    ....r...rr..
    ..rrrr.rrrr.
    .rrorrrrorrr
    rroorrroorrr
    gggggggggggg
    cccccccccccc
    cwwccccbbbcc
    ccccbbbccccc
    cbbccccwwwcc
    cccccccccccc
    bbbbbbbbbbbb`,
  Water: `
    ....kkk.....
    ....kbk.....
    ...kkkkk....
    ..kcccwck...
    ..kccccwk...
    ..kccccck...
    ..kbbbbbk...
    ..kbbbbbk...
    ..kbbbbbk...
    ..kbbbbbk...
    ..kbbbbbk...
    ...kkkkk....`,
  Hat: `
    ............
    ............
    ...kkkkkk...
    ..kyyyyyyk..
    ..kywyyyyk..
    ..kyyyyyyk..
    ..kooooook..
    kkkyyyyyykkk
    kyyyyyyyyyyk
    .kkkkkkkkkk.
    ............
    ............`,
  Shoes: `
    ............
    ............
    ..kkkkk.....
    ..kooook....
    ..kwwwok....
    ..kooookk...
    ..kwwwoookk.
    ..kooooooook
    ..knnnnnnnnk
    ..kkkkkkkkkk
    ..k.k.kk.k.k
    ............`,
  Snacks: `
    ............
    ..kk........
    .krrkk......
    .krrrrkk....
    .kssrrrrkk..
    .knsssrrrrk.
    .knynsssrrk.
    ..kknynssnk.
    ....kknynnk.
    ......kkkk..
    ............
    ............`,
};

/** The squares of one colour as a single path, so a picture is only a few elements. */
function pathsOf(name: Name) {
  const paths: Record<string, string> = {};
  PICTURES[name].trim().split(/\s+/).forEach((row, y) => {
    for (const { 0: run, index } of row.matchAll(/(\w)\1*/g)) {
      paths[run[0]] = `${paths[run[0]] ?? ""}M${index} ${y}h${run.length}v1h-${run.length}z`;
    }
  });
  return Object.entries(paths);
}

/** A small picture made of squares, like the maps. */
export function PixelPicture({ name }: { name: Name }) {
  return (
    <svg viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
      {pathsOf(name).map(([colour, path]) => (
        <path key={colour} d={path} fill={COLOURS[colour]} />
      ))}
    </svg>
  );
}
