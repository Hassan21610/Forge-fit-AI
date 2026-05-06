"use client";

import { RefObject } from "react";

type PoseCanvasProps = {
  canvasRef: RefObject<HTMLCanvasElement | null>;
};

export function PoseCanvas({ canvasRef }: PoseCanvasProps) {
  return <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" />;
}
