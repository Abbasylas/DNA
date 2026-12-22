import { useEffect, useState, type RefObject } from 'react';

export interface CanvasSize {
  readonly width: number;
  readonly height: number;
  /** Device pixels per CSS pixel. */
  readonly density: number;
}

/** Keeps the pixels of a canvas equal to its size on screen, so that drawings stay sharp. */
export function useCanvasSize(canvasRef: RefObject<HTMLCanvasElement | null>): CanvasSize | null {
  const [size, setSize] = useState<CanvasSize | null>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const observer = new ResizeObserver(() => {
      // Beyond 2, extra sharpness is invisible here but costs drawing time.
      const density = Math.min(2, window.devicePixelRatio || 1);
      const { clientWidth: width, clientHeight: height } = canvas;
      canvas.width = Math.round(width * density);
      canvas.height = Math.round(height * density);
      setSize({ width, height, density });
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [canvasRef]);
  return size;
}
