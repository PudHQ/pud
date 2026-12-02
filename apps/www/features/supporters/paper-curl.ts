const vertexSource = `
  attribute vec2 vertex;

  void main() {
    gl_Position = vec4(vertex, 0.0, 1.0);
  }
`;

const fragmentSource = `
  precision mediump float;
  uniform vec2 size;
  uniform float pixelRatio;
  uniform float bend;

  float paperDistance(vec2 point, float lift) {
    float sideDistance = max(8.0 - point.x, point.x - (size.x - 8.0));
    float bottomDistance = point.y - 10.0 + lift;
    vec2 corner = vec2(sideDistance, bottomDistance) + 1.8;
    return length(max(corner, 0.0)) + min(max(corner.x, corner.y), 0.0) - 1.8;
  }

  void main() {
    vec2 point = vec2(gl_FragCoord.x / pixelRatio, size.y - gl_FragCoord.y / pixelRatio);
    float across = clamp((point.x - 8.0) / (size.x - 16.0), 0.0, 1.0);
    float side = mix(1.0 - across, across, step(0.0, bend));
    float lift = abs(bend) * 4.6 * pow(side, 2.4);
    float distance = paperDistance(point, lift);
    float edge = 1.0 - smoothstep(-0.48, 0.52, max(distance, 3.4 - point.y));

    // The free edge lifts farthest near the moving corner. The normal and
    // penumbra are derived from that same lift.
    vec3 normal = normalize(vec3(-bend * pow(side, 1.4) * 0.11, -lift * 0.23, 1.0));
    vec3 light = normalize(vec3(-0.5, -0.56, 1.0));
    float footprint = paperDistance(point - vec2(0.8 + lift * 0.45, 2.1 + lift * 0.62), lift * 0.42);
    float shade = (1.0 - smoothstep(-0.6, 3.0 + lift * 0.55, footprint)) * (0.28 - lift * 0.024);
    shade *= smoothstep(3.1, 5.8, point.y);
    float baseLight = dot(vec3(0.0, 0.0, 1.0), light);
    float foil = clamp((dot(normal, light) - baseLight) * 0.09, -0.025, 0.027);
    float cut = smoothstep(-1.1, -0.05, distance) * 0.10 * smoothstep(4.2, 7.0, point.y);
    float fold = lift * smoothstep(4.0, 10.5 - lift, point.y) * 0.012;
    vec3 stock = vec3(0.980, 0.980, 0.975) + foil - cut - fold;

    float alpha = edge + shade * (1.0 - edge);
    vec3 color = (stock * edge + vec3(0.18, 0.11, 0.08) * shade * (1.0 - edge)) / max(alpha, 0.001);
    gl_FragColor = vec4(color, alpha);
  }
`;

function createRenderer(onContextLost: () => void) {
  const canvas = document.createElement("canvas");
  canvas.className = "block size-full";
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: false, depth: false });
  if (!gl) return null;

  const vertex = gl.createShader(gl.VERTEX_SHADER);
  const fragment = gl.createShader(gl.FRAGMENT_SHADER);
  const program = gl.createProgram();
  const vertices = gl.createBuffer();
  if (!vertex || !fragment || !program || !vertices) return null;
  for (const [shader, source] of [[vertex, vertexSource], [fragment, fragmentSource]] as const) {
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    gl.deleteBuffer(vertices);
    return null;
  }

  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "vertex");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const sizeUniform = gl.getUniformLocation(program, "size");
  const pixelUniform = gl.getUniformLocation(program, "pixelRatio");
  const bendUniform = gl.getUniformLocation(program, "bend");
  canvas.addEventListener("webglcontextlost", onContextLost, { once: true });

  return {
    canvas,
    resize(width: number, height: number) {
      const ratio = Math.min(2, window.devicePixelRatio);
      const w = Math.round(width * ratio);
      const h = Math.round(height * ratio);
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
      gl.viewport(0, 0, w, h);
      gl.uniform2f(sizeUniform, w / ratio, h / ratio);
      gl.uniform1f(pixelUniform, ratio);
    },
    draw(amount: number) {
      if (gl.isContextLost()) return false;
      gl.uniform1f(bendUniform, amount);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      return true;
    },
    dispose() {
      canvas.removeEventListener("webglcontextlost", onContextLost);
      gl.deleteBuffer(vertices);
      gl.deleteProgram(program);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}

export type PaperCurl = ReturnType<typeof createPaperCurl>;

export function createPaperCurl() {
  let renderer: ReturnType<typeof createRenderer> | undefined;
  let motion: MediaQueryList | undefined;
  let active: HTMLElement | null = null;
  let target = 0;
  let amount = 0;
  let frame = 0;
  let timestamp = 0;
  let releasing = false;

  function detach() {
    if (frame) cancelAnimationFrame(frame);
    active?.querySelector(".supporter-print")?.removeAttribute("data-curled");
    renderer?.canvas.remove();
    active = null;
    target = 0;
    amount = 0;
    frame = 0;
    timestamp = 0;
  }

  function paint(now: number) {
    frame = 0;
    if (!active || !renderer || motion?.matches) {
      detach();
      return;
    }
    const elapsed = timestamp ? Math.min(now - timestamp, 48) : 16;
    timestamp = now;
    amount += (target - amount) * (1 - Math.exp(-elapsed / 52));
    if (Math.abs(target - amount) < 0.007) amount = target;
    if (!renderer.draw(amount) || (releasing && amount === 0)) {
      detach();
      return;
    }
    if (amount !== target) {
      frame = requestAnimationFrame(paint);
    } else {
      timestamp = 0;
    }
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(paint);
  }

  function onContextLost() {
    detach();
    renderer = null;
  }

  return {
    pose(card: HTMLElement, bend: number) {
      motion ??= window.matchMedia("(prefers-reduced-motion: reduce)");
      if (motion.matches) {
        detach();
        return;
      }
      if (active !== card) {
        detach();
        if (renderer === undefined) renderer = createRenderer(onContextLost);
        const slot = card.querySelector<HTMLElement>(".supporter-curl-slot");
        if (!renderer || !slot?.parentElement) return;
        active = card;
        renderer.resize(slot.clientWidth, slot.clientHeight);
        slot.appendChild(renderer.canvas);
        if (!renderer.draw(0)) {
          detach();
          return;
        }
        slot.parentElement.setAttribute("data-curled", "");
      }
      releasing = false;
      target = bend;
      schedule();
    },
    release(card: HTMLElement) {
      if (active !== card) return;
      target = 0;
      releasing = true;
      schedule();
    },
    dispose() {
      detach();
      renderer?.dispose();
      renderer = undefined;
    },
  };
}
