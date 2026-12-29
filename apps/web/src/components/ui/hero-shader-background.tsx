"use client";

import { useEffect, useRef } from "react";

const FRAGMENT_SHADER = `
precision highp float;
uniform vec2 resolution;
uniform float time;
uniform vec2 pointer;
uniform float intro;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

void main() {
  vec2 p = (gl_FragCoord.xy / resolution - .5) * vec2(resolution.x / resolution.y, 1.) * 967.;
  p.y = -p.y;
  float c = cos(.73);
  float s = sin(.73);
  float u = c * p.x - s * p.y;
  float v = s * p.x + c * p.y;
  float stripe = floor(u / 93. + .5);
  float f = fract(u / 93. + .5);
  float offset = pointer.x * 30. + pointer.y * 30.;
  float wave = sin(time * .35 + stripe * .4) * 28.;
  float start = -310. + max(0., -stripe - .2) * 112.;
  float end = 330. + min(0., stripe) * 70. - max(0., stripe - .2) * 113.;
  start += max(0., stripe) * 95. + offset + stripe * pointer.x * 15. + wave;
  end += -offset + stripe * pointer.y * 15. + wave;
  float grain = (hash(gl_FragCoord.xy + floor(time * 12.) * .007) - .5) * 64.;
  float curve = pow(abs((f - .52) * 2.), 3.);
  float bend = curve * 43.;
  float top = smoothstep(start - 40., start + 40., v + grain - bend);
  float bottom = 1. - smoothstep(end - 40., end + 40., v + grain + bend);
  float edge = smoothstep(0., .014, f) * (1. - smoothstep(.986, 1., f));
  float visible = top * bottom * edge;
  float light = 1. + .08 * sin(time * .3 + stripe * .6) + .04 * (f - .5);
  vec3 bg = vec3(7., 9., 10.) / 255.;
  vec3 red = vec3(.98, .07, .20) * light;
  vec3 color = mix(bg, red, visible * intro);
  float rim = exp(-pow((f - .02) * 110., 2.)) * .07;
  float envelope = exp(-pow(v / 650., 4.)) * exp(-pow(u / 560., 4.));
  color += vec3(.23, .13, .3) * rim * envelope;
  color += vec3(.006, .025, .047) * pow(1. - f, 4.) * envelope * (1. - visible);
  float falloff = 1. - smoothstep(410., 620., length(p * vec2(.85, 1.)));
  color = mix(bg, color, falloff);
  color *= .985 + hash(gl_FragCoord.xy + floor(time * 12.) * .007) * .03;
  gl_FragColor = vec4(color, 1.);
}`;

const VERTEX_SHADER = `
attribute vec2 position;
void main() {
  gl_Position = vec4(position, 0., 1.);
}`;

function compileShader(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/** Cursor-reactive WebGL glass bands adapted from the supplied 21st.dev hero section. */
export function HeroShaderBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas?.getContext("webgl", { alpha: false, antialias: false });
    const container = canvas?.parentElement;
    if (!canvas || !gl || !container) return;

    const vertexShader = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fragmentShader = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vertexShader || !fragmentShader) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    if (!buffer) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const position = gl.getAttribLocation(program, "position");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const uniforms = {
      resolution: gl.getUniformLocation(program, "resolution"),
      time: gl.getUniformLocation(program, "time"),
      pointer: gl.getUniformLocation(program, "pointer"),
      intro: gl.getUniformLocation(program, "intro"),
    };
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let pointerX = 0;
    let pointerY = 0;
    let targetX = 0;
    let targetY = 0;
    let frame = 0;
    const startedAt = performance.now();
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const bounds = container.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(bounds.width * pixelRatio));
      canvas.height = Math.max(1, Math.round(bounds.height * pixelRatio));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const movePointer = (event: PointerEvent) => {
      const bounds = canvas.getBoundingClientRect();
      targetX = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
      targetY = 1 - ((event.clientY - bounds.top) / bounds.height) * 2;
    };

    const render = (now: number) => {
      const elapsed = reducedMotion ? 0 : (now - startedAt) / 1000;
      const ease = reducedMotion ? 1 : 0.045;
      pointerX += (targetX - pointerX) * ease;
      pointerY += (targetY - pointerY) * ease;
      gl.uniform2f(uniforms.resolution, canvas.width, canvas.height);
      gl.uniform1f(uniforms.time, elapsed);
      gl.uniform2f(uniforms.pointer, pointerX, pointerY);
      gl.uniform1f(uniforms.intro, reducedMotion ? 1 : 1 - Math.exp(-elapsed / 0.5));
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      if (!reducedMotion) frame = requestAnimationFrame(render);
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    window.addEventListener("pointermove", movePointer);
    frame = requestAnimationFrame(render);

    return () => {
      observer.disconnect();
      window.removeEventListener("pointermove", movePointer);
      cancelAnimationFrame(frame);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragmentShader);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden bg-[#07090a]">
      <canvas ref={canvasRef} className="h-full w-full" />
      <div className="absolute inset-0 bg-gradient-to-b from-[#07080a]/10 via-[#07080a]/10 to-[#07080a]" />
    </div>
  );
}
