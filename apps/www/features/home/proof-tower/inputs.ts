import { testSignatures, type Parameter } from "./bank";
import { sampleCount } from "./register";

// Compact instrument notation. Container types show contents, opaque values
// show a particular fixture handle. The fixed strip on the flank carries the
// full TypeScript declaration. These are illustrative inputs, never executed.
function value(type: Parameter, v: number) {
  const a=v%10, b=(v>>>6)%10, c=(v>>>12)%10, d=(v>>>18)%10;
  const hex=(v&255).toString(16).toUpperCase().padStart(2,"0");
  const letter=String.fromCharCode(65+(v>>>9)%26);
  const str=['"A"','""','"7"','"XY"','"PUD"','"/"','"X Y"','"0"'][v&7];
  switch(type){
    case "number": return [String((v%197)-98),String(a),String((v%15)/8),String(v%256)][(v>>>8)&3];
    case "bigint": return ((v%33)-16)+"n";
    case "string": return str;
    case "K": case "PropertyKey": return '"'+letter+'"';
    case "T": case "V": return String(a);
    case "object": case "State": case "Snapshot": case "Patch": return '{'+letter+':'+a+'}';
    case "(keyof T)[]": case "string[]": return '["'+letter+'"]';
    case "Set<T>": return '{'+a+','+b+'}';
    case "Map<K,V>": return '{'+letter+':'+a+'}';
    case "[K,V][]": return '[['+letter+','+b+']]';
    case "T[][]": return '[['+a+'],['+b+']]';
    case "T[]": case "U[]": case "number[]": case "Float32Array": return '['+a+','+b+']';
    case "boolean[]": return [ '[T,F]', '[F,T]', '[F,F]', '[T,T]' ][v&3];
    case "Point[]": return '[<'+a+','+b+'>]';
    case "Point": case "Vec2": return '<'+a+','+b+'>';
    case "Rect": return '<'+a+','+b+','+c+','+d+'>';
    case "RGB": return '#'+hex+'2'+a+'F'+b;
    case "RGBA": return '#'+hex+'4'+a+'B'+b+'C'+c;
    case "Uint8Array": case "DataView": return '0x'+hex;
    case "Date": return String(2000+(v%30))+'-'+String(1+a).padStart(2,'0')+'-'+String(10+b);
    case "URL": return 'p.dev/'+a;
    case "Request": return 'GET /'+a;
    case "Query": return '?'+letter+'='+a;
    case "SemVer": return a+'.'+b+'.'+c;
    case "TokenKind": return ['"identifier"','"number"','"string"','"symbol"'][v&3];
    case "Token": return 'TOK@'+hex;
    case "Lexer": return 'LEX@'+hex;
    case "Tree<T>": return 'NODE@'+hex;
    case "Graph<T>": return 'G@'+hex;
    case "Visit<T>": case "KeyFn<T>": case "Remap<K,U>": case "Pred<T>": case "() => void": case "() => T": return 'fn@'+hex;
    case "Promise<T>": return 'P@'+hex;
    case "Task<T>": return 'TASK@'+hex;
    case "Queue<T>": return 'Q@'+hex;
    case "History<T>": return 'H@'+hex;
    case "Storage": return 'S@'+hex;
  }
}
function scramble(n:number){
  n=Math.imul(n^(n>>>16),0x45d9f3b);
  n=Math.imul(n^(n>>>16),0x45d9f3b);
  return (n^(n>>>16))>>>0;
}
export function inputValues(id:number, sample:number):string[]{
  const {name,parameters}=testSignatures[id];
  const seed=scramble(id*sampleCount+sample+303);
  if(name==="toCents") return [((seed%999)/1000).toFixed(3)];
  if(name==="clamp") return [String((seed%37)-17)+'n',String(-((seed>>>8)%12))+'n',String((seed>>>16)%14)+'n'];
  if(name==="parseInt"){
    const base=[2,8,10,16][sample%4];
    return ['"'+(seed%144).toString(base).toUpperCase()+'"',String(base)];
  }
  if(name==="parseIso")return ['"'+(1999+seed%32)+'-0'+(1+sample%9)+'-12"'];
  if(name==="parseHex")return ['"#'+(seed&0xffffff).toString(16).toUpperCase().padStart(6,'0')+'"'];
  if(name==="isRedirect" || name==="statusText")return [String([200,204,301,303,304,404,418,503][sample%8])];
  if(name==="readBool")return [['"true"','"false"','"0"','"1"','""'][sample%5]];
  if(name==="slugify" || name==="wordCount" || name==="trim")return [['"Hi Pud"','"foo bar"','""','"  ok"','"a-b"','"v2.1"'][sample%6]];
  if(name==="basename" || name==="dirname" || name==="extname")return [['"a.ts"','"/tmp/0"','"b.js"','".env"','"/x/y"','"/"'][sample%6]];
  if(name==="daysInMonth") return [String(1990+seed%50),String(1+((seed>>>8)%12))];
  return parameters.map((type,i)=>value(type,scramble(seed+i*193)));
}

/** Break only at an argument boundary. A signature has a fixed number of
 * physical dot rows and columns for its entire run, including the error. */
export function registerLayout(id:number){
  const runs=Array.from({length:sampleCount},(_,n)=>inputValues(id,n));
  const tuples=runs.map(args=>'('+args.join(',')+')');
  const single=tuples.every(x=>x.length<=14);
  const lines=runs.map((args,n):[string,string]=>{
    if(!args.length) return ['#'+n.toString(16).toUpperCase().padStart(2,'0')+'  ()',''];
    if(single || args.length===1) return [tuples[n],''];
    let best:[string,string]=[tuples[n],''];
    for(let i=1;i<args.length;i++){
      const pair:[string,string]=['('+args.slice(0,i).join(',')+',',args.slice(i).join(',')+')'];
      if(Math.max(pair[0].length,pair[1].length)<Math.max(best[0].length,best[1].length))best=pair;
    }
    return best;
  });
  return {lines, columns: Math.max(7,...lines.flatMap(pair=>pair.map(line=>line.length))), double:lines.some(([,second])=>Boolean(second))};
}
