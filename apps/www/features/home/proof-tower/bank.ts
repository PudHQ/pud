/** Parameter-type displays for illustrative unit tests. No call is executed.
 * T/U are element types, K/V are map key/value types. Each entry keeps its
 * own arity and stock. Checked project examples have separate proof engravings. */
const n = "number", s = "string", t = "T", k = "K";
const list = "T[]", nums = "number[]", bytes = "Uint8Array", data = "DataView";
const set = "Set<T>", map = "Map<K,V>", keys = "(keyof T)[]";
const point = "Point", vec = "Vec2", rect = "Rect", rgb = "RGB", rgba = "RGBA";
const date = "Date", url = "URL", request = "Request", node = "Tree<T>", graph = "Graph<T>";
const queue = "Queue<T>", state = "State", signal = "Float32Array", ver = "SemVer";

// Compact project/domain type names used on the specimens. Their shapes stay
// here with the labels so a callback, query collection, node or snapshot is
// always printed with its own type. These aliases have no runtime footprint.
type Point = { x: number; y: number };
type Tree<T> = { value: T; parent?: Tree<T>; children: Tree<T>[] };
type SemVer = { major: number; minor: number; patch: number };
type State = Record<string, unknown>;
type DisplayTypes<T, U, K extends PropertyKey, V> = {
  number: number; string: string; bigint: bigint; object: object; PropertyKey: PropertyKey;
  T: T; K: K; V: V; "T[]": T[]; "U[]": U[]; "T[][]": T[][];
  "number[]": number[]; "string[]": string[]; "boolean[]": boolean[];
  "Map<K,V>": Map<K,V>; "Set<T>": Set<T>; "[K,V][]": [K,V][]; "(keyof T)[]": (keyof T)[];
  "Pred<T>": (item: T) => boolean; "KeyFn<T>": (item: T) => PropertyKey;
  "Remap<K,U>": (key: K) => U; "() => void": () => void; "() => T": () => T;
  "Task<T>": () => Promise<T>; "Promise<T>": Promise<T>;
  Vec2: Point; Point: Point; "Point[]": Point[]; Rect: { x: number; y: number; width: number; height: number };
  RGB: [number,number,number]; RGBA: [number,number,number,number]; Date: Date;
  URL: URL; Request: Request; Query: URLSearchParams; Uint8Array: Uint8Array; DataView: DataView;
  "Tree<T>": Tree<T>; "Graph<T>": Map<T,Set<T>>; "Visit<T>": (node: Tree<T>) => void;
  TokenKind: "identifier" | "number" | "string" | "symbol";
  Token: { kind: DisplayTypes<T,U,K,V>["TokenKind"]; start: number; end: number };
  Lexer: { input: string; offset: number }; "Queue<T>": { push(item: T): void; shift(): T | undefined };
  SemVer: SemVer; Float32Array: Float32Array; Storage: Storage; State: State; Snapshot: Readonly<State>;
  Patch: Partial<State>; "History<T>": { past: T[]; present: T; future: T[] };
};
export type Parameter = keyof DisplayTypes<unknown,unknown,string,unknown>;
type Signature = readonly [name: string, ...parameters: Parameter[]];

const families = [
  [ // Numeric types on the checked clamp and toCents examples match their Lean-backed sources.
    ["clamp","bigint","bigint","bigint"], ["roundTo",n,n], ["lerp",n,n,n], ["gcd",n,n],
    ["lcm",n,n], ["sign",n], ["isPrime",n], ["wrap",n,n,n], ["factorial",n], ["toCents",n],
    ["mean",nums], ["hypot",n,n], ["toHex",n], ["inRange",n,n,n], ["nextPow2",n], ["median",nums],
  ], [
    ["slugify",s], ["trim",s], ["padLeft",s,n,s], ["foldCase",s], ["wordCount",s], ["splitAt",s,n],
    ["camelCase",s], ["escapeHtml",s], ["unquote",s], ["initials",s], ["truncate",s,n], ["stripTags",s],
    ["dedent",s], ["quote",s], ["reverseText",s], ["joinLines","string[]"],
  ], [
    ["head",list], ["tail",list], ["unique",list], ["chunk",list,n], ["zip",list,"U[]"], ["flatten","T[][]"],
    ["swap",list,n,n], ["sample",list], ["sortBy",list,"KeyFn<T>"], ["rotate",list,n], ["takeWhile",list,"Pred<T>"],
    ["drop",list,n], ["partition",list,"Pred<T>"], ["at",list,n], ["repeat",n,t], ["countBy",list,"KeyFn<T>"],
  ], [
    ["union",set,set], ["intersect",set,set], ["subtractSet",set,set], ["isSubset",set,set], ["mergeMap",map,map],
    ["lookup",map,k], ["renameKey",map,k,k], ["omit",t,keys], ["pick",t,keys], ["mapKeys",map,"Remap<K,U>"],
    ["invertMap",map], ["groupBy",list,"KeyFn<T>"], ["fromPairs","[K,V][]"], ["indexBy",list,"KeyFn<T>"],
    ["getPath","object",s], ["hasOwn","object","PropertyKey"],
  ], [
    ["length2",vec], ["dot",vec,vec], ["cross",vec,vec], ["unit",vec], ["midpoint",point,point], ["snapPoint",point,n],
    ["rotateBy",vec,n], ["scaleBy",vec,n], ["addVec",vec,vec], ["subVec",vec,vec], ["fitRect",rect,rect],
    ["inBox",point,rect], ["circleArea",n], ["perimeter",rect], ["moveBy",point,n,n], ["bounds","Point[]"],
  ], [
    ["rgb",n,n,n], ["rgbaHex",rgba], ["hsl",n,n,n], ["luma",rgb], ["contrast",rgb,rgb], ["tint",rgb,n],
    ["shade",rgb,n], ["mixRgb",rgb,rgb,n], ["rotateHue",rgb,n], ["parseHex",s], ["toHsv",rgb],
    ["grayscale",rgb], ["invertRgb",rgb], ["alphaOver",rgba,rgba], ["saturate",rgb,n], ["gammaToLin",n],
  ], [
    ["today"], ["nowMs"], ["daysInMonth",n,n], ["isLeap",n], ["yearOf",date], ["addDays",date,n],
    ["parseIso",s], ["atNoon",date], ["isWeekend",date], ["startOfDay",date], ["toUtc",date],
    ["formatTime",date], ["hoursToMs",n], ["seconds",n], ["deadline",date,n], ["stopwatch"],
  ], [
    ["basename",s], ["dirname",s], ["extname",s], ["joinPath",s,s], ["relativePath",s,s], ["isAbsolute",s],
    ["stripExt",s], ["changeExt",s,s], ["splitPath",s], ["cleanPath",s], ["homeDir"], ["workingDir"],
    ["parentPath",s], ["pathDepth",s], ["toPosix",s], ["matchGlob",s,s],
  ], [
    ["parseUrl",s], ["hostOf",url], ["portOf",url], ["withQuery",url,"Query"], ["setParam","Query",s,s],
    ["encodePart",s], ["decodePart",s], ["isHttps",url], ["parseHash",s], ["toOrigin",url], ["stripQuery",url],
    ["sameOrigin",url,url], ["accepts",request,s], ["getHeader",request,s], ["isRedirect",n], ["statusText",n],
  ], [
    ["readU8",data,n], ["readI16",data,n], ["readU32",data,n], ["writeU8",data,n,n], ["base64",bytes],
    ["unbase64",s], ["utf8",s], ["decodeUtf8",bytes], ["packBits","boolean[]"], ["unpackBits",n],
    ["xorByte",n,n], ["crc32",bytes], ["toBytes",n], ["concatBuf",bytes,bytes], ["sliceBuf",bytes,n,n], ["bitCount",n],
  ], [
    ["leaf",t], ["children",node], ["isLeaf",node], ["treeDepth",node], ["walk",node,"Visit<T>"],
    ["ancestors",node], ["siblings",node], ["graphSize",graph], ["hasEdge",graph,t,t], ["addEdge",graph,t,t],
    ["neighbors",graph,t], ["topoSort",graph], ["reachable",graph,t,t], ["rootOf",node], ["postOrder",node], ["newGraph"],
  ], [
    ["tokenize",s], ["lex",s], ["isDigit",s], ["isSpace",s], ["parseInt",s,n], ["readBool",s],
    ["readJson",s], ["parseCsv",s], ["readFloat",s], ["readToken","Lexer",n], ["lookAhead","Lexer",n],
    ["expectKind","Token","TokenKind"], ["scanWord",s,n], ["splitArgs",s], ["tokenEnd","Token"], ["newLexer"],
  ], [
    ["defer"], ["newQueue"], ["enqueue",queue,t], ["dequeue",queue], ["peekNext",queue], ["isEmpty",queue],
    ["taskCount",queue], ["delayMs",n], ["debounce","() => void",n], ["throttle","() => void",n],
    ["retry","Task<T>",n], ["once","() => T"], ["withTimeout","Promise<T>",n], ["drainQueue",queue], ["makeLatch"], ["newSignal"],
  ], [
    ["newId"], ["uuid4"], ["isUuid",s], ["parseId",s], ["hashId",s], ["shortId",s], ["compareId",s,s],
    ["encodeId",n], ["decodeId",s], ["etag",bytes], ["parseSemver",s], ["bumpPatch",ver], ["isStable",ver],
    ["nextMajor",ver], ["compareVer",ver,ver], ["tagOf",ver],
  ], [
    ["hzToMs",n], ["lowPass",n,n,n], ["mixGain",n,n,n], ["peak",signal], ["rms",signal], ["toDb",n],
    ["dbToGain",n], ["fadeIn",n,n], ["easeOut",n], ["stepAt",n,n], ["sineWave",n,n], ["phaseAt",n,n],
    ["quantize",n,n], ["normalize",signal], ["sampleAt",signal,n], ["newClock"],
  ], [
    ["getItem","Storage",s], ["setItem","Storage",s,s], ["newCache"], ["clearCache",map], ["cacheSize",map],
    ["hasItem",map,k], ["evict",map,k], ["newStack"], ["pushItem",list,t], ["popItem",list],
    ["getState"], ["snapshot",state], ["restore",state,"Snapshot"], ["patch",state,"Patch"], ["undo","History<T>"], ["newHistory"],
  ],
] as const satisfies readonly (readonly Signature[])[];

const stocks = [6,5,2,1,4,5,3,6,2,0,4,1,3,0,3,6] as const;
const calls = families.flatMap((family,i) => family.map(([name,...parameters]) => ({ name, parameters, stock: stocks[i] })));
export const testSignatures = calls.map((_,i) => calls[(i*73+9)%calls.length]);
export const testLabels = testSignatures.map(({name,parameters}) => `${name}(${parameters.join(",")})`);
export const labelStock = testSignatures.map(({stock}) => stock);
