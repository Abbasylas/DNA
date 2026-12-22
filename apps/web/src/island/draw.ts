import { FRAMES_PER_FILM, GENES, RULES, TICKS_PER_FRAME, type Creature, type Film } from '@organism/engine';
import { bodyFor, type Body } from './body.ts';
import type { Trait } from './traits.ts';

const FIELD = '#0e191c';
const FOOD = '#7f958c';
const EDGE = '#4f6b63';
const RING = '#e6efea';

/** Which part of the island is shown. Pixels are CSS pixels. */
export interface View {
  readonly width: number;
  readonly height: number;
  readonly centerX: number;
  readonly centerY: number;
  readonly pixelsPerUnit: number;
}

const CLOSE_PIXELS_PER_UNIT = 1.55;

export interface Point {
  readonly x: number;
  readonly y: number;
}

export const ISLAND_CENTER: Point = { x: RULES.islandWidth / 2, y: RULES.islandHeight / 2 };

/** A close view around a point. It never shows what lies beyond the island. */
export function closeView(width: number, height: number, center: Point): View {
  const pixelsPerUnit = Math.max(CLOSE_PIXELS_PER_UNIT, width / RULES.islandWidth, height / RULES.islandHeight);
  const halfWidth = width / 2 / pixelsPerUnit;
  const halfHeight = height / 2 / pixelsPerUnit;
  return {
    width,
    height,
    centerX: Math.min(RULES.islandWidth - halfWidth, Math.max(halfWidth, center.x)),
    centerY: Math.min(RULES.islandHeight - halfHeight, Math.max(halfHeight, center.y)),
    pixelsPerUnit,
  };
}

/** Moves the center of a close view just far enough to keep a creature well inside it. */
export function centerFor(view: View, creature: Point): Point {
  const slackX = (view.width / view.pixelsPerUnit) * 0.25;
  const slackY = (view.height / view.pixelsPerUnit) * 0.25;
  return {
    x: Math.min(creature.x + slackX, Math.max(creature.x - slackX, view.centerX)),
    y: Math.min(creature.y + slackY, Math.max(creature.y - slackY, view.centerY)),
  };
}

export function wholeView(width: number, height: number): View {
  return {
    width,
    height,
    centerX: ISLAND_CENTER.x,
    centerY: ISLAND_CENTER.y,
    pixelsPerUnit: Math.min(width / RULES.islandWidth, height / RULES.islandHeight),
  };
}

export function blendViews(from: View, to: View, amount: number): View {
  const blend = (a: number, b: number) => a + (b - a) * amount;
  return {
    width: to.width,
    height: to.height,
    centerX: blend(from.centerX, to.centerX),
    centerY: blend(from.centerY, to.centerY),
    pixelsPerUnit: blend(from.pixelsPerUnit, to.pixelsPerUnit),
  };
}

/** Radius in pixels of an average creature. Bodies shrink less than the island, so they stay visible. */
export function bodyRadius({ pixelsPerUnit }: View): number {
  return 6.2 * Math.min(2, Math.max(0.65, pixelsPerUnit * 1.25));
}

/** Draws a body at the origin, facing right. The key and the island both use it. */
export function drawBody(context: CanvasRenderingContext2D, body: Body, radius: number): void {
  const halfLength = body.halfLength * radius;
  const halfWidth = body.halfWidth * radius;
  const tail = body.tail * radius;
  context.strokeStyle = body.color;
  context.fillStyle = body.color;

  context.lineWidth = Math.max(0.8, radius * 0.13);
  context.beginPath();
  context.moveTo(-halfLength, 0);
  context.bezierCurveTo(
    -halfLength - tail * 0.35,
    -tail * 0.4,
    -halfLength - tail * 0.65,
    tail * 0.4,
    -halfLength - tail,
    0,
  );
  context.stroke();

  // A gap in the island's color keeps bodies apart where they overlap.
  context.beginPath();
  context.ellipse(0, 0, halfLength + 1, halfWidth + 1, 0, 0, Math.PI * 2);
  context.fillStyle = FIELD;
  context.fill();
  context.fillStyle = body.color;

  context.beginPath();
  if (body.belly < 1) {
    const outline = Math.max(1, radius * 0.16);
    context.lineWidth = outline;
    context.ellipse(0, 0, halfLength - outline / 2, halfWidth - outline / 2, 0, 0, Math.PI * 2);
    context.stroke();
    context.beginPath();
    context.ellipse(0, 0, halfLength * body.belly, halfWidth * body.belly, 0, 0, Math.PI * 2);
  } else {
    context.ellipse(0, 0, halfLength, halfWidth, 0, 0, Math.PI * 2);
  }
  context.fill();

  const eye = body.eye * radius;
  if (eye < 0.6) return;
  // Large eyes sit further back, so that they stay inside the body.
  const eyeX = Math.min(halfLength * 0.5, halfLength * 0.85 - eye);
  context.beginPath();
  context.arc(eyeX, 0, eye, 0, Math.PI * 2);
  context.fillStyle = FIELD;
  context.fill();
  if (body.belly < 1) {
    // On an empty body a dark eye would be invisible.
    context.beginPath();
    context.arc(eyeX, 0, eye * 1.5, 0, Math.PI * 2);
    context.fillStyle = body.color;
    context.fill();
    context.beginPath();
    context.arc(eyeX, 0, eye * 0.8, 0, Math.PI * 2);
    context.fillStyle = FIELD;
    context.fill();
  }
}

/** Part of a season that a birth, a new piece of food or a death takes to show. */
const APPEAR = 0.04;
const FADE = 0.06;

/** Finds two neighboring pictures of a film and how far we are between them. */
function pictureAt(progress: number): { frame: number; between: number } {
  const position = Math.min(FRAMES_PER_FILM - 1, (progress * RULES.ticksPerSeason) / TICKS_PER_FRAME);
  const frame = Math.min(FRAMES_PER_FILM - 2, Math.floor(position));
  return { frame, between: position - frame };
}

function blendAt(values: Float32Array, at: number, between: number): number {
  const from = values[at] ?? 0;
  return from + ((values[at + 1] ?? 0) - from) * between;
}

/** Where a creature is, or null once it has died. The index is its place in the film. */
export function positionAt(film: Film, index: number, progress: number): Point | null {
  const diedAt = film.diedAt[index] ?? -1;
  if (index < 0 || (diedAt !== -1 && diedAt < progress * RULES.ticksPerSeason)) return null;
  const { frame, between } = pictureAt(progress);
  const at = index * FRAMES_PER_FILM + frame;
  return { x: blendAt(film.x, at, between), y: blendAt(film.y, at, between) };
}

export interface Scene {
  readonly film: Film;
  /** How much of the season has passed, from 0 to 1. */
  readonly progress: number;
  /** The traits that bodies show. */
  readonly shown: readonly Trait[];
  /** Id of the creature with a ring around it. */
  readonly selected?: number | null;
  readonly view: View;
  /** Device pixels per CSS pixel. */
  readonly density: number;
}

export function drawIsland(context: CanvasRenderingContext2D, scene: Scene): void {
  const { film, progress, shown, selected = null, view, density } = scene;
  const { width, height, pixelsPerUnit } = view;
  const left = width / 2 - view.centerX * pixelsPerUnit;
  const top = height / 2 - view.centerY * pixelsPerUnit;
  const radius = bodyRadius(view);
  const tick = progress * RULES.ticksPerSeason;
  const appear = Math.min(1, progress / APPEAR);

  context.setTransform(density, 0, 0, density, 0, 0);
  context.globalAlpha = 1;
  context.fillStyle = FIELD;
  context.fillRect(0, 0, width, height);
  context.strokeStyle = EDGE;
  context.lineWidth = 1;
  context.strokeRect(left, top, RULES.islandWidth * pixelsPerUnit, RULES.islandHeight * pixelsPerUnit);

  context.fillStyle = FOOD;
  context.beginPath();
  const foodRadius = Math.max(1.2, radius * 0.18) * appear;
  for (let piece = 0; piece < film.foodX.length; piece++) {
    const eatenAt = film.foodEatenAt[piece] ?? -1;
    if (eatenAt !== -1 && eatenAt < tick) continue;
    const x = left + (film.foodX[piece] ?? 0) * pixelsPerUnit;
    const y = top + (film.foodY[piece] ?? 0) * pixelsPerUnit;
    if (x < -5 || y < -5 || x > width + 5 || y > height + 5) continue;
    context.moveTo(x + foodRadius, y);
    context.arc(x, y, foodRadius, 0, Math.PI * 2);
  }
  context.fill();

  const { frame, between } = pictureAt(progress);
  const margin = radius * 6;
  context.lineCap = 'round';

  film.creatures.forEach((creature, index) => {
    const diedAt = film.diedAt[index] ?? -1;
    const sinceDeath = diedAt === -1 ? -1 : (tick - diedAt) / RULES.ticksPerSeason;
    if (sinceDeath > FADE) return;

    const at = index * FRAMES_PER_FILM + frame;
    const blend = (values: Float32Array) => blendAt(values, at, between);
    const x = left + blend(film.x) * pixelsPerUnit;
    const y = top + blend(film.y) * pixelsPerUnit;
    if (x < -margin || y < -margin || x > width + margin || y > height + margin) return;

    let directionX = blend(film.directionX);
    let directionY = blend(film.directionY);
    const length = Math.hypot(directionX, directionY);
    if (length > 0.001) {
      directionX /= length;
      directionY /= length;
    } else {
      directionX = 1;
      directionY = 0;
    }

    let scale = 1;
    if (creature.bornSeason === film.season - 1 && creature.parentId !== 0) scale = 0.2 + 0.8 * appear;
    let body = bodyFor(visibleTraits(creature, blend(film.energy)), shown);
    if (sinceDeath >= 0) {
      // The dead turn hollow and sink out of sight.
      body = { ...body, belly: 0 };
      scale *= 1 - 0.4 * (sinceDeath / FADE);
      context.globalAlpha = 1 - sinceDeath / FADE;
    }
    const zoom = density * scale;
    context.setTransform(
      directionX * zoom,
      directionY * zoom,
      -directionY * zoom,
      directionX * zoom,
      x * density,
      y * density,
    );
    drawBody(context, body, radius);
    if (creature.id === selected) {
      context.beginPath();
      context.arc(0, 0, radius * 3.1, 0, Math.PI * 2);
      context.strokeStyle = RING;
      context.lineWidth = 2;
      context.stroke();
    }
    context.globalAlpha = 1;
  });
}

export function visibleTraits({ genome }: Creature, energy: number) {
  const size = genome.size / GENES.size.stepsPerUnit;
  return {
    speed: genome.speed / GENES.speed.stepsPerUnit,
    size,
    sensing: genome.sensing / GENES.sensing.stepsPerUnit,
    warmth: genome.warmth / GENES.warmth.stepsPerUnit,
    stored: Math.min(1, energy / (RULES.storage * size)),
  };
}
