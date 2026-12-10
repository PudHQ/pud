import { dmg, paintTestboyBalloon, paintTestboyGuide, paintTestboyHud, testboyRoomHeight, testboyScreen } from "./dmg-display";
import { atBar, atStool, bar, type Game, gameScene, nearestStool, readout } from "./game";
import { testOrderCount } from "./orders";

export const screen = { width: 192, height: 125 };
export const ignition = 650;

type Pixel = CanvasRenderingContext2D;
type SpriteInk = Readonly<Record<string, string>>;

const olive = {
  dark: dmg.ink, shade: dmg.depth, wall: dmg.middle, wood: dmg.depth,
  floor: dmg.paper, plank: dmg.middle, light: dmg.paper, shine: dmg.paper,
  cloth: dmg.middle, seam: dmg.depth, face: dmg.paper, brass: dmg.paper,
};
const colorInk = {
  dark: "#19112a", shade: "#322456", wall: "#51407e", wood: "#884b50",
  floor: "#b56643", plank: "#d18045", light: "#ffb85e", shine: "#fff0b4",
  cloth: "#60ddc0", seam: "#237c76", face: "#ffc07e", brass: "#ffd266",
};
type Palette = typeof olive;

function rect(ctx: Pixel, color: string, x: number, y: number, width = 1, height = 1) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, width, height);
}

function sprite(ctx: Pixel, ink: SpriteInk, art: readonly string[], x: number, y: number, scale = 1) {
  for (const [j, row] of art.entries()) {
    for (let i = 0; i < row.length; i++) {
      const color = ink[row[i]];
      if (color) rect(ctx, color, x + i * scale, y + j * scale, scale, scale);
    }
  }
}

const tester = [
  "     #######    ",
  "    ##hhhh###   ",
  "   ##hhhhhh###  ",
  "   #hhhhhhhhh#  ",
  "  ##hhhh#####   ",
  "  #hhh##fff#    ",
  "  #hhh#f####    ",
  "  #hh##f#f#f#   ",
  "   #h#ff###f#   ",
  "   #h#ffffff##  ",
  "    ##fffff#    ",
  "     ##fff##    ",
  "    #c#####     ",
  "   #ccccccc#    ",
  "  #cccccccsc#   ",
  "  #c#ccccscc#   ",
  "  #c#cccccc#    ",
  "  #s#cccccc#    ",
  "  #f#ssssss#    ",
  "   ########     ",
  "    #h##h#      ",
  "    #h##h#      ",
  "    ### ##      ",
];

const testerWalk = [
  [...tester.slice(0, -3), "   ##h##h#     ", "  ##h# ##h#    ", "  ###   ###    "],
  [...tester.slice(0, -3), "    #h#h##     ", "    #h#hh##    ", "    ## ####    "],
];

const guest = [
  "   ######   ",
  "  #llllll#  ",
  "  #lllllll# ",
  " ########## ",
  "   #fff#f#  ",
  "   #ffffff# ",
  "   #fffff#  ",
  "    #####   ",
  "   #hhlll#  ",
  "  #hhhhllh# ",
  "  #hhhhhh#  ",
  "  #hhhhhh#  ",
  "  #hhhhhh#  ",
  "   ######   ",
  "   ##  ##   ",
];

const bartender = [
  "     ##########     ",
  "    #ssssssssss#    ",
  "   #sssssssssssl#   ",
  "   #llllllllllll#   ",
  "  #llll#####lllll#  ",
  "  #ll##f#l#f##lll#  ",
  " #lll#f##l#f##llll# ",
  " #lll####l####llll# ",
  " #llllllllllllllll# ",
  " #llllll###lllllll# ",
  " ################## ",
  "   #sslllslllss#    ",
];

const lizard = [
  "           l#l  ",
  "   ###    ##cl# ",
  "  #   #  #ccccc#",
  "       ##ccc####",
  "         # ##   ",
];

const flame = [
  "         r        ",
  "         or       ",
  "          o       ",
  "         oor      ",
  "        ooor      ",
  "   r    ooor  r   ",
  "   ro  ooaor rr   ",
  "    or ooaaoror   ",
  "    oorooaaaoo    ",
  "    oooaaaaaoor   ",
  "   rooaaaaaaaoor  ",
  "   ooaaayaaaooor  ",
  " rrooaaayyaaaaoor ",
  " roooaayyyaaaaoor ",
  " rooaayyyyyaaaoor ",
  "rooaaayyyyyyaaaoro",
  "rooooayyyyyyaoroor",
  "rrooooaaaaaooorrro",
  "rrroooooooooorrrr",
];

const kindling = [
  { x: 13, floor: 59, scale: 1, delay: 105 },
  { x: 65, floor: 67, scale: 2, delay: 0 },
  { x: 124, floor: 67, scale: 2, delay: 135 },
  { x: 162, floor: 61, scale: 1, delay: 300 },
  { x: 47, floor: 91, scale: 1, delay: 425 },
  { x: 103, floor: 104, scale: 2, delay: 330 },
  { x: 159, floor: 98, scale: 1, delay: 510 },
] as const;

function paintWindow(ctx: Pixel, p: Palette, x: number, y: number, width: number, height: number) {
  rect(ctx, p.dark, x, y, width, height);
  rect(ctx, p.shade, x + 2, y + 2, width - 4, height - 5);
  rect(ctx, p.wall, x + 2, y + height - 12, width - 4, 7);
  rect(ctx, p.wood, x + 4, y + height - 17, 8, 12);
  rect(ctx, p.wood, x + width - 11, y + height - 15, 7, 10);
  rect(ctx, p.light, x + width - 9, y + 4, 3, 4);
  rect(ctx, p.light, x + 6, y + 7, 1, 1);
  rect(ctx, p.dark, x + Math.floor(width / 2), y + 2, 1, height - 4);
  rect(ctx, p.dark, x + 2, y + Math.floor(height / 2), width - 4);
  rect(ctx, p.plank, x - 1, y + height, width + 2);
  rect(ctx, p.dark, x - 1, y + height + 1, width + 2, 2);
}

function paintBottle(ctx: Pixel, p: Palette, x: number, bottom: number, height: number, color: string) {
  const y = bottom - height;
  rect(ctx, p.dark, x + 1, y, 3, height);
  rect(ctx, p.dark, x, y + 4, 5, height - 4);
  rect(ctx, color, x + 1, y + 5, 3, height - 6);
  rect(ctx, p.light, x + 2, y + 1);
  rect(ctx, p.shine, x + 1, bottom - 4, 2);
}

function paintMug(ctx: Pixel, p: Palette, x: number, y: number, scale = 1, hibiscus = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  rect(ctx, p.dark, 0, 1, 9, 10);
  rect(ctx, p.dark, 9, 2, 4, 6);
  rect(ctx, p.light, 9, 3, 3, 4);
  rect(ctx, p.dark, 9, 4, 2, 2);
  rect(ctx, p.light, 1, 1, 7, 9);
  rect(ctx, hibiscus ? "#d45570" : p.brass, 2, 3, 6, 7);
  rect(ctx, p.floor, 6, 4, 2, 6);
  rect(ctx, p.shine, 2, 3, 1, 5);
  rect(ctx, p.shine, 1, 1, 7);
  rect(ctx, p.shine, 5, 7);
  ctx.restore();
}

function paintRoom(ctx: Pixel, p: Palette, entering: boolean) {
  rect(ctx, p.wall, 0, 0, screen.width, 52);
  rect(ctx, p.dark, 0, 0, screen.width, 6);
  rect(ctx, p.wood, 0, 6, screen.width, 2);
  rect(ctx, p.shade, 0, 41, screen.width, 10);
  rect(ctx, p.dark, 0, 43, screen.width, 1);
  rect(ctx, p.floor, 0, 51, screen.width, screen.height - 51);
  for (let y = 54, row = 0; y < screen.height; y += 9, row++) {
    rect(ctx, p.wood, 0, y, screen.width);
    for (let x = 8 - (row % 2) * 13; x < screen.width; x += 41) {
      rect(ctx, p.wood, x, y, 1, 9);
      rect(ctx, p.plank, x + 3, y + 4, 12, 1);
      rect(ctx, p.plank, x + 21, y + 7, 8, 1);
    }
  }

  // A recessed entrance and a strip of light across the threshold.
  rect(ctx, p.dark, 8, 12, 26, 46);
  rect(ctx, p.wood, 9, 13, 24, 2);
  rect(ctx, p.wood, 9, 15, 2, 42);
  rect(ctx, p.shade, 12, 15, 19, 42);
  rect(ctx, p.wall, 13, 16, 16, 38);
  rect(ctx, p.shade, 14, 17, 14, 18);
  rect(ctx, p.dark, 15, 18, 12, 16);
  if (entering) {
    rect(ctx, p.dark, 13, 16, 17, 41);
    rect(ctx, p.light, 13, 19, 2, 36);
    rect(ctx, p.wood, 15, 21, 3, 36);
  } else {
    rect(ctx, p.light, 24, 40, 2, 3);
  }
  rect(ctx, p.wood, 8, 58, 26, 2);
  rect(ctx, p.light, 11, 58, 20);

  paintWindow(ctx, p, 44, 16, 29, 24);
  paintWindow(ctx, p, 147, 16, 35, 24);
  rect(ctx, p.dark, 81, 13, 57, 30);
  rect(ctx, p.shade, 83, 15, 53, 25);
  for (const [index, height] of [10, 9, 15, 11, 12, 8].entries()) {
    paintBottle(ctx, p, 87 + index * 8, 32, height, index % 2 ? p.wood : p.plank);
  }
  rect(ctx, p.plank, 80, 32, 59, 2);
  rect(ctx, p.dark, 80, 34, 59, 3);
  rect(ctx, p.wood, 85, 38, 50, 2);

  rect(ctx, p.dark, 65, 6, 1, 4);
  rect(ctx, p.dark, 64, 10, 3, 2);
  rect(ctx, p.dark, 61, 12, 9, 3);
  rect(ctx, p.shine, 62, 15, 7);
  rect(ctx, p.dark, 166, 6, 1, 4);
  rect(ctx, p.dark, 165, 10, 3, 2);
  rect(ctx, p.dark, 162, 12, 9, 3);
  rect(ctx, p.shine, 163, 15, 7);
}

function paintBar(ctx: Pixel, p: Palette) {
  rect(ctx, p.wood, 62, 73, 116, 8);
  rect(ctx, p.shade, 64, 74, 113, 5);
  rect(ctx, p.dark, 64, 69, 114, 7);
  rect(ctx, p.wall, 63, 65, 116, 5);
  rect(ctx, p.dark, 61, 64, 120, 4);
  rect(ctx, p.dark, 63, 58, 116, 7);
  rect(ctx, p.dark, 65, 53, 112, 7);
  rect(ctx, p.plank, 66, 54, 110, 6);
  rect(ctx, p.plank, 64, 59, 114, 5);
  rect(ctx, p.light, 66, 55, 110);
  rect(ctx, p.wood, 68, 60, 30);
  rect(ctx, p.wood, 135, 60, 36);
  rect(ctx, p.light, 62, 64, 118);
  rect(ctx, p.plank, 62, 65, 118);
  for (const x of [69, 97, 125, 153]) {
    rect(ctx, p.wood, x, 70, 19, 4);
    rect(ctx, p.wall, x, 72, 19);
  }
}

function paintSeat(ctx: Pixel, p: Palette, x: number, y: number) {
  rect(ctx, p.wood, x - 1, y + 9, 15, 2);
  rect(ctx, p.dark, x + 2, y + 4, 2, 6);
  rect(ctx, p.dark, x + 9, y + 4, 2, 6);
  rect(ctx, p.dark, x, y + 1, 13, 5);
  rect(ctx, p.shade, x + 1, y + 1, 11, 3);
  rect(ctx, p.plank, x + 2, y, 9);
}

function testerInk(p: Palette): SpriteInk {
  return { "#": p.dark, h: p.shade, f: p.face, c: p.cloth, s: p.seam };
}

function paintFire(ctx: Pixel, elapsed: number, reduced: boolean) {
  const time = reduced ? 650 : elapsed;
  const frame = Math.floor(time / 115);
  const ink = { r: dmg.ink, o: dmg.depth, a: dmg.middle, y: dmg.paper };
  for (const [index, { x, floor, scale, delay }] of kindling.entries()) {
    if (time < delay) continue;
    const shown = Math.min(flame.length, 6 + Math.floor((time - delay) / 16));
    const flicker = (frame + index) % 3;
    const y = floor - shown * scale;
    rect(ctx, dmg.middle, x - 3, floor - 3, 18 * scale + 8, 5);
    if (shown >= 16) {
      rect(ctx, dmg.depth, x + 5 + flicker, y - 8, 11 * scale, 5);
      rect(ctx, dmg.middle, x + 10 + flicker, y - 13, 12 * scale, 5);
      rect(ctx, ink.a, x + 6 + flicker * 3, y - 3 - flicker, scale, scale);
    }
    const visibleFlame = flame.slice(-shown);
    if (index % 2) {
      ctx.save();
      ctx.translate(x + 18 * scale, 0);
      ctx.scale(-1, 1);
      sprite(ctx, ink, visibleFlame, 0, y + flicker, scale);
      ctx.restore();
    } else {
      sprite(ctx, ink, visibleFlame, x, y + flicker, scale);
    }
  }
}

function paintWorld(ctx: Pixel, game: Game, p: Palette, elapsed: number, reduced: boolean) {
  const scene = gameScene(game);
  const guestEntering = game.mode === "fire" && elapsed < ignition && !reduced;
  paintRoom(ctx, p, guestEntering && elapsed < 240);
  sprite(ctx, { "#": p.dark, f: p.shine, l: p.light, s: p.wood }, bartender, 111, 45);
  paintBar(ctx, p);
  paintSeat(ctx, p, 122, 81);
  paintSeat(ctx, p, 155, 81);
  if (game.mode === "room" && game.dialogue === null && game.choice === null) {
    const wantsSeat = game.model === "pudboy-color" && game.progress > 0;
    const target = wantsSeat ? nearestStool(game) : bar;
    const x = target.x;
    const y = wantsSeat ? 72 : 47;
    const reachable = wantsSeat ? atStool(game) : atBar(game);
    const color = reachable ? p.shine : (game.model === "testboy" ? dmg.middle : p.light);
    rect(ctx, p.dark, x - 4, y - 1, 9, 4);
    rect(ctx, p.dark, x - 2, y + 3, 5, 3);
    rect(ctx, color, x - 3, y, 7, 2);
    rect(ctx, color, x - 1, y + 2, 3, 2);
  }
  const x = game.x - 8;
  rect(ctx, p.wood, x + 1, game.y, 15, 3);
  ctx.save();
  ctx.translate(game.facing === "left" ? x + 16 : x, game.y - 22);
  ctx.scale(game.facing === "left" ? -1 : 1, 1);
  const walking = game.stride > 0 && game.dialogue === null && !reduced;
  sprite(ctx, testerInk(p), walking ? testerWalk[game.stride % 2] : tester, 0, 0);
  ctx.restore();

  if (game.mode === "fire") {
    const approach = reduced ? 1 : Math.min(1, elapsed / ignition);
    const guestX = Math.round(12 + 37 * approach);
    rect(ctx, p.wood, guestX, 91, 14, 2);
    sprite(ctx, { "#": p.dark, l: p.light, h: p.shade, f: p.face }, guest, guestX, 76);
    if (reduced || elapsed >= ignition) paintFire(ctx, elapsed - ignition, reduced);
  } else if (scene?.kind === "order" && scene.lizard) {
    sprite(ctx, { "#": p.dark, l: p.shine, c: p.cloth }, lizard, 94, 54);
  } else if (game.model === "pudboy-color" && game.progress > 0) {
    paintMug(ctx, p, game.x + (game.facing === "right" ? 6 : -18), game.y - 15, 1, game.drink === 1);
  } else if (game.dialogue === 0) {
    paintMug(ctx, p, 103, 52);
  }
}

export function displayReadout(game: Game, fireRevealed: boolean) {
  return game.panel === "play" && game.mode === "fire" && !fireRevealed ? { title: "A customer walks in.", action: "" } : readout(game);
}

export function paintGame(ctx: Pixel, game: Game, elapsed: number, reduced: boolean) {
  if (game.model === "pudboy-color") {
    if (game.mode === "cheers") paintCheers(ctx, elapsed, reduced || elapsed > 2200, game.drink === 1);
    else paintWorld(ctx, game, colorInk, elapsed, reduced);
    return;
  }
  if (game.panel === "guide") {
    paintTestboyGuide(ctx, Math.min(game.progress, testOrderCount), testOrderCount, game.mode === "fire");
    return;
  }

  const width = testboyScreen.width;
  const left = Math.min(screen.width - width, Math.max(0, game.x - width / 2));
  const cameraX = game.mode === "fire" ? Math.min(left, 8) : left;
  const cameraY = Math.min(screen.height - testboyRoomHeight, Math.max(0, game.y - 102));
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, width, testboyRoomHeight);
  ctx.clip();
  ctx.translate(-cameraX, -cameraY);
  paintWorld(ctx, game, olive, elapsed, reduced);
  ctx.restore();

  const scene = gameScene(game);
  const fireRevealed = reduced || elapsed >= ignition;
  if (scene?.kind === "order") paintTestboyBalloon(ctx, scene.lines, game.x + 3 - cameraX, game.y - 18 - cameraY);
  if (scene?.kind === "bathroom" && fireRevealed) paintTestboyBalloon(ctx, scene.lines, 58 - cameraX, 80 - cameraY);
  paintTestboyHud(ctx, displayReadout(game, fireRevealed));
}

function paintCheers(ctx: Pixel, elapsed: number, still: boolean, hibiscus: boolean) {
  const p = colorInk;
  rect(ctx, p.wall, 0, 0, screen.width, screen.height);
  rect(ctx, p.shade, 0, 0, screen.width, 11);
  rect(ctx, p.dark, 0, 8, screen.width, 2);
  rect(ctx, p.wood, 0, 10, screen.width, 1);
  rect(ctx, p.shade, 0, 70, screen.width, 38);
  rect(ctx, p.dark, 0, 71, screen.width);
  for (const x of [0, 31, 58, 88, 122, 152, 182]) {
    rect(ctx, p.dark, x, 73, 1, 34);
    rect(ctx, p.wall, x + 1, 73, 1, 34);
  }
  paintWindow(ctx, p, 14, 19, 44, 39);
  rect(ctx, p.dark, 136, 22, 42, 30);
  rect(ctx, p.wood, 137, 23, 40, 27);
  rect(ctx, p.shade, 139, 25, 36, 23);
  paintMug(ctx, p, 151, 32);
  rect(ctx, p.dark, 100, 1, 1, 12);
  rect(ctx, p.dark, 98, 13, 5, 3);
  rect(ctx, p.dark, 94, 16, 13, 3);
  rect(ctx, p.dark, 91, 19, 19, 4);
  rect(ctx, p.shine, 92, 23, 17);
  rect(ctx, "#a2664533", 87, 24, 27, 17);
  rect(ctx, "#a2664526", 82, 41, 37, 15);
  rect(ctx, "#a266451a", 77, 56, 47, 15);

  // The same silhouette and glasses, seen from the bar rail.
  sprite(ctx, testerInk(p), tester, 62, 33, 3);
  const sipPhase = (elapsed + 1600) % 2800;
  const sipping = still || (sipPhase >= 1400 && sipPhase < 2150);
  if (sipping) {
    rect(ctx, p.dark, 90, 66, 12, 8);
    rect(ctx, p.cloth, 91, 67, 9, 5);
    rect(ctx, p.face, 98, 65, 6, 6);
    paintMug(ctx, p, 100, 55, 2, hibiscus);
    rect(ctx, p.shine, 116, 50, 2, 4);
    rect(ctx, p.shine, 119, 53, 4, 2);
  } else {
    rect(ctx, p.dark, 88, 77, 10, 15);
    rect(ctx, p.dark, 94, 86, 19, 6);
    rect(ctx, p.cloth, 89, 78, 7, 11);
    rect(ctx, p.cloth, 95, 87, 12, 4);
    rect(ctx, p.face, 107, 85, 6, 6);
    paintMug(ctx, p, 110, 71, 2, hibiscus);
  }

  rect(ctx, p.dark, 0, 92, screen.width, screen.height - 92);
  rect(ctx, p.plank, 0, 93, screen.width, 9);
  rect(ctx, p.light, 0, 93, screen.width);
  rect(ctx, p.wood, 0, 98, screen.width);
  rect(ctx, p.wood, 0, 103, screen.width, screen.height - 103);
  rect(ctx, p.light, 18, 95, 27);
  rect(ctx, p.wood, 143, 96, 30);
}
