import { expect, test } from "bun:test";
import { labelStock, testLabels, testSignatures } from "../features/home/proof-tower/bank";
import { legendAtlas as a, legendTexel, makeLegends, tileOrigin } from "../features/home/proof-tower/legends";

test("the 256 stock labels give each function's parameter types and preserve zero to three inputs", () => {
  const names = new Set(testSignatures.map(x => x.name));
  expect(testLabels).toHaveLength(a.columns*a.rows);
  expect(names.size).toBe(256);
  expect([...new Set(testSignatures.map(x=>x.parameters.length))].sort()).toEqual([0,1,2,3]);
  const decls = testSignatures.map(({name,parameters,stock},i)=>{
    expect(testLabels[i]).toBe(`${name}(${parameters.join(",")})`);
    expect(labelStock[i]).toBe(stock);
    expect(stock).toBeGreaterThanOrEqual(0);
    expect(stock).toBeLessThan(7);
    return `declare function ${name}<T,U,K extends PropertyKey,V>(${parameters.map((ts,j)=>`p${j}: ${ts}`).join(", ")}): void;`;
  });
  expect(()=>new Bun.Transpiler({loader:"ts"}).transformSync(decls.join("\n"))).not.toThrow();
  expect(testLabels.filter(x=>/\(\)$/.test(x)).sort()).toEqual([
    "today","nowMs","stopwatch","homeDir","workingDir","newGraph","newLexer","defer","newQueue",
    "makeLatch","newSignal","newId","uuid4","newClock","newCache","newStack","getState","newHistory",
  ].map(x=>x+"()").sort());
  for(const signature of [
    "clamp(bigint,bigint,bigint)","toCents(number)","slugify(string)","zip(T[],U[])","lookup(Map<K,V>,K)",
    "moveBy(Point,number,number)","alphaOver(RGBA,RGBA)","addDays(Date,number)","relativePath(string,string)",
    "getHeader(Request,string)","readU8(DataView,number)","reachable(Graph<T>,T,T)","expectKind(Token,TokenKind)",
    "withTimeout(Promise<T>,number)","bumpPatch(SemVer)","peak(Float32Array)","setItem(Storage,string,string)",
  ]) expect(testLabels).toContain(signature);
  expect(testLabels.every(label=>/^[\x20-\x7e]+$/.test(label))).toBe(true);
});

test("every signature fits its actual piece of paper with undistorted native glyphs", () => {
  // Include a wide fallback and tall glyphs to exercise both size limits.
  for (const [advance, ascent, descent] of [[0.6, 0.72, 0.24], [0.76, 0.70, 0.20], [0.56, 0.93, 0.31]]) {
    let draws = 0;
    const used = new Map<string,number>();
    const fontSize = () => Number(ctx.font.match(/([\d.]+)px/)?.[1]);
    const ctx = {
      font: "", fillStyle: "", textBaseline: "", fillRect() {},
      measureText(text: string) {
        const px = fontSize();
        return { width: text.length * advance * px, actualBoundingBoxAscent: ascent * px, actualBoundingBoxDescent: descent * px };
      },
      fillText(...args: [text: string, x: number, y: number, maxWidth?: number]) {
        // The fourth parameter would let canvas condense glyphs on long labels.
        expect(args).toHaveLength(3);
        const [label, x, y] = args, [left, top] = tileOrigin(draws++);
        const px = fontSize();
        used.set(label,px);
        expect(label).toBe(testLabels[draws - 1]);
        expect(x).toBe(left + a.guard);
        expect(x + label.length * advance * px).toBeLessThanOrEqual(left + a.maxStickerTexels - a.guard + 1e-6);
        expect(y - ascent * px).toBeGreaterThanOrEqual(top + a.guard - 1e-6);
        expect(y + descent * px).toBeLessThanOrEqual(top + a.tileHeight - a.guard + 1e-6);
      },
    };
    const canvas = { width: 0, height: 0, getContext: () => ctx };
    makeLegends(canvas as unknown as HTMLCanvasElement);
    expect(canvas.width).toBe(2048);
    expect(canvas.height).toBe(1024);
    expect(draws).toBe(256);
    expect(used.size).toBe(testLabels.length);
    expect(used.get("nowMs()")!).toBeGreaterThan(used.get("sliceBuf(Uint8Array,number,number)")!);
    expect(new Set(testLabels.map((_, id) => tileOrigin(id).join(","))).size).toBe(draws);
  }
});

test("print has square physical texels as normal, shortened and thin rows rotate through view", () => {
  for (const [hx, hy] of [[1.51, .235], [1.365, .18], [1.49, .023]]) {
    for (const id of [0, 7, 8, 14, 219, 255]) {
      const [left, top] = tileOrigin(id);
      const startU = -1 + a.leftInset / hx;
      const start = legendTexel(id, startU, 0, hx, hy), step = .017;
      const right = legendTexel(id, startU + step / hx, 0, hx, hy);
      const up = legendTexel(id, startU, step / hy, hx, hy);
      expect(start[0]).toBeCloseTo(left, 8);
      expect(start[1]).toBeCloseTo(top + a.tileHeight / 2, 8);
      expect(right[0] - start[0]).toBeCloseTo(a.texelsPerUnit * step, 8);
      expect(start[1] - up[1]).toBeCloseTo(right[0] - start[0], 8);
    }
  }
});
