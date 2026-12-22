import { useEffect, useRef, type KeyboardEvent, type MouseEvent } from 'react';
import {
  blendViews,
  centerFor,
  closeView,
  drawIsland,
  ISLAND_CENTER,
  positionAt,
  wholeView,
  type Point,
  type View,
} from './draw.ts';
import { creatureTowards, nearestCreature, type Direction } from './find.ts';
import type { Trait } from './traits.ts';
import { useCanvasSize } from './use-canvas-size.ts';
import type { WorldPlayer } from './world-player.ts';

const ZOOM_SECONDS = 0.25;
/** How quickly the view catches up with the selected creature. Higher is quicker. */
const FOLLOW_SPEED = 5;
/** How close to a creature a click or tap has to be, in CSS pixels. */
const CLICK_REACH = 24;
/** Just after the start of a season, when newborns and food have fully appeared. */
const STILL_AT = 0.05;

const DIRECTIONS: Readonly<Record<string, Direction>> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
};

interface Props {
  readonly player: WorldPlayer;
  readonly playing: boolean;
  readonly shown: readonly Trait[];
  readonly whole: boolean;
  /** Changes whenever the player shows another season. */
  readonly season: number;
  readonly selected: number | null;
  readonly label: string;
  /** Shows one still picture per season. */
  readonly still: boolean;
  readonly onSelect: (id: number | null) => void;
  /** The user wants to read about the selected creature. */
  readonly onOpen: () => void;
}

export function IslandCanvas(props: Props) {
  const { player, playing, shown, whole, season, selected, label, still, onSelect, onOpen } = props;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const zoomRef = useRef(whole ? 1 : 0);
  const centerRef = useRef<Point>(ISLAND_CENTER);
  const viewRef = useRef<View | null>(null);
  const size = useCanvasSize(canvasRef);

  useEffect(() => {
    const context = canvasRef.current?.getContext('2d');
    if (!context || !size) return;
    const wide = wholeView(size.width, size.height);
    const zoomTarget = whole ? 1 : 0;
    let request = 0;
    let previous: number | null = null;

    const frame = (now: number) => {
      const seconds = previous === null ? 0 : Math.min(0.1, (now - previous) / 1000);
      previous = now;
      const progress = still ? STILL_AT : player.progress;

      const zoomStep = still ? 1 : seconds / ZOOM_SECONDS;
      const zoom = zoomRef.current;
      zoomRef.current =
        zoomTarget > zoom ? Math.min(zoomTarget, zoom + zoomStep) : Math.max(zoomTarget, zoom - zoomStep);

      let close = closeView(size.width, size.height, centerRef.current);
      const position = selected === null ? null : positionAt(player.film, player.placeOf(selected), progress);
      let following = false;
      if (position) {
        const target = centerFor(close, position);
        const amount = still ? 1 : Math.min(1, seconds * FOLLOW_SPEED);
        close = closeView(size.width, size.height, {
          x: close.centerX + (target.x - close.centerX) * amount,
          y: close.centerY + (target.y - close.centerY) * amount,
        });
        const goal = closeView(size.width, size.height, target);
        following = Math.hypot(goal.centerX - close.centerX, goal.centerY - close.centerY) > 0.5;
      }
      centerRef.current = { x: close.centerX, y: close.centerY };

      const view = blendViews(close, wide, zoomRef.current);
      viewRef.current = view;
      drawIsland(context, { film: player.film, progress, shown, selected, view, density: size.density });
      if (playing || following || zoomRef.current !== zoomTarget) request = requestAnimationFrame(frame);
    };
    request = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(request);
  }, [player, playing, shown, whole, season, selected, still, size]);

  const progress = () => (still ? STILL_AT : player.progress);

  const onClick = (event: MouseEvent<HTMLCanvasElement>) => {
    const view = viewRef.current;
    if (!view) return;
    const box = event.currentTarget.getBoundingClientRect();
    const point = {
      x: view.centerX + (event.clientX - box.left - view.width / 2) / view.pixelsPerUnit,
      y: view.centerY + (event.clientY - box.top - view.height / 2) / view.pixelsPerUnit,
    };
    onSelect(nearestCreature(player.film, progress(), point, CLICK_REACH / view.pixelsPerUnit));
  };

  const onKeyDown = (event: KeyboardEvent<HTMLCanvasElement>) => {
    const direction = DIRECTIONS[event.key];
    if (direction) {
      event.preventDefault();
      const { film } = player;
      const position = selected === null ? null : positionAt(film, player.placeOf(selected), progress());
      const next =
        selected !== null && position
          ? creatureTowards(film, progress(), position, direction, selected)
          : nearestCreature(film, progress(), centerRef.current);
      if (next !== null) onSelect(next);
    } else if (event.key === 'Enter' && selected !== null) {
      onOpen();
    } else if (event.key === 'Escape') {
      onSelect(null);
    }
  };

  return (
    <canvas
      ref={canvasRef}
      // Not an image, because it responds to keys.
      role="application"
      aria-label={label}
      tabIndex={0}
      onClick={onClick}
      onKeyDown={onKeyDown}
      className="absolute inset-0 h-full w-full cursor-pointer bg-field -outline-offset-4 focus-visible:outline-field-text"
    />
  );
}
