"use client";

import { useEffect, useRef } from "react";

/* Liquid-displacement portrait — a slow flowing distortion over the bust,
   ambient everywhere and stronger near the pointer; with no pointer (touch)
   the focal point wanders on its own. The poster <img> paints first (LCP);
   reduced motion: nothing ever moves. */

const VERT = `
  attribute vec2 a_pos;
  varying vec2 v_uv;
  void main() {
    v_uv = a_pos * 0.5 + 0.5;
    gl_Position = vec4(a_pos, 0.0, 1.0);
  }`;

const FRAG = `
  precision mediump float;
  varying vec2 v_uv;
  uniform sampler2D u_tex;
  uniform float u_time;
  uniform vec2 u_ptr; // pointer in uv space, lerped

  void main() {
    float t = u_time;
    // two-octave flowing field — the "liquid"
    vec2 flow = vec2(
      sin(v_uv.y * 9.0 + t * 0.7) + 0.5 * sin(v_uv.y * 23.0 - t * 1.1),
      sin(v_uv.x * 8.0 - t * 0.6) + 0.5 * sin(v_uv.x * 19.0 + t * 0.9)
    );
    // faint ambient ripple, swelling near the pointer
    // (reversed-edge smoothstep is UB in GLSL — keep edges ascending)
    float amp = 0.0035 + 0.011 * (1.0 - smoothstep(0.06, 0.45, distance(v_uv, u_ptr)));
    vec2 suv = v_uv + flow * amp;
    vec3 col = texture2D(u_tex, suv).rgb;

    // dim ember in the stone eyes, breathing on a ~12s cycle; the discs are
    // measured in suv so the glow rides the liquid distortion with the eyes
    float breath = 0.16 + 0.12 * sin(t * 0.52);
    vec2 dl = (suv - vec2(0.2367, 0.6093)) * vec2(0.806, 1.0); // x scaled by image aspect
    vec2 dr = (suv - vec2(0.4034, 0.6107)) * vec2(0.806, 1.0);
    float ember = (1.0 - smoothstep(0.006, 0.032, length(dl)))
                + (1.0 - smoothstep(0.006, 0.032, length(dr)));
    col += vec3(1.0, 0.36, 0.12) * ember * breath;

    // living dark cloud — it must cross VISIBLE content to read as fog, so it
    // rises deep from the bottom over the chest and eats into the lit shoulder
    // on the right, while the face side (left/top) stays clear of it
    float wB = sin(suv.x * 5.0 + t * 0.40) * 0.6 + sin(suv.x * 11.0 - t * 0.23) * 0.4;
    float wR = sin(suv.y * 6.0 - t * 0.31) * 0.6 + sin(suv.y * 13.0 + t * 0.19) * 0.4;
    float fogB = 1.0 - smoothstep(0.02, 0.24 + 0.08 * wB, suv.y);       // bottom, up over the chest
    float fogR = 1.0 - smoothstep(0.01, 0.13 + 0.05 * wR, 1.0 - suv.x); // right, into the shoulder rim
    float fogL = 1.0 - smoothstep(0.0, 0.07, suv.x);
    float fogT = 1.0 - smoothstep(0.0, 0.05, 1.0 - suv.y);
    float fog = max(max(fogB, fogR), max(fogL, fogT));
    col = mix(col, vec3(0.0392), fog); // toward ground #0a0a0a

    gl_FragColor = vec4(col, 1.0);
  }`;

export default function Portrait() {
  const imgRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const img = imgRef.current;
    const canvas = canvasRef.current;
    if (!img || !canvas) return;

    const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
    if (reduceMotion.matches) return; // static poster; nothing else runs

    let raf = 0;
    let disposed = false;
    const cleanups: Array<() => void> = [];

    // focal point of the distortion: pointer position in canvas uv space,
    // or a slow idle wander when there is no pointer (touch devices)
    const ptr = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, seen: false };
    let rect = canvas.getBoundingClientRect();
    const onMove = (e: PointerEvent) => {
      ptr.tx = (e.clientX - rect.left) / rect.width;
      ptr.ty = 1 - (e.clientY - rect.top) / rect.height; // GL flips y
      ptr.seen = true;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    cleanups.push(() => window.removeEventListener("pointermove", onMove));

    function initGL() {
      if (disposed || !img || !canvas) return;
      const gl = canvas.getContext("webgl", {
        alpha: false,
        antialias: false,
        powerPreference: "low-power",
      });
      if (!gl) return; // poster alone still works

      const compile = (type: number, src: string) => {
        const s = gl.createShader(type)!;
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
          throw new Error(gl.getShaderInfoLog(s) ?? "shader compile failed");
        return s;
      };
      const prog = gl.createProgram()!;
      gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS))
        throw new Error(gl.getProgramInfoLog(prog) ?? "program link failed");
      gl.useProgram(prog);

      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, "a_pos");
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      if (gl.getError() !== gl.NO_ERROR) return; // keep the poster, never show a black quad
      gl.uniform1i(gl.getUniformLocation(prog, "u_tex"), 0);
      const uTime = gl.getUniformLocation(prog, "u_time");
      const uPtr = gl.getUniformLocation(prog, "u_ptr");

      const resize = () => {
        rect = canvas.getBoundingClientRect();
        const dpr = Math.min(devicePixelRatio || 1, 2);
        const w = Math.round(canvas.clientWidth * dpr);
        const h = Math.round(canvas.clientHeight * dpr);
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
          gl.viewport(0, 0, w, h);
        }
      };
      const ro = new ResizeObserver(resize);
      ro.observe(canvas);
      resize();
      cleanups.push(() => ro.disconnect());

      const frame = (now: number) => {
        if (!ptr.seen) {
          // ambient wander — the touch-device experience
          ptr.tx = 0.5 + Math.sin(now * 0.00021) * 0.35;
          ptr.ty = 0.5 + Math.cos(now * 0.00016) * 0.3;
        }
        ptr.x += (ptr.tx - ptr.x) * 0.06;
        ptr.y += (ptr.ty - ptr.y) * 0.06;
        gl.uniform1f(uTime, now * 0.001);
        gl.uniform2f(uPtr, ptr.x, ptr.y);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
      canvas.classList.add("is-live");

      const onReduceChange = () => {
        if (reduceMotion.matches) {
          cancelAnimationFrame(raf);
          canvas.classList.remove("is-live");
        }
      };
      reduceMotion.addEventListener("change", onReduceChange);
      cleanups.push(() => reduceMotion.removeEventListener("change", onReduceChange));
    }

    const posterReady = img.complete && img.naturalWidth ? Promise.resolve() : img.decode();
    posterReady
      .then(() => !disposed && initGL())
      .catch(() => { /* poster decode failed: static */ });

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      cleanups.forEach((fn) => fn());
    };
  }, []);

  return (
    <figure className="portrait">
      {/* eslint-disable-next-line @next/next/no-img-element -- fixed pre-graded asset; it doubles as the WebGL texture, so it must stay a plain same-origin <img> */}
      <img
        ref={imgRef}
        src="/assets/portrait.jpg"
        alt="Sculptural portrait of Vlad Ovsiienko"
        width={1128}
        height={1400}
        fetchPriority="high"
        decoding="async"
      />
      <canvas ref={canvasRef} aria-hidden="true" />
    </figure>
  );
}
