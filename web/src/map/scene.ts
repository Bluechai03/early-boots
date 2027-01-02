import type { Outfit } from "@/lib/outfits";
import { type Step, stepAt, type Terrain } from "@/lib/route";
import { groupOnRoute, storyGroup, type Walker } from "./group";
import { Land } from "./land";
import { type Camera, type MapColours, type Person, project, Renderer } from "./renderer";
import type { Sun } from "./sun";

type MappedHike = { slug: string; terrain: Terrain; steps: Step[] };

/** All the maps next to each other, with one of them picked out, or one hike with its group. */
export type View =
  | { kind: "story"; hike: MappedHike; sun: Sun; walkers: [Walker, ...Walker[]]; bottomInset: number }
  | { kind: "all"; hikes: (MappedHike & { sun: Sun })[]; picked: string | null }
  | { kind: "one"; hike: MappedHike; sun: Sun; step: number; close: boolean; outfits: Outfit[] };

/** Where things ended up on the screen, for the labels on top of the maps. */
export type Drawn = {
  width: number;
  height: number;
  wide: boolean;
  camera: (slug: string) => (Camera & { span: number }) | null;
  /** A place on the open map, to pixels. */
  spot: (x: number, y: number) => [number, number];
  group: [number, number][];
};

type Stage = {
  /** The box the maps are drawn in. */
  host: HTMLElement;
  onDraw: (drawn: Drawn) => void;
  onTapHike?: (slug: string) => void;
  onTapRoute?: (step: number) => void;
  onNo3D: () => void;
};

const QUARTER = Math.PI / 4;
/** Up to four maps, as shares of the box: across, down and width. */
const PLACES = {
  wide: [[0.52, 0.25, 0.3], [0.83, 0.3, 0.27], [0.52, 0.7, 0.3], [0.83, 0.77, 0.27]],
  narrow: [[0.28, 0.22, 0.52], [0.74, 0.35, 0.48], [0.28, 0.61, 0.52], [0.74, 0.8, 0.46]],
};
export const MOST_MAPS = PLACES.wide.length;

const gone = (camera: Camera | undefined, x: number, y: number): Camera => ({ x, y, turn: QUARTER, ...camera, scale: 0, dim: 0 });

/**
 * The maps of the whole website. There is one canvas, and each page takes it over when it opens.
 * That way a map can grow from its place on the homepage into its own page. Nothing is drawn while
 * nothing changes.
 */
class Scene {
  private canvas = document.createElement("canvas");
  private renderer: Renderer | null = null;
  private started = false;
  private lands = new Map<string, Land>();
  private cameras = new Map<string, Camera>();
  private turns = new Map<string, number>();
  /** How high the sun was when each map was last lit. */
  private lit = new Map<string, number>();
  private view: View | null = null;
  private stage: Stage | null = null;
  private colours: { from: MapColours; to: MapColours; mix: number } = { from: "height", to: "height", mix: 1 };
  private size = { width: 0, height: 0, wide: false };
  private moving = 0;
  private asked = 0;
  private building = 0;
  private drag: { x: number; y: number; slug: string | null; turn: number; moved: boolean } | null = null;
  private watcher = new ResizeObserver(() => {
    if (this.measure()) this.glide(0);
  });

  constructor() {
    const { canvas } = this;
    canvas.setAttribute("aria-hidden", "true");
    canvas.addEventListener("pointerdown", this.press);
    canvas.addEventListener("pointermove", this.pull);
    canvas.addEventListener("pointerup", this.release);
    canvas.addEventListener("pointercancel", () => (this.drag = null));
    canvas.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      this.renderer = null;
    });
    canvas.addEventListener("webglcontextrestored", () => {
      this.renderer = Renderer.start(canvas);
      if (this.size.width) this.renderer?.resize(this.size.width, this.size.height);
      this.build();
    });
  }

  /** Moves the maps to a page. Returns what to do when the page closes. */
  open(stage: Stage, view: View, colours: MapColours) {
    this.stage = stage;
    this.view = view;
    this.colours = { from: colours, to: colours, mix: 1 };
    stage.host.append(this.canvas);
    this.measure();
    this.watcher.observe(stage.host);
    this.glide();
    // The page's words come first. Then each map is made on its own, so the page never freezes.
    const start = requestAnimationFrame(() => setTimeout(() => this.start()));
    return () => {
      cancelAnimationFrame(start);
      this.watcher.unobserve(stage.host);
      if (this.stage !== stage) return;
      cancelAnimationFrame(this.moving);
      this.moving = 0;
      this.stage = null;
    };
  }

  /** Shows a change. With a time, the maps glide to their new places. */
  show(view: View, glide = false) {
    this.view = view;
    if (glide) this.glide(400);
    else this.redraw();
    this.build();
  }

  colour(to: MapColours) {
    if (to === this.colours.to) return;
    this.colours = { from: this.colours.to, to, mix: 0 };
    this.glide(400);
  }

  turn(direction: 1 | -1) {
    for (const { slug } of this.shown()) this.turns.set(slug, this.turnOf(slug) + direction * QUARTER);
    this.glide(350);
  }

  private start() {
    if (!this.started) {
      this.started = true;
      this.renderer = Renderer.start(this.canvas);
      if (this.size.width) this.renderer?.resize(this.size.width, this.size.height);
    }
    if (!this.renderer) return this.stage?.onNo3D();
    this.build();
  }

  private shown(): MappedHike[] {
    if (!this.view) return [];
    return this.view.kind === "all" ? this.view.hikes : [this.view.hike];
  }

  private sunOver(slug: string) {
    if (this.view && this.view.kind !== "all") return this.view.sun;
    return this.view?.hikes.find((hike) => hike.slug === slug)?.sun;
  }

  private land({ slug, terrain, steps }: MappedHike) {
    let land = this.lands.get(slug);
    // A new terrain means someone published a change in Strapi.
    if (!land || (land.terrain !== terrain && land.terrain.heights !== terrain.heights)) {
      land = new Land(terrain, steps);
      this.lands.set(slug, land);
    }
    return land;
  }

  /** Makes the next map that isn't ready, then waits a moment. */
  private build() {
    clearTimeout(this.building);
    const next = this.shown().find((hike) => this.renderer && !this.renderer.has(hike.slug, this.land(hike)));
    if (!next || !this.renderer) return;
    const sun = this.sunOver(next.slug)!;
    this.renderer.add(next.slug, this.land(next), sun);
    this.lit.set(next.slug, sun.degrees);
    this.redraw();
    this.building = window.setTimeout(() => this.build());
  }

  private measure() {
    const { host } = this.stage!;
    const [width, height] = [host.clientWidth, host.clientHeight];
    if (!width || (width === this.size.width && height === this.size.height)) return false;
    this.size = { width, height, wide: matchMedia("(min-width: 900px)").matches };
    this.renderer?.resize(width, height);
    return true;
  }

  private turnOf = (slug: string) => this.turns.get(slug) ?? QUARTER;

  /** Where every map belongs now. Maps that aren't on this page shrink away. */
  private places(storyTurn?: number) {
    const { width, height, wide } = this.size;
    const places = new Map<string, Camera>();
    for (const [slug, camera] of this.cameras) places.set(slug, gone(camera, width / 2, height / 2));

    if (this.view?.kind === "all") {
      const { picked, hikes } = this.view;
      hikes.slice(0, MOST_MAPS).forEach((hike, index) => {
        const [across, down, share] = PLACES[wide ? "wide" : "narrow"][index];
        const size = Math.min(share * width, height * (wide ? 0.52 : 0.4)) / this.land(hike).span;
        const faded = picked !== null && picked !== hike.slug;
        places.set(hike.slug, {
          x: across * width,
          y: down * height,
          scale: size * (faded ? 0.84 : picked ? 1.16 : 1),
          turn: this.turnOf(hike.slug),
          dim: faded ? 0.75 : 0,
        });
      });
    } else if (this.view?.kind === "story") {
      const { hike, walkers, bottomInset } = this.view;
      const land = this.land(hike);
      const camera = { x: 0, y: 0, turn: storyTurn ?? this.turnOf(hike.slug), scale: 1, dim: 0 };
      // Measure in projected blocks so turning the map also refits the group.
      const points = storyGroup(hike.steps, walkers).map(({ x, y }) => project(land, camera, x, y));
      const xs = points.map(([x]) => x);
      const ys = points.map(([, y]) => y);
      const left = Math.min(...xs) - 2;
      const right = Math.max(...xs) + 2;
      const top = Math.min(...ys) - 4;
      const bottom = Math.max(...ys) + 2;
      const available = Math.max(1, height - bottomInset);
      camera.scale = Math.min(width / (right - left), available / (bottom - top), 22);
      camera.x = (width - (left + right) * camera.scale) / 2;
      camera.y = (available - (top + bottom) * camera.scale) / 2;
      places.set(hike.slug, camera);
    } else if (this.view) {
      const { hike, step, close } = this.view;
      const land = this.land(hike);
      const size = (wide ? Math.min(width * 0.56, height * 1.18) : width * 0.97) / land.span;
      const camera: Camera = {
        x: width * (wide ? 0.67 : 0.5),
        y: height * (wide ? 0.41 : 0.56),
        scale: size * (close ? (wide ? 2.6 : 3) : 1),
        turn: this.turnOf(hike.slug),
        dim: 0,
      };
      if (close) {
        // Keeps the guide in the middle.
        const [x, y] = project(land, camera, ...(stepAt(hike.steps, step).slice(0, 2) as [number, number]));
        camera.x += camera.x - x;
        camera.y += camera.y - y;
      }
      places.set(hike.slug, camera);
    }
    return places;
  }

  private redraw() {
    this.asked ||= requestAnimationFrame(() => {
      this.asked = 0;
      if (!this.stage) return;
      if (!this.moving) this.cameras = this.places();
      this.draw();
    });
  }

  private glide(time = 650) {
    const [from, to] = [this.cameras, this.places()];
    const changing = this.colours.mix < 1;
    cancelAnimationFrame(this.moving);
    if (from.size === 0 || matchMedia("(prefers-reduced-motion: reduce)").matches) time = 0;
    const start = performance.now();
    const frame = (now: number) => {
      const share = time ? Math.min(1, Math.max(0, now - start) / time) : 1;
      const eased = 1 - (1 - share) ** 3;
      this.cameras = new Map(
        [...to].map(([slug, end]) => {
          const begin = from.get(slug) ?? gone(end, end.x, end.y);
          const part = (name: keyof Camera) => begin[name] + (end[name] - begin[name]) * eased;
          return [slug, { x: part("x"), y: part("y"), scale: part("scale"), turn: part("turn"), dim: part("dim") }];
        }),
      );
      if (this.view?.kind === "story") {
        // A straight line between camera centres can lose the group halfway through a turn.
        const slug = this.view.hike.slug;
        this.cameras = this.places(this.cameras.get(slug)?.turn);
      }
      if (changing) this.colours.mix = eased;
      this.moving = share < 1 ? requestAnimationFrame(frame) : 0;
      this.draw();
    };
    frame(start);
  }

  private draw() {
    const { view, stage, cameras, size } = this;
    if (!view || !stage) return;
    let group: Person[] = [];
    if (view.kind === "one") group = groupOnRoute(view.hike.steps, view.step, view.outfits, view.close ? 1.1 : 1.9);
    if (view.kind === "story") group = storyGroup(view.hike.steps, view.walkers);
    for (const { slug } of this.shown()) {
      // The light changes slowly, so small moves along the route keep the same shadows.
      const sun = this.sunOver(slug)!;
      if (!this.renderer || Math.abs((this.lit.get(slug) ?? sun.degrees) - sun.degrees) < 0.2) continue;
      this.lit.set(slug, sun.degrees);
      this.renderer.light(slug, sun);
    }
    this.renderer?.draw({
      cameras,
      ...this.colours,
      walk: view.kind === "all" ? null : {
        slug: view.hike.slug,
        step: view.kind === "story" ? view.walkers[0].step : view.step,
        size: view.kind === "story" || view.close ? 0.65 : 1.05,
        group,
      },
    });

    const spot = (x: number, y: number): [number, number] => {
      if (view.kind === "all") return [0, 0];
      return project(this.land(view.hike), cameras.get(view.hike.slug)!, x, y);
    };
    stage.onDraw({
      ...size,
      spot,
      group: group.map(({ x, y }) => spot(x, y)),
      camera: (slug) => {
        const [camera, land] = [cameras.get(slug), this.lands.get(slug)];
        return camera && land ? { ...camera, span: land.span } : null;
      },
    });
  }

  private hikeAt(x: number, y: number) {
    if (this.view && this.view.kind !== "all") return this.view.hike.slug;
    const hit = this.shown().find((hike) => {
      const camera = this.cameras.get(hike.slug);
      if (!camera) return false;
      const reach = (this.land(hike).span * camera.scale) / 2;
      return Math.abs(x - camera.x) / reach + Math.abs(y - camera.y) / (reach * 0.75) < 1.05;
    });
    return hit?.slug ?? null;
  }

  private press = (event: PointerEvent) => {
    const slug = this.hikeAt(event.offsetX, event.offsetY);
    this.drag = { x: event.clientX, y: event.clientY, slug, turn: slug ? this.turnOf(slug) : 0, moved: false };
    this.canvas.setPointerCapture(event.pointerId);
  };

  private pull = (event: PointerEvent) => {
    const { drag } = this;
    if (!drag) return;
    const across = event.clientX - drag.x;
    if (Math.abs(across) > 6) drag.moved = true;
    if (!drag.moved || !drag.slug) return;
    this.turns.set(drag.slug, drag.turn - across * 0.008);
    cancelAnimationFrame(this.moving);
    this.moving = 0;
    this.colours.mix = 1;
    this.redraw();
  };

  private release = (event: PointerEvent) => {
    const { drag, view, stage } = this;
    this.drag = null;
    if (!drag || drag.moved || !view || !stage) return;
    if (view.kind === "all") {
      if (drag.slug) stage.onTapHike?.(drag.slug);
      return;
    }
    if (view.kind === "story") return;
    // The nearest place on the route, if the tap was close to it.
    const land = this.land(view.hike);
    const camera = this.cameras.get(view.hike.slug)!;
    const nearest = { step: -1, away: 45 };
    view.hike.steps.forEach(([x, y], step) => {
      const [left, top] = project(land, camera, x, y);
      const away = Math.hypot(left - event.offsetX, top - event.offsetY);
      if (away < nearest.away) Object.assign(nearest, { step, away });
    });
    if (nearest.step >= 0) stage.onTapRoute?.(nearest.step);
  };
}

let scene: Scene | null = null;

/** The one scene of the website. It only exists in the browser. */
export const theScene = () => (scene ??= new Scene());
