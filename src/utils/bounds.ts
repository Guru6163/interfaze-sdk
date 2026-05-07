import type { BoundingBox } from '../types/precontext';

export function boundsToCSS(
  bounds: BoundingBox,
  imageWidth: number,
  imageHeight: number
): { top: string; left: string; width: string; height: string } {
  return {
    left: `${(bounds.top_left.x / imageWidth) * 100}%`,
    top: `${(bounds.top_left.y / imageHeight) * 100}%`,
    width: `${(bounds.width / imageWidth) * 100}%`,
    height: `${(bounds.height / imageHeight) * 100}%`
  };
}

export function boundsToCanvas(
  bounds: BoundingBox
): [number, number, number, number] {
  return [bounds.top_left.x, bounds.top_left.y, bounds.width, bounds.height];
}

export function pointInBounds(x: number, y: number, bounds: BoundingBox): boolean {
  return (
    x >= bounds.top_left.x &&
    x <= bounds.top_right.x &&
    y >= bounds.top_left.y &&
    y <= bounds.bottom_left.y
  );
}

export function boundsArea(bounds: BoundingBox): number {
  return bounds.width * bounds.height;
}

export function boundsIoU(a: BoundingBox, b: BoundingBox): number {
  const xOverlap = Math.max(
    0,
    Math.min(a.top_right.x, b.top_right.x) - Math.max(a.top_left.x, b.top_left.x)
  );
  const yOverlap = Math.max(
    0,
    Math.min(a.bottom_left.y, b.bottom_left.y) - Math.max(a.top_left.y, b.top_left.y)
  );
  const intersection = xOverlap * yOverlap;
  const union = boundsArea(a) + boundsArea(b) - intersection;
  return union === 0 ? 0 : intersection / union;
}
