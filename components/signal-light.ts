// Two-dimensional refraction and travelling highlights over the precomputed
// filaments. Settle on the identical still, and sleep between interactions.
const vertex = `#version 300 es
out vec2 uv;
void main(){
  vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
  uv=vec2(p.x,1.-p.y);
  gl_Position=vec4(p*2.-1.,0.,1.);
}`;
const fragment = `#version 300 es
precision highp float;
uniform sampler2D atlas;
uniform vec2 pointer;
uniform float t, wake, hover;
in vec2 uv;
out vec4 color;
void main(){
  vec2 v=uv-pointer;
  float r=length(v);
  float lens=hover*exp(-14.*r*r);
  vec2 p=uv-.24*v*lens;
  float wave=sin(9.*uv.x+3.*uv.y-t*1.65);
  vec2 drift=vec2(cos(7.*uv.y+t*1.1),wave);
  vec2 warp=.014*wake*drift+.009*lens*vec2(sin(31.*r-t*3.),cos(29.*r-t*3.));
  vec2 q=p+warp;
  vec3 ink=texture(atlas,q).rgb;
  float streak=pow(max(0.,sin(q.x*6.+q.y*2.-t*1.95)),9.);
  ink+=ink.b*(vec3(.09,.28,.39)*streak*wake+vec3(.16,.24,.28)*lens);
  ink.r=mix(ink.r,texture(atlas,q+warp*.24).r,.36*hover);
  color=vec4(ink,1.);
}`;

export function lightUp(stage: HTMLElement, photo: HTMLImageElement, signal: AbortSignal) {
  const surface = document.createElement('canvas');
  const gl = surface.getContext('webgl2', {
    antialias: false,
    alpha: false,
    depth: false,
    powerPreference: 'low-power',
    failIfMajorPerformanceCaveat: true,
  });
  if (!gl) return;
  const program = gl.createProgram();
  const texture = gl.createTexture();
  let frame = 0;
  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    surface.remove();
    photo.style.visibility = '';
  };
  const cleanup = () => {
    stop();
    gl.deleteTexture(texture);
    gl.deleteProgram(program);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
  signal.addEventListener('abort', cleanup, { once: true });

  for (const [kind, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(kind);
    if (!shader) return;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  let lost = false;
  surface.addEventListener(
    'webglcontextlost',
    () => {
      lost = true;
      stop();
    },
    { signal },
  );
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const t = uniform('t'),
    wake = uniform('wake'),
    hover = uniform('hover'),
    pointer = uniform('pointer');
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, photo);
  if (gl.getError() !== gl.NO_ERROR) return;
  let x = 0.5,
    y = 0.5,
    tx = x,
    ty = y,
    force = 0,
    last = 0,
    elapsed = 0;
  let end = 0,
    activeUntil = 0,
    inView = false;
  const render = (now: number) => {
    frame = 0;
    if (!inView || document.hidden || now > end || gl.isContextLost()) {
      stop();
      return;
    }
    const dt = Math.min(50, now - last);
    if (dt >= 16) {
      if (!surface.isConnected) {
        const w = Math.min(1440, Math.round(stage.clientWidth * Math.max(1.45, devicePixelRatio)));
        surface.width = w;
        surface.height = Math.round((w * 6) / 7);
        gl.viewport(0, 0, surface.width, surface.height);
        stage.querySelector('.signal-layer')?.append(surface);
        photo.style.visibility = 'hidden';
      }
      elapsed += dt * 0.001;
      last = now;
      const k = 1 - Math.exp(-dt / 95);
      x += (tx - x) * k;
      y += (ty - y) * k;
      force += ((now < activeUntil ? 1 : 0) - force) * k;
      gl.uniform1f(t, elapsed);
      gl.uniform1f(wake, Math.min(1, elapsed * 2, (end - now) / 1500));
      gl.uniform1f(hover, force);
      gl.uniform2f(pointer, x, y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    frame = requestAnimationFrame(render);
  };
  const play = (duration: number) => {
    if (lost || !inView || document.hidden || gl.isContextLost()) return;
    end = Math.max(end, performance.now() + duration);
    if (!frame) {
      elapsed = 0;
      frame = requestAnimationFrame(render);
    }
  };
  const observe = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    if (inView) play(6800);
    else stop();
  });
  observe.observe(stage);
  signal.addEventListener('abort', () => observe.disconnect(), { once: true });
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) stop();
      else play(3200);
    },
    { signal },
  );
  const move = (event: PointerEvent) => {
    const box = stage.getBoundingClientRect();
    tx = (event.clientX - box.left) / box.width;
    ty = (event.clientY - box.top) / box.height;
    activeUntil = performance.now() + 750;
    play(2950);
  };
  stage.addEventListener('pointermove', move, { passive: true, signal });
  stage.addEventListener('pointerdown', move, { passive: true, signal });
  stage.addEventListener(
    'pointerleave',
    () => {
      activeUntil = 0;
    },
    { signal },
  );
}
