"use client";

import { RefObject } from "react";
import { PoseCanvas } from "./PoseCanvas";

type CameraFeedProps = {
  cameraError: string;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  enabled: boolean;
  isCameraReady: boolean;
  isModelLoading: boolean;
  onEnableCamera: () => void;
  poseHint: string;
  poseDetected: boolean;
  selectedExercise: string;
  videoRef: RefObject<HTMLVideoElement | null>;
};

export function CameraFeed({
  cameraError,
  canvasRef,
  enabled,
  isCameraReady,
  isModelLoading,
  onEnableCamera,
  poseHint,
  poseDetected,
  selectedExercise,
  videoRef,
}: CameraFeedProps) {
  return (
    <section className="workout-camera-shell relative min-h-[520px] overflow-hidden rounded-[2rem] border border-white/10 bg-black shadow-panel lg:min-h-[calc(100vh-9rem)]">
      <video
        ref={videoRef}
        className="h-full min-h-[520px] w-full scale-x-[-1] object-contain opacity-90 lg:min-h-[calc(100vh-9rem)]"
        muted
        playsInline
      />
      <PoseCanvas canvasRef={canvasRef} />

      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(255,106,0,0.16),transparent_28%),linear-gradient(180deg,rgba(0,0,0,0.1),rgba(0,0,0,0.48))]" />

      <div className="absolute left-5 top-5 flex flex-wrap items-center gap-3">
        <span
          className={`rounded-full border px-3 py-1 text-xs font-black ${
            poseDetected
              ? "border-orange-300/30 bg-orange-500/15 text-orange-100"
              : "border-white/10 bg-black/50 text-white/58"
          }`}
        >
          {poseDetected ? "Pose locked" : "Need full body"}
        </span>
        <span className="rounded-full border border-white/10 bg-black/50 px-3 py-1 text-xs font-bold text-white/58">
          Mirrored webcam
        </span>
      </div>

      <div className="absolute bottom-5 left-5 max-w-xl rounded-3xl border border-white/10 bg-black/65 p-4 backdrop-blur-xl">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-orange-500 px-3 py-1 text-xs font-black text-black">{selectedExercise}</span>
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-white/38">Setup guide</span>
        </div>
        <p className="mt-3 text-sm font-semibold leading-6 text-white/72">{poseHint}</p>
      </div>

      {!enabled && (
        <div className="absolute inset-0 grid place-items-center bg-black/72 px-6 backdrop-blur-sm">
          <div className="max-w-md text-center">
            <p className="text-sm font-bold uppercase tracking-[0.24em] text-orange-300/80">AI camera</p>
            <h1 className="mt-4 text-4xl font-black text-white">Enable webcam to start tracking.</h1>
            <p className="mt-4 text-white/58">
              ForgeFit uses your camera locally in the browser to detect pose landmarks and count reps.
            </p>
            <button
              className="start-session-button mt-7 rounded-full bg-gradient-to-r from-orange-500 to-orange-300 px-6 py-4 font-black text-black shadow-orange"
              onClick={onEnableCamera}
            >
              Enable Camera
            </button>
          </div>
        </div>
      )}

      {enabled && (isModelLoading || !isCameraReady) && !cameraError && (
        <div className="absolute inset-0 grid place-items-center bg-black/55 px-6 backdrop-blur-sm">
          <div className="text-center">
            <div className="mx-auto h-12 w-12 rounded-full border-2 border-orange-300/20 border-t-orange-400 animate-spin" />
            <p className="mt-4 text-sm font-bold uppercase tracking-[0.2em] text-orange-200">Loading pose model</p>
            <p className="mt-2 text-sm text-white/46">Initializing camera and AI trainer.</p>
          </div>
        </div>
      )}

      {enabled && isCameraReady && !poseDetected && !cameraError && (
        <div className="absolute right-5 top-5 max-w-xs rounded-3xl border border-orange-300/25 bg-black/70 p-4 text-sm font-bold text-orange-100 backdrop-blur-xl">
          No pose detected. Step into frame and keep the required joints visible.
        </div>
      )}

      {cameraError && (
        <div className="absolute inset-x-5 bottom-5 rounded-3xl border border-red-400/30 bg-red-500/10 p-4 text-sm font-bold text-red-200 backdrop-blur-xl">
          {cameraError}
        </div>
      )}
    </section>
  );
}
