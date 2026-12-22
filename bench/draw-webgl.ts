/**
 * B. WebGL2, no library: every sprite of the frame, trees and houses and people
 * together, goes out sorted in one draw call from one stack of sheets. The
 * light is a pass of its own: pools screened into a small picture of the dark,
 * glows added in another, both laid over the world at the art's own size, and
 * only then is the whole enlarged.
 *
 * The sums are `paintNight`'s, on the same half-size cells, and the pools are
 * the very discs it paints, so the two ways can be laid side by side.
 */
import { darkness, makeNightLayer, paintNight, POOL_SQUASH, TINT } from '#engine/light.ts';
import type { Cam, Scene, Way } from './frames.ts';
import { PAGE, type Sheets } from './sheets.ts';
import { MAXN } from './sim.ts';
import type { World } from './world.ts';

const HEAD = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DArray;\n';
const SPRITE_VS = `${HEAD}
layout(location=0) in ivec4 box; layout(location=1) in uvec4 src;
uniform ivec2 cam; uniform vec2 size; out vec2 uv; flat out ivec3 at;
void main(){ vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1); vec2 p=(vec2(box.xy-cam)+c*vec2(box.zw))/size*2.-1.;
 gl_Position=vec4(p,0,1); uv=vec2(src.w==1u?1.-c.x:c.x,c.y)*vec2(box.zw); at=ivec3(src.xyz); }`;
const SPRITE_FS = `${HEAD}
in vec2 uv; flat in ivec3 at; uniform sampler2DArray sheets; out vec4 o;
void main(){ o=texelFetch(sheets,ivec3(at.xy+ivec2(floor(uv)),at.z),0); }`;
const FULL_VS = `${HEAD} void main(){ vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1); gl_Position=vec4(c*4.-1.,0,1); }`;
const GROUND_FS = `${HEAD} uniform sampler2D ground; uniform ivec2 off; out vec4 o;
void main(){ o=vec4(texelFetch(ground,ivec2(gl_FragCoord.xy)+off,0).rgb,1); }`;
const LIGHT_VS = `${HEAD}
layout(location=0) in vec4 box; layout(location=1) in vec2 how; uniform vec2 size; out vec3 uv; flat out float a;
void main(){ vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1); gl_Position=vec4((box.xy+(c*2.-1.)*box.zw)/size*2.-1.,0,1); uv=vec3(c,how.y); a=how.x; }`;
const LIGHT_FS = `${HEAD} in vec3 uv; flat in float a; uniform sampler2DArray pools; out vec4 o;
void main(){ vec4 t=texture(pools,uv); o=t*a; }`;
/** A half-size picture laid over the world, two art pixels to a cell. */
const OVER_FS = `${HEAD} uniform sampler2D cells; uniform ivec2 cam; out vec4 o;
void main(){ o=vec4(texelFetch(cells,((ivec2(gl_FragCoord.xy)+cam)>>1)-(cam>>1),0).rgb,1); }`;
const LAST_FS = `${HEAD} uniform sampler2D world; uniform int scale, high; out vec4 o;
void main(){ o=vec4(texelFetch(world,ivec2(int(gl_FragCoord.x),high-1-int(gl_FragCoord.y))/scale,0).rgb,1); }`;

const AIR = 0.58;

export function makeWebglWay(w: World): Way & { gpu: string; gpuMs(): number | null } {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' })!;
  if (!gl) throw new Error('no WebGL2 here');
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const gpu = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  const timer = gl.getExtension('EXT_disjoint_timer_query_webgl2');

  const program = (vs: string, fs: string) => {
    const p = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p) ?? 'link');
    const at: Record<string, WebGLUniformLocation> = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const u = gl.getActiveUniform(p, i)!;
      at[u.name] = gl.getUniformLocation(p, u.name)!;
    }
    return { p, at };
  };
  const P = {
    sprite: program(SPRITE_VS, SPRITE_FS), ground: program(FULL_VS, GROUND_FS),
    light: program(LIGHT_VS, LIGHT_FS), over: program(FULL_VS, OVER_FS), last: program(FULL_VS, LAST_FS),
  };
  const texture = (kind: number, filter: number) => {
    const t = gl.createTexture()!;
    gl.bindTexture(kind, t);
    gl.texParameteri(kind, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(kind, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(kind, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(kind, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

  const ground = texture(gl.TEXTURE_2D, gl.NEAREST);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, w.bare);

  /* the discs of light, as `paintNight` makes them */
  const tints = ['fire', 'torch', 'window'] as const;
  const night = makeNightLayer();
  {
    const c = document.createElement('canvas');
    c.width = c.height = 8;
    paintNight(c.getContext('2d')!, night, { x0: 0, y0: 0, scale: 1, dw: 8, dh: 8 }, tints.map((tint) => ({ x: 4, y: 4, r: 4, strength: 1, tint })), 1);
  }
  const pools = texture(gl.TEXTURE_2D_ARRAY, gl.LINEAR);
  const disc = night.pools.get(TINT.fire)!.width;
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, disc, disc, tints.length);
  tints.forEach((t, i) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, disc, disc, 1, gl.RGBA, gl.UNSIGNED_BYTE, night.pools.get(TINT[t])!));

  let stack: WebGLTexture | null = null, layers = 0;
  let sheets: Sheets = w.sheets;
  const target = () => ({ t: texture(gl.TEXTURE_2D, gl.NEAREST), f: gl.createFramebuffer()!, w: 0, h: 0 });
  const world = target(), dark = target(), air = target();
  const fit = (o: ReturnType<typeof target>, ww: number, hh: number) => {
    if (o.w === ww && o.h === hh) return;
    o.w = ww;
    o.h = hh;
    gl.bindTexture(gl.TEXTURE_2D, o.t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, ww, hh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, o.f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.t, 0);
  };

  /* one box and one source for each sprite: sixteen bytes */
  const st = w.st;
  const CAP = st.n + MAXN + 1100;
  const data = new ArrayBuffer(CAP * 16);
  const i16 = new Int16Array(data), u16 = new Uint16Array(data);
  const buf = gl.createBuffer(), spriteVao = gl.createVertexArray();
  gl.bindVertexArray(spriteVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.enableVertexAttribArray(0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribDivisor(0, 1);
  gl.vertexAttribDivisor(1, 1);
  const lightData = new Float32Array(600 * 6);
  const lightBuf = gl.createBuffer(), lightVao = gl.createVertexArray();
  gl.bindVertexArray(lightVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, lightBuf);
  gl.enableVertexAttribArray(0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 24, 0);
  gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 16);
  gl.vertexAttribDivisor(0, 1);
  gl.vertexAttribDivisor(1, 1);
  const bare = gl.createVertexArray();

  let n = 0, scale = 1, dw = 1, dh = 1;
  const put = (id: number, x: number, y: number, flip: number) => {
    const f = sheets.f, k = n++ * 8;
    i16[k] = x; i16[k + 1] = y; i16[k + 2] = f.w[id]; i16[k + 3] = f.h[id];
    u16[k + 4] = f.x[id]; u16[k + 5] = f.y[id]; u16[k + 6] = f.page[id]; u16[k + 7] = flip;
  };
  const sprites = (first: number, count: number) => {
    gl.bindVertexArray(spriteVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.vertexAttribIPointer(0, 4, gl.SHORT, 16, first * 16);
    gl.vertexAttribIPointer(1, 4, gl.UNSIGNED_SHORT, 16, first * 16 + 8);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
  };
  const bind = (unit: number, kind: number, t: WebGLTexture | null) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(kind, t);
  };

  const queries: WebGLQuery[] = [];
  let chip: number[] = [];

  function draw(s: Scene, cam: Cam, dim: boolean): void {
    let q: WebGLQuery | null = null;
    if (timer) {
      while (queries.length && gl.getQueryParameter(queries[0], gl.QUERY_RESULT_AVAILABLE)) {
        const d = queries.shift()!;
        if (!gl.getParameter(timer.GPU_DISJOINT_EXT)) chip.push(Number(gl.getQueryParameter(d, gl.QUERY_RESULT)) / 1e6);
        gl.deleteQuery(d);
      }
      if (queries.length < 4 && (q = gl.createQuery())) gl.beginQuery(timer.TIME_ELAPSED_EXT, q);
    }
    const { bw, bh } = cam;
    /* the list: what stands and what moves, already sorted, laid together */
    n = 0;
    const ids = dim ? st.night : st.day;
    const x1 = cam.x + bw, y1 = cam.y + bh;
    let k = 0;
    for (let i = 0; i < st.n; i++) {
      if (st.x[i] >= x1 || st.y[i] >= y1 || st.x[i] + st.w[i] <= cam.x || st.y[i] + st.h[i] <= cam.y) continue;
      const d = st.depth[i];
      while (k < s.n && s.depth[s.order[k]] < d) { const e = s.order[k++]; put(s.id[e], s.bx[e], s.by[e], s.flip[e]); }
      put(ids[i], st.x[i], st.y[i], 0);
    }
    while (k < s.n) { const e = s.order[k++]; put(s.id[e], s.bx[e], s.by[e], s.flip[e]); }
    const standing = n;
    if (dim) for (let j = 0; j < s.sn; j++) put(s.sid[j], s.sx[j], s.sy[j], s.sflip[j]);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, i16.subarray(0, n * 8), gl.STREAM_DRAW);

    /* the world, one dot to an art pixel */
    fit(world, bw, bh);
    gl.bindFramebuffer(gl.FRAMEBUFFER, world.f);
    gl.viewport(0, 0, bw, bh);
    gl.disable(gl.BLEND);
    gl.useProgram(P.ground.p);
    gl.bindVertexArray(bare);
    bind(0, gl.TEXTURE_2D, ground);
    gl.uniform2i(P.ground.at.off, cam.x - w.x0, cam.y - w.y0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(P.sprite.p);
    bind(0, gl.TEXTURE_2D_ARRAY, stack);
    gl.uniform2i(P.sprite.at.cam, cam.x, cam.y);
    gl.uniform2f(P.sprite.at.size, bw, bh);
    sprites(0, standing);

    if (dim) {
      const fx = Math.floor(cam.x / 2), fy = Math.floor(cam.y / 2);
      const lw = Math.ceil(bw / 2) + 1, lh = Math.ceil(bh / 2) + 1;
      fit(dark, lw, lh);
      fit(air, lw, lh);
      let m = 0;
      for (const l of s.lights) {
        const x = l.x / 2 - fx, y = l.y / 2 - fy, r = l.r / 2;
        if (l.strength <= 0.01 || x + r < 0 || x - r > lw || y + r * POOL_SQUASH < 0 || y - r * POOL_SQUASH > lh) continue;
        lightData.set([x, y, r, r * POOL_SQUASH, Math.min(1, l.strength), tints.indexOf(l.tint as 'fire')], m++ * 6);
      }
      const lit = m;
      for (let j = 0; j < lit; j++) {
        const o = j * 6, r = lightData[o + 2] * AIR;
        lightData.set([lightData[o], lightData[o + 1] - 4, r, r * 0.8, lightData[o + 4] * 0.27, lightData[o + 5]], m++ * 6);
      }
      gl.useProgram(P.light.p);
      gl.uniform2f(P.light.at.size, lw, lh);
      bind(0, gl.TEXTURE_2D_ARRAY, pools);
      gl.bindVertexArray(lightVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, lightBuf);
      gl.bufferData(gl.ARRAY_BUFFER, lightData.subarray(0, m * 6), gl.STREAM_DRAW);
      gl.viewport(0, 0, lw, lh);
      const [r, g, b] = darkness(1);
      const pass = (to: WebGLFramebuffer, first: number, src: number, dst: number) => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, to);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.blendFunc(src, dst);
        gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 24, first * 24);
        gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, first * 24 + 16);
        if (lit) gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, lit);
      };
      gl.clearColor(r / 255, g / 255, b / 255, 1);
      pass(dark.f, 0, gl.ONE, gl.ONE_MINUS_SRC_COLOR);
      gl.clearColor(0, 0, 0, 1);
      pass(air.f, lit, gl.ONE, gl.ONE);

      /* the dark over the world, the glow in the air, then what shines */
      gl.bindFramebuffer(gl.FRAMEBUFFER, world.f);
      gl.viewport(0, 0, bw, bh);
      gl.useProgram(P.over.p);
      gl.bindVertexArray(bare);
      gl.uniform2i(P.over.at.cam, cam.x, cam.y);
      gl.blendFunc(gl.DST_COLOR, gl.ZERO);
      bind(0, gl.TEXTURE_2D, dark.t);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.blendFunc(gl.ONE, gl.ONE);
      bind(0, gl.TEXTURE_2D, air.t);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (n > standing) {
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(P.sprite.p);
        bind(0, gl.TEXTURE_2D_ARRAY, stack);
        sprites(standing, n - standing);
      }
    }

    /* on to the screen, whole dots to an art pixel */
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, dw, dh);
    gl.disable(gl.BLEND);
    gl.useProgram(P.last.p);
    gl.bindVertexArray(bare);
    bind(0, gl.TEXTURE_2D, world.t);
    gl.uniform1i(P.last.at.scale, scale);
    gl.uniform1i(P.last.at.high, dh);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (q && timer) { gl.endQuery(timer.TIME_ELAPSED_EXT); queries.push(q); }
  }

  const one = new Uint8Array(4);
  return {
    name: 'B',
    canvas,
    gpu,
    draw,
    gpuMs: () => { const a = chip.sort((p, q) => p - q); chip = []; return a.length ? a[a.length >> 1] : null; },
    lost: () => gl.isContextLost(),
    size(ww, hh, sc, small) {
      scale = small ? 1 : sc;
      dw = small ? Math.ceil(ww / sc) : ww;
      dh = small ? Math.ceil(hh / sc) : hh;
      canvas.width = dw;
      canvas.height = dh;
    },
    crowd(sh, pages) {
      sheets = sh;
      if (pages === layers) return;
      if (stack) gl.deleteTexture(stack);
      layers = pages;
      bind(0, gl.TEXTURE_2D_ARRAY, null);
      stack = texture(gl.TEXTURE_2D_ARRAY, gl.NEAREST);
      gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, PAGE, PAGE, pages);
      for (let i = 0; i < pages; i++) gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, PAGE, PAGE, 1, gl.RGBA, gl.UNSIGNED_BYTE, sh.pages[i]);
    },
    finish() { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); },
    bytes(pages) {
      return (w.bare.width * w.bare.height + dw * dh * 2 + world.w * world.h + dark.w * dark.h * 2 + pages * PAGE * PAGE) * 4;
    },
  };
}
