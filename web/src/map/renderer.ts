import type { Land } from "./land";
import type { Sun } from "./sun";

/** How the ground is coloured. */
export type MapColours = "height" | "steepness" | "natural";

/** Where a map sits on the screen: its middle, the size of one block in pixels, its turn and how faded it is. */
export type Camera = { x: number; y: number; scale: number; turn: number; dim: number };

export type Person = { x: number; y: number; facing: number; colours: Float32Array };

export type Frame = {
  cameras: Map<string, Camera>;
  /** The colours before and after a change, and how far the change is, from 0 to 1. */
  from: MapColours;
  to: MapColours;
  mix: number;
  /** The hike that is open: the step reached, and the group with the guide first. */
  walk: { slug: string; step: number; size: number; group: Person[] } | null;
};

// The camera looks down at a fixed slant, and heights are drawn a little lower than they are wide.
const SLANT = 0.56;
const UPRIGHT = Math.sqrt(1 - SLANT ** 2);
const RISE = 0.62;
/** The height that stays in the middle of the screen, as a share of the highest block. */
const MIDDLE = 0.35;

export const rgb = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255);
const palette = (colours: string) => new Float32Array(colours.split(" ").flatMap(rgb));

/** Twelve colours each. Steepness uses only the first five. */
const PALETTES: Record<MapColours, Float32Array> = {
  height: palette("#4a1d9a #5f1fa5 #7f22ab #a024a4 #c42895 #e23583 #f24b68 #fb6750 #ff8638 #ffa52f #ffc53d #ffd85e"),
  natural: palette("#edc872 #e9c46a #9bd45a #74c84c #55b648 #3ea84a #d39a4f #c4813a #b57033 #a6602c #985226 #894722"),
  steepness: palette("#39b36b #a5d04f #ffd43a #ff8a34 #e02f45" + " #e02f45".repeat(7)),
};

/** A place on a map, in blocks, to a place on the screen. */
export function project(land: Land, camera: Camera, x: number, y: number, height = land.heightAt(x, y)): [number, number] {
  const [cos, sin] = [Math.cos(camera.turn), Math.sin(camera.turn)];
  const [across, down] = [x - land.columns / 2, y - land.rows / 2];
  const up = (height - land.levels * MIDDLE) * RISE * UPRIGHT;
  return [
    camera.x + (across * cos - down * sin) * camera.scale,
    camera.y + ((across * sin + down * cos) * SLANT - up) * camera.scale,
  ];
}

const glsl = (value: number) => value.toFixed(5);

const VERTEX = `#version 300 es
precision highp float;
precision highp sampler2D;
layout(location=0) in vec3 place;
layout(location=1) in uvec4 a; // column, row, height colour, steepness
layout(location=2) in uvec4 b; // side, route step, water
uniform vec3 uOrigin, uScale, uMove, uSun, uSunColour, uShadeColour, uSkyColour;
uniform vec2 uTurn, uFacing, uView;
uniform vec4 uCamera, uLamp;
uniform sampler2D uSunlight;
uniform vec3 uFrom[12], uTo[12], uClothes[6];
uniform float uMix, uIsPerson, uDone, uFromSteepness, uToSteepness, uPersonLight, uDim;
flat out vec3 vColour;
out float vHeight;
flat out float vIsSide;

void main() {
  vec3 at = (place - uOrigin) * uScale;
  vec3 normal = b.x == 0u ? vec3(0, 1, 0) : b.x == 1u ? vec3(0, 0, 1) : b.x == 2u ? vec3(1, 0, 0) : b.x == 3u ? vec3(0, 0, -1) : vec3(-1, 0, 0);
  bool person = uIsPerson > 0.;
  bool route = !person && b.y < 255u && b.x == 0u;
  if (person) {
    mat2 facing = mat2(uFacing.x, uFacing.y, -uFacing.y, uFacing.x);
    at.xz = facing * at.xz;
    normal.xz = facing * normal.xz;
  }
  at += uMove;

  vec2 turned = mat2(uTurn.x, uTurn.y, -uTurn.y, uTurn.x) * at.xz;
  vec2 pixel = uCamera.xy + vec2(turned.x, turned.y * ${glsl(SLANT)} - at.y * ${glsl(UPRIGHT)}) * uCamera.z;
  float depth = -(at.y * ${glsl(SLANT)} + turned.y * ${glsl(UPRIGHT)}) / 160.;
  gl_Position = vec4(pixel.x / uView.x * 2. - 1., 1. - pixel.y / uView.y * 2., depth, 1);

  float sunlight = person ? uPersonLight : texelFetch(uSunlight, ivec2(a.xy), 0).r;
  vec3 colour;
  if (person) {
    colour = uClothes[a.z];
  } else {
    colour = mix(uFrom[uFromSteepness > 0. ? a.w : a.z], uTo[uToSteepness > 0. ? a.w : a.z], uMix);
    if (b.z == 1u) colour = vec3(.2, .72, .95);
    if (route) colour = float(b.y) <= uDone ? vec3(1., .86, .18) : vec3(1);
    else if ((a.x + a.y) % 2u == 1u) colour *= .955;
  }

  vec3 light = uShadeColour + uSkyColour * (normal.y * .5 + .5) + uSunColour * sunlight * max(dot(normal, uSun), 0.);
  if (uLamp.w > 0.) {
    float away = distance(at, uLamp.xyz);
    light += vec3(1., .78, .42) * uLamp.w * exp(-away * away / 70.);
  }
  colour *= light;
  // The route stays easy to see in the dark.
  if (route) colour = max(colour, (float(b.y) <= uDone ? vec3(.95, .8, .15) : vec3(.86, .8, .9)) * .82);
  vColour = mix(colour, vec3(.42, .27, .62) * (.35 + dot(colour, vec3(.3, .55, .15))), uDim);
  vHeight = place.y;
  vIsSide = !person && b.x != 0u ? 1. : 0.;
}`;

const FRAGMENT = `#version 300 es
precision mediump float;
flat in vec3 vColour;
in float vHeight;
flat in float vIsSide;
out vec4 colour;

void main() {
  // A thin dark line between the blocks of a cliff.
  colour = vec4(vColour * (1. - vIsSide * .13 * step(.8, fract(vHeight))), 1);
}`;

/** A block person without a face, in sixteenths of a block: x, y, z, width, height, depth, colour. */
const PERSON = [
  [-9, 0, -5, 8, 5, 12, 5],
  [1, 0, -5, 8, 5, 12, 5],
  [-8, 5, -4, 7, 13, 8, 3],
  [1, 5, -4, 7, 13, 8, 3],
  [-10, 18, -6, 20, 20, 12, 1],
  [-9, 20, -14, 18, 18, 8, 2],
  [-15, 19, -4, 5, 17, 8, 1],
  [10, 19, -4, 5, 17, 8, 1],
  [-7, 38, -6, 14, 12, 12, 4],
  [-12, 48, -11, 24, 3, 22, 0],
  [-7, 51, -6, 14, 7, 12, 0],
];
/** Keeps every corner of the person above zero. */
const PERSON_ORIGIN = 128;

function personMesh() {
  // Each side as four corners. A corner picks the low or high end of x, y and z.
  const sides = [
    ["010", "110", "111", "011"],
    ["011", "111", "101", "001"],
    ["110", "111", "101", "100"],
    ["010", "110", "100", "000"],
    ["010", "011", "001", "000"],
  ];
  const corners: number[] = [];
  const triangles: number[] = [];
  for (const [x, y, z, width, height, depth, colour] of PERSON) {
    const ends = [[x, x + width], [y, y + height], [z, z + depth]];
    sides.forEach((side, index) => {
      const first = corners.length / 16;
      for (const corner of side) {
        const place = [...corner].flatMap((end, axis) => [ends[axis][Number(end)] + PERSON_ORIGIN, 0]);
        corners.push(...place, 0, 0, 0, 0, colour, 0, index, 255, 0, 0);
      }
      triangles.push(first, first + 1, first + 2, first, first + 2, first + 3);
    });
  }
  return { corners: new Uint8Array(corners), triangles: new Uint32Array(triangles) };
}

type Mesh = { shape: WebGLVertexArrayObject; count: number };
type Ground = { land: Land; mesh: Mesh; sunlight: WebGLTexture; sun: Sun };

/** Draws the maps with plain WebGL 2. It draws one frame each time it is asked, and nothing in between. */
export class Renderer {
  private grounds = new Map<string, Ground>();
  private person: Mesh;
  private uniforms: Record<string, WebGLUniformLocation | null> = {};
  private size = { width: 1, height: 1 };

  private constructor(
    private canvas: HTMLCanvasElement,
    private gl: WebGL2RenderingContext,
    program: WebGLProgram,
  ) {
    gl.useProgram(program);
    for (let index = 0; index < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); index++) {
      const { name } = gl.getActiveUniform(program, index)!;
      this.uniforms[name.replace("[0]", "")] = gl.getUniformLocation(program, name);
    }
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.uniform1i(this.uniforms.uSunlight, 0);
    this.person = this.upload(personMesh());
  }

  /** Returns nothing when the browser can't draw in 3D. */
  static start(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl2", { antialias: true, powerPreference: "low-power" });
    if (!gl) return null;
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error("The maps can't be drawn:", gl.getProgramInfoLog(program));
      return null;
    }
    return new Renderer(canvas, gl, program);
  }

  has(slug: string, land: Land) {
    return this.grounds.get(slug)?.land === land;
  }

  add(slug: string, land: Land, sun: Sun) {
    const { gl } = this;
    this.remove(slug);
    const sunlight = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, sunlight);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.grounds.set(slug, { land, mesh: this.upload(land.mesh()), sunlight, sun });
    this.light(slug, sun);
  }

  private remove(slug: string) {
    const ground = this.grounds.get(slug);
    if (!ground) return;
    this.gl.deleteTexture(ground.sunlight);
    this.gl.deleteVertexArray(ground.mesh.shape);
    this.grounds.delete(slug);
  }

  /** Moves the sun over one map, and works out which blocks it reaches. */
  light(slug: string, sun: Sun) {
    const ground = this.grounds.get(slug);
    if (!ground) return;
    const { gl } = this;
    const { land, sunlight } = ground;
    ground.sun = sun;
    const light = Uint8Array.from(land.heights, (_, cell) => land.sunlight(cell, sun) * 255);
    gl.bindTexture(gl.TEXTURE_2D, sunlight);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, land.columns, land.rows, 0, gl.RED, gl.UNSIGNED_BYTE, light);
  }

  resize(width: number, height: number) {
    const sharpness = Math.min(devicePixelRatio || 1, 2);
    this.size = { width, height };
    this.canvas.width = Math.round(width * sharpness);
    this.canvas.height = Math.round(height * sharpness);
  }

  draw({ cameras, from, to, mix, walk }: Frame) {
    const { gl, uniforms: u } = this;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(u.uView, this.size.width, this.size.height);
    gl.uniform3fv(u.uFrom, PALETTES[from]);
    gl.uniform3fv(u.uTo, PALETTES[to]);
    gl.uniform1f(u.uMix, mix);
    gl.uniform1f(u.uFromSteepness, Number(from === "steepness"));
    gl.uniform1f(u.uToSteepness, Number(to === "steepness"));

    for (const [slug, camera] of cameras) {
      const ground = this.grounds.get(slug);
      if (!ground || camera.scale < 0.05) continue;
      const { land, mesh, sun, sunlight } = ground;
      const here = walk?.slug === slug ? walk : null;
      gl.bindTexture(gl.TEXTURE_2D, sunlight);
      gl.uniform4f(u.uCamera, camera.x, camera.y, camera.scale, 0);
      gl.uniform2f(u.uTurn, Math.cos(camera.turn), Math.sin(camera.turn));
      gl.uniform1f(u.uDim, camera.dim);
      this.lightUniforms(sun);

      const place = ({ x, y }: Person): [number, number, number] => [
        x - land.columns / 2,
        (land.heightAt(x, y) - land.levels * MIDDLE) * RISE,
        y - land.rows / 2,
      ];
      // Before sunrise the guide carries a light.
      const lamp = here && sun.degrees < 1 ? place(here.group[0]) : [0, 0, 0];
      gl.uniform4f(u.uLamp, lamp[0], lamp[1] + 1.5, lamp[2], here && sun.degrees < 1 ? Math.min(1, (1 - sun.degrees) / 7) * 1.1 : 0);

      gl.uniform1f(u.uIsPerson, 0);
      gl.uniform1f(u.uDone, here ? here.step : -1);
      gl.uniform3f(u.uOrigin, land.columns / 2, 3 + land.levels * MIDDLE, land.rows / 2);
      gl.uniform3f(u.uScale, 1, RISE, 1);
      gl.uniform3f(u.uMove, 0, 0, 0);
      this.drawMesh(mesh);
      if (!here) continue;

      gl.uniform1f(u.uIsPerson, 1);
      gl.uniform3f(u.uOrigin, PERSON_ORIGIN, PERSON_ORIGIN, PERSON_ORIGIN);
      const size = here.size / 16;
      gl.uniform3f(u.uScale, size, size, size);
      for (const person of here.group) {
        gl.uniform3f(u.uMove, ...place(person));
        gl.uniform2f(u.uFacing, Math.cos(person.facing), Math.sin(person.facing));
        gl.uniform1f(u.uPersonLight, land.sunlight(land.cell(person.x, person.y), sun));
        gl.uniform3fv(u.uClothes, person.colours);
        this.drawMesh(this.person);
      }
    }
  }

  /** Warm, weak light near sunrise, and clear light later. */
  private lightUniforms({ degrees, east, north, up }: Sun) {
    const { gl, uniforms: u } = this;
    const share = (value: number) => Math.max(0, Math.min(1, value));
    const day = share((degrees + 9) / 17);
    const warm = share(degrees / 16);
    const strength = degrees > 0 ? 0.35 + 0.65 * warm : 0;
    const high = Math.max(up, 0.22);
    const length = Math.hypot(east, north, high);
    gl.uniform3f(u.uSun, east / length, high / length, -north / length);
    gl.uniform3f(u.uSunColour, 1.05 * strength, (0.62 + 0.32 * warm) * strength, (0.34 + 0.5 * warm) * strength);
    gl.uniform3f(u.uShadeColour, 0.3 + 0.12 * day, 0.24 + 0.18 * day, 0.44 + 0.03 * day);
    gl.uniform3f(u.uSkyColour, 0.1 + 0.24 * day, 0.08 + 0.26 * day, 0.22 + 0.14 * day);
  }

  private drawMesh({ shape, count }: Mesh) {
    this.gl.bindVertexArray(shape);
    this.gl.drawElements(this.gl.TRIANGLES, count, this.gl.UNSIGNED_INT, 0);
  }

  private upload({ corners, triangles }: { corners: Uint8Array; triangles: Uint32Array }): Mesh {
    const { gl } = this;
    const shape = gl.createVertexArray();
    gl.bindVertexArray(shape);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, corners, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, triangles, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.SHORT, false, 16, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribIPointer(1, 4, gl.UNSIGNED_BYTE, 16, 8);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribIPointer(2, 4, gl.UNSIGNED_BYTE, 16, 12);
    return { shape, count: triangles.length };
  }
}
