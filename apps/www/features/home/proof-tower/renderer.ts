import { matrixAtlas } from "./display";
import { rackMistFrame } from "./air";
import { makeLegends } from "./legends";
import { makeEngravings } from "./engravings";
import { createShutter, shutterFragment } from "./shutter";
import { rayFragment, rayQuads, rayVertex } from "./rays";
import { buildRack, rackDepthFragment, rackFragment, rackRepeats, rackVertex } from "./rack";
import { writePilotLights } from "./pilots";
import { airExposure } from "./prism-light";
import { glassFront } from "./glass-stack";
import { proofFilm, testFilm } from "./composition";
import { beveledBox } from "./mesh";
import { fillInstances, instanceWidth, maxInstances, rackCourseY, rackSqueeze, type TowerFrame } from "./model";
import { depthFragment, floorFragment, floorVertex, fragment, glowFragment, glowVertex, vertex } from "./shaders";
export type { TowerFrame } from "./model";

type Triple = [number, number, number];
/** The subject's center and available size, as fractions of the full film plane. */
export interface TowerComposition { x: number; y: number; width: number; height: number }
const centered: TowerComposition = { x: .5, y: .5, width: 1, height: 1 };
const lightYaw = Math.atan2(-0.54, 0.44);
const lightPitch = Math.atan2(0.86, Math.hypot(0.54, 0.44));

/** A fixed film plane with slight perspective. Both the depth and beauty passes
 * use this projection, so the edge of a shadow stays registered during parallax. */
function cameraMatrix(
  out: Float32Array,
  yaw: number,
  pitch: number,
  halfW: number,
  halfH: number,
  center: Triple,
  perspective: number,
) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw),
    e = Math.sin(pitch),
    f = Math.cos(pitch);
  const right: Triple = [c, 0, -s],
    up: Triple = [-s * e, f, -c * e],
    eye: Triple = [s * f, e, c * f];
  for (let k = 0; k < 3; k++) {
    out[k * 4] = right[k] / halfW;
    out[k * 4 + 1] = up[k] / halfH;
    out[k * 4 + 2] = -eye[k] / 16;
    out[k * 4 + 3] = -eye[k] * perspective;
  }
  for (let k = 0; k < 4; k++)
    out[12 + k] = (k === 3 ? 1 : 0) - center[0] * out[k] - center[1] * out[4 + k] - center[2] * out[8 + k];
  return { right, up, eye };
}

export function createTowerRenderer(canvas: HTMLCanvasElement, seed: number, populate = fillInstances) {
  const g = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    depth: true,
    stencil: false,
    premultipliedAlpha: true,
    powerPreference: "low-power",
  });
  if (!g) throw Error("WebGL 2 unavailable");
  const gl = g;
  const clean: (() => void)[] = [];
  const dispose = () => {
    for (const release of clean.splice(0).reverse()) release();
  };
  function program(vs: string, fs: string) {
    const p = gl.createProgram();
    if (!p) throw Error("Could not allocate the tower program");
    clean.push(() => gl.deleteProgram(p));
    const shaders = [vs, fs].map((text, i) => {
      const shader = gl.createShader(i === 0 ? gl.VERTEX_SHADER : gl.FRAGMENT_SHADER);
      if (!shader) throw Error("Could not allocate a tower shader");
      gl.shaderSource(shader, text);
      gl.compileShader(shader);
      gl.attachShader(p, shader);
      return shader;
    });
    gl.linkProgram(p);
    const linked = gl.getProgramParameter(p, gl.LINK_STATUS);
    const log = linked
      ? ""
      : shaders
          .map((s) => gl.getShaderInfoLog(s))
          .concat(gl.getProgramInfoLog(p))
          .filter(Boolean)
          .join("\n");
    for (const s of shaders) gl.deleteShader(s);
    if (!linked) throw Error(`Tower shader failed to link: ${log}`);
    const cache: Record<string, WebGLUniformLocation | null> = {};
    function u(name: string) {
      if (!(name in cache)) cache[name] = gl.getUniformLocation(p, name);
      return cache[name];
    }
    return { p, u };
  }
  function buffer() {
    const b = gl.createBuffer();
    if (!b) throw Error("Could not allocate a tower mesh");
    clean.push(() => gl.deleteBuffer(b));
    return b;
  }
  function texture() {
    const t = gl.createTexture();
    if (!t) throw Error("Could not allocate a tower surface");
    clean.push(() => gl.deleteTexture(t));
    return t;
  }
  try {
    const surface = program(vertex, fragment),
      caster = program(vertex, depthFragment),
      floor = program(floorVertex, floorFragment),
      halo = program(glowVertex, glowFragment),
      shutterProgram = program(vertex, shutterFragment),
      rays = program(rayVertex, rayFragment),
      rack = program(rackVertex, rackFragment),
      rackDepth = program(rackVertex, rackDepthFragment);
    const geometry = beveledBox();
    const vao = gl.createVertexArray();
    if (!vao) throw Error("Could not allocate tower vertex state");
    clean.push(() => gl.deleteVertexArray(vao));
    gl.bindVertexArray(vao);
    const vertices = buffer(), indices = buffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
    gl.bufferData(gl.ARRAY_BUFFER, geometry.vertices, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geometry.indices, gl.STATIC_DRAW);
    function attribute(index: number, size: number, stride: number, offset: number, perInstance: boolean) {
      gl.enableVertexAttribArray(index);
      gl.vertexAttribPointer(index, size, gl.FLOAT, false, stride * 4, offset * 4);
      gl.vertexAttribDivisor(index, Number(perInstance));
    }
    attribute(0, 3, 7, 0, false);
    attribute(1, 3, 7, 3, false);
    attribute(2, 1, 7, 6, false);
    const instances = buffer(),
      data = new Float32Array(maxInstances * instanceWidth);
    gl.bindBuffer(gl.ARRAY_BUFFER, instances);
    gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 4; i++) attribute(i + 3, 3, instanceWidth, i * 3, true);
    const shutter = createShutter(), proxy = beveledBox(true);
    function exposureBatch(past: boolean) {
      const batch = gl.createVertexArray(), poses = buffer();
      if (!batch) throw Error("Could not allocate cartridge exposure");
      clean.push(() => gl.deleteVertexArray(batch));
      gl.bindVertexArray(batch);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, past ? buffer() : indices);
      if (past) gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, proxy.indices, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, past ? buffer() : vertices);
      if (past) gl.bufferData(gl.ARRAY_BUFFER, proxy.vertices, gl.STATIC_DRAW);
      attribute(0, 3, 7, 0, false); attribute(1, 3, 7, 3, false); attribute(2, 1, 7, 6, false);
      gl.bindBuffer(gl.ARRAY_BUFFER, poses);
      gl.bufferData(gl.ARRAY_BUFFER, (past ? shutter.trails : shutter.heads).byteLength, gl.DYNAMIC_DRAW);
      const stride = past ? instanceWidth : instanceWidth + 1;
      for (let i = 0; i < 4; i++) attribute(i + 3, 3, stride, i * 3, true);
      if (!past) attribute(7, 1, stride, instanceWidth, true);
      gl.bindVertexArray(null);
      return { vao: batch, poses };
    }
    const trailBatch = exposureBatch(true), headBatch = exposureBatch(false);

    function metalPart(mesh: Float32Array) {
      const partVao = gl.createVertexArray();
      if (!partVao) throw Error("Could not allocate cartridge hardware");
      clean.push(() => gl.deleteVertexArray(partVao));
      gl.bindVertexArray(partVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer());
      gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.STATIC_DRAW);
      attribute(0, 3, 7, 0, false); attribute(1, 3, 7, 3, false); attribute(2, 1, 7, 6, false);
      gl.bindVertexArray(null);
      return { vao: partVao, vertices: mesh.length/7 };
    }
    const rackMesh = metalPart(buildRack());
    const lights = new Float32Array(3*4);

    const atlas = texture();
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, atlas);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, makeLegends());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
    const anisotropy = gl.getExtension("EXT_texture_filter_anisotropic");
    if (anisotropy) gl.texParameterf(gl.TEXTURE_2D, anisotropy.TEXTURE_MAX_ANISOTROPY_EXT,
      Math.min(4, gl.getParameter(anisotropy.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, texture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, makeEngravings());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
    if (anisotropy) gl.texParameterf(gl.TEXTURE_2D, anisotropy.TEXTURE_MAX_ANISOTROPY_EXT,
      Math.min(4, gl.getParameter(anisotropy.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, texture());
    const matrix = matrixAtlas();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, matrix.width, matrix.height, 0, gl.RED, gl.UNSIGNED_BYTE, matrix.data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const map = texture(),
      shadowSize = 512;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, map);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, shadowSize, shadowSize, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    const fbo = gl.createFramebuffer();
    if (!fbo) throw Error("Could not allocate contact shadows");
    clean.push(() => gl.deleteFramebuffer(fbo));
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, map, 0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
    const ready = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (!ready) throw Error("Shadow framebuffer incomplete");
    const camera = new Float32Array(16),
      light = new Float32Array(16);
    cameraMatrix(light, lightYaw, lightPitch, 5.65, 5.65, [0, 1.4, 0], 0);
    gl.useProgram(surface.p);
    gl.uniform1i(surface.u("uAtlas"), 1);
    gl.uniform1i(surface.u("uEngravings"), 2);
    gl.uniform1i(surface.u("uMatrix"), 3);
    gl.uniform1i(surface.u("uDepth"), 0);
    gl.uniformMatrix4fv(surface.u("uLight"), false, light);
    gl.useProgram(rack.p);
    gl.uniform1i(rack.u("uDepth"), 0);
    gl.uniformMatrix4fv(rack.u("uLight"), false, light);
    gl.useProgram(rackDepth.p);
    gl.uniformMatrix4fv(rackDepth.u("uCamera"), false, light);
    gl.useProgram(shutterProgram.p);
    gl.uniform1i(shutterProgram.u("uAtlas"), 1);
    gl.useProgram(caster.p);
    gl.uniformMatrix4fv(caster.u("uCamera"), false, light);
    gl.useProgram(floor.p);
    gl.uniform1i(floor.u("uDepth"), 0);
    gl.uniformMatrix4fv(floor.u("uLight"), false, light);
    gl.clearColor(0, 0, 0, 0);
    gl.clearDepth(1);
    gl.depthFunc(gl.LEQUAL);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const mist = new Float32Array(4);
    const stats = {
      drawCalls: 0,
      triangles: 0,
      instances: 0,
      width: 0,
      height: 0,
      frames: 0,
      cpuMs: 0,
      gpuMs: null as number | null,
    };
    const timer = import.meta.env.DEV ? gl.getExtension("EXT_disjoint_timer_query_webgl2") : null;
    let query: WebGLQuery | null = null;
    clean.push(() => {
      if (query) gl.deleteQuery(query);
    });
    let prevTime = Number.NaN,
      prevProof = Number.NaN,
      prevCount = 0,
      aspect = 1, framing = centered;
    const size = (w: number, h: number, dpr: number, composition: TowerComposition = centered) => {
      const width = Math.max(1, Math.round(w * dpr)),
        height = Math.max(1, Math.round(h * dpr));
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      aspect = width / height;
      framing = composition;
      stats.width = width;
      stats.height = height;
    };
    const airSlit=new Float32Array(2);
    function render(frame: TowerFrame) {
      if (gl.isContextLost()) return;
      const start = performance.now();
      if (query && timer && gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) {
        if (!gl.getParameter(timer.GPU_DISJOINT_EXT)) stats.gpuMs = gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6;
        gl.deleteQuery(query);
        query = null;
      }
      const measure = Boolean(timer && !query && stats.frames % 45 === 12);
      if (measure && timer) {
        query = gl.createQuery();
        if (query) gl.beginQuery(timer.TIME_ELAPSED_EXT, query);
      }
      const { time, proof } = frame;
      rackMistFrame(time,proof,mist);
      const count = populate(data, time, proof, seed);
      if(proof>0)airExposure(data,count,airSlit);
      const trailCount = shutter.sample(data, count, time, proof);
      const lit = writePilotLights(data, count, lights);
      const geometryMoved = count !== prevCount || proof !== prevProof || time !== prevTime;
      // Both modes share the damped pointer. The beam is fixed on the bench.
      const yaw=.59*(1-proof)+proofFilm.yaw*proof+frame.yaw*.195, pitch=.358+frame.pitch*.071;
      const unit = Math.min(aspect * framing.width / (testFilm.width+(proofFilm.width-testFilm.width)*proof), framing.height / (testFilm.height+(proofFilm.height-testFilm.height)*proof));
      const viewH = .5 / Math.max(.001, unit);
      const { eye, right, up } = cameraMatrix(camera, yaw, pitch, viewH * aspect, viewH, [0, 2.40, 0], .016);
      const solidCount = trailCount ? shutter.partition(data, count, eye) : count;
      // Move the optical axis inside the full hero without introducing another
      // viewport. A loose brick can travel anywhere on the film before clipping.
      for (let i = 0; i < 16; i += 4) {
        camera[i] += ((framing.x-proofFilm.offset*framing.width*proof)*2-1) * camera[i + 3];
        camera[i + 1] += (1 - framing.y * 2) * camera[i + 3];
      }
      let calls = 0,
        triangles = 0;
      function boxes(n = count) {
        gl.drawElementsInstanced(gl.TRIANGLES, geometry.indices.length, gl.UNSIGNED_SHORT, 0, n);
        calls++;
        triangles += (n * geometry.indices.length) / 3;
      }
      function drawRack(pass: typeof rack) {
        gl.uniform2f(pass.u("uFeed"), rackCourseY(time, seed), rackSqueeze(proof));
        gl.uniform1f(pass.u("uFront"), proof > 0 ? glassFront(proof) : -14);
        gl.bindVertexArray(rackMesh.vao);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, rackMesh.vertices, rackRepeats);
        calls++; triangles += rackMesh.vertices / 3 * rackRepeats;
      }
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.bindVertexArray(vao);
      if (geometryMoved) {
        gl.bindBuffer(gl.ARRAY_BUFFER, instances);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, trailCount ? shutter.sorted : data, 0, count * instanceWidth);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.viewport(0, 0, shadowSize, shadowSize);
        gl.disable(gl.BLEND);
        gl.enable(gl.CULL_FACE);
        gl.cullFace(gl.BACK);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.useProgram(caster.p);
        boxes();
        if (proof < 1) {
          gl.disable(gl.CULL_FACE); gl.useProgram(rackDepth.p);
          drawRack(rackDepth);
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.bindTexture(gl.TEXTURE_2D, map);
        prevTime = time;
        prevProof = proof;
        prevCount = count;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.bindVertexArray(null);
      gl.disable(gl.CULL_FACE);
      gl.enable(gl.BLEND);
      // The studio floor receives shadows, but an ejected sample continues
      // falling beyond its edge without clipping through an invisible plane.
      gl.depthMask(false);
      gl.useProgram(floor.p);
      gl.uniformMatrix4fv(floor.u("uCamera"), false, camera);
      gl.uniform1f(floor.u("uProof"), proof);
      gl.uniform4fv(floor.u("uMist"),mist);
      gl.uniform3fv(floor.u("uEye"),eye);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      calls++;
      triangles += 2;
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      if (proof < 1) {
        gl.useProgram(rack.p);
        gl.uniformMatrix4fv(rack.u("uCamera"), false, camera);
        gl.uniform3fv(rack.u("uEye"), eye);
        gl.uniform4fv(rack.u("uMist"),mist);
        gl.uniform4fv(rack.u("uFault[0]"), lights);
        drawRack(rack);
      }
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);
      gl.useProgram(surface.p);
      gl.uniformMatrix4fv(surface.u("uCamera"), false, camera);
      gl.uniform3fv(surface.u("uEye"), eye);
      gl.uniform1f(surface.u("uTime"), time);
      gl.uniform4fv(surface.u("uMist"),mist);
      gl.uniform1f(surface.u("uGlassFront"),glassFront(proof));
      gl.uniform2fv(surface.u("uAirSlit"),airSlit);
      gl.uniform4fv(surface.u("uFault[0]"), lights);
      gl.bindVertexArray(vao);
      boxes(solidCount);
      if (trailCount > 0) {
        gl.enable(gl.BLEND);
        gl.depthMask(false);
        gl.useProgram(shutterProgram.p);
        gl.uniformMatrix4fv(shutterProgram.u("uCamera"), false, camera);
        gl.uniform4fv(shutterProgram.u("uMist"),mist);
        gl.uniform3fv(shutterProgram.u("uEye"),eye);
        gl.bindVertexArray(trailBatch.vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, trailBatch.poses);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, shutter.trails, 0, trailCount * instanceWidth);
        gl.drawElementsInstanced(gl.TRIANGLES, proxy.indices.length, gl.UNSIGNED_SHORT, 0, trailCount);
        calls++;
        triangles += trailCount * proxy.indices.length / 3;
        // Composite the high-detail instant last. Its head opacity falls only
        // as real intervening poses fill the exposure. Foreground rails still occlude it.
        gl.useProgram(surface.p);
        gl.bindVertexArray(headBatch.vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, headBatch.poses);
        const movingCount = count - solidCount;
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, shutter.heads, 0, movingCount * (instanceWidth + 1));
        gl.depthMask(true);
        boxes(movingCount);
      }
      if (lit) {
        gl.useProgram(halo.p);
        gl.uniformMatrix4fv(halo.u("uCamera"), false, camera);
        gl.uniform4fv(halo.u("uFault[0]"), lights);
        gl.uniform3fv(halo.u("uRight"), right); gl.uniform3fv(halo.u("uUp"), up); gl.uniform3fv(halo.u("uEye"), eye);
        gl.enable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.depthMask(false);
        gl.bindVertexArray(null);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, lit);
        gl.depthMask(true); gl.enable(gl.CULL_FACE);
        calls++; triangles += 2 * lit;
      }
      if (proof > .02) {
        gl.bindVertexArray(vao);
        gl.useProgram(rays.p);
        gl.uniformMatrix4fv(rays.u("uCamera"), false, camera);
        gl.uniform1f(rays.u("uProof"), proof);
        gl.uniform1f(rays.u("uGlassFront"),glassFront(proof)); gl.uniform2fv(rays.u("uAirSlit"),airSlit);
        gl.uniform3fv(rays.u("uEye"),eye); gl.uniform3fv(rays.u("uRight"),right); gl.uniform3fv(rays.u("uUp"),up);
        gl.enable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.depthMask(false);
        // The outgoing bands share edges and sum as light over the clear glass.
        gl.blendFuncSeparate(gl.ONE,gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, 6 * rayQuads, count);
        gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
        gl.depthMask(true); gl.enable(gl.CULL_FACE);
        calls++; triangles += count * 2 * rayQuads;
      }
      gl.bindVertexArray(null);
      if (measure && query && timer) gl.endQuery(timer.TIME_ELAPSED_EXT);
      stats.drawCalls = calls;
      stats.triangles = triangles;
      stats.instances = count;
      stats.frames++;
      stats.cpuMs = performance.now() - start;
    }
    return { draw: render, resize: size, dispose, stats };
  } catch (error) {
    dispose();
    throw error;
  }
}
