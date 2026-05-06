import type { FeedbackTone } from "@/hooks/usePoseDetection";
import { calculateBicepCurlScore, calculateSquatScore, type FormPenalty } from "./formScore";
import { calculateAngle, hasVisibleLandmarks, type PosePoint } from "./poseUtils";

export type FeedbackPriority = 1 | 2 | 3 | 4;

export type TrainerFeedback = {
  formScore: number;
  message: string;
  penalties: FormPenalty[];
  priority: FeedbackPriority;
  tone: FeedbackTone;
};

export type ShoulderCenter = {
  x: number;
  y: number;
};

export type HipCenter = {
  x: number;
  y: number;
};

export function getShoulderCenter(landmarks: PosePoint[]): ShoulderCenter | null {
  if (!hasVisibleLandmarks(landmarks, [11, 12], 0.35)) {
    return null;
  }

  return {
    x: (landmarks[11].x + landmarks[12].x) / 2,
    y: (landmarks[11].y + landmarks[12].y) / 2,
  };
}

export function getShoulderMovement(current: ShoulderCenter | null, previous: ShoulderCenter | null) {
  if (!current || !previous) {
    return 0;
  }

  return Math.hypot(current.x - previous.x, current.y - previous.y);
}

export function getHipCenter(landmarks: PosePoint[]): HipCenter | null {
  if (!hasVisibleLandmarks(landmarks, [23, 24], 0.35)) {
    return null;
  }

  return {
    x: (landmarks[23].x + landmarks[24].x) / 2,
    y: (landmarks[23].y + landmarks[24].y) / 2,
  };
}

export function getCenterMovement<T extends { x: number; y: number }>(current: T | null, previous: T | null) {
  if (!current || !previous) {
    return 0;
  }

  return Math.hypot(current.x - previous.x, current.y - previous.y);
}

function getAverageElbowForwardDrift(landmarks: PosePoint[]) {
  const drifts: number[] = [];

  if (hasVisibleLandmarks(landmarks, [11, 13], 0.35)) {
    drifts.push(Math.abs(landmarks[13].x - landmarks[11].x));
  }

  if (hasVisibleLandmarks(landmarks, [12, 14], 0.35)) {
    drifts.push(Math.abs(landmarks[14].x - landmarks[12].x));
  }

  if (!drifts.length) {
    return 0;
  }

  return drifts.reduce((total, drift) => total + drift, 0) / drifts.length;
}

function getAverageCurlAngle(landmarks: PosePoint[]) {
  const angles: number[] = [];

  if (hasVisibleLandmarks(landmarks, [11, 13, 15], 0.35)) {
    angles.push(calculateAngle(landmarks[11], landmarks[13], landmarks[15]));
  }

  if (hasVisibleLandmarks(landmarks, [12, 14, 16], 0.35)) {
    angles.push(calculateAngle(landmarks[12], landmarks[14], landmarks[16]));
  }

  if (!angles.length) {
    return null;
  }

  return angles.reduce((total, angle) => total + angle, 0) / angles.length;
}

function getAverageHipAngle(landmarks: PosePoint[]) {
  const angles: number[] = [];

  if (hasVisibleLandmarks(landmarks, [11, 23, 25], 0.35)) {
    angles.push(calculateAngle(landmarks[11], landmarks[23], landmarks[25]));
  }

  if (hasVisibleLandmarks(landmarks, [12, 24, 26], 0.35)) {
    angles.push(calculateAngle(landmarks[12], landmarks[24], landmarks[26]));
  }

  if (!angles.length) {
    return null;
  }

  return angles.reduce((total, angle) => total + angle, 0) / angles.length;
}

function getAverageKneeForwardDrift(landmarks: PosePoint[]) {
  const offsets: number[] = [];

  if (hasVisibleLandmarks(landmarks, [25, 27], 0.35)) {
    offsets.push(Math.abs(landmarks[25].x - landmarks[27].x));
  }

  if (hasVisibleLandmarks(landmarks, [26, 28], 0.35)) {
    offsets.push(Math.abs(landmarks[26].x - landmarks[28].x));
  }

  if (!offsets.length) {
    return 0;
  }

  return offsets.reduce((total, offset) => total + offset, 0) / offsets.length;
}

function getSquatTorsoLean(landmarks: PosePoint[]) {
  if (!hasVisibleLandmarks(landmarks, [11, 12, 23, 24], 0.35)) {
    return 0;
  }

  const shoulderCenterX = (landmarks[11].x + landmarks[12].x) / 2;
  const hipCenterX = (landmarks[23].x + landmarks[24].x) / 2;

  return shoulderCenterX - hipCenterX;
}

export function evaluateBicepCurlFeedback({
  elbowAngle,
  landmarks,
  previousElbowAngle,
  previousShoulderCenter,
  stage,
}: {
  elbowAngle: number;
  landmarks: PosePoint[];
  previousElbowAngle: number | null;
  previousShoulderCenter: ShoulderCenter | null;
  stage: "up" | "down";
}): { feedback: TrainerFeedback; shoulderCenter: ShoulderCenter | null } {
  const shoulderCenter = getShoulderCenter(landmarks);
  const shoulderDelta = getShoulderMovement(shoulderCenter, previousShoulderCenter);
  const elbowDrift = getAverageElbowForwardDrift(landmarks);
  const curlAngle = getAverageCurlAngle(landmarks) ?? elbowAngle;
  const velocity = previousElbowAngle === null ? 0 : Math.abs(curlAngle - previousElbowAngle) / 180;
  const isTop = stage === "up" || curlAngle <= 70;
  const isBottom = stage === "down" || curlAngle >= 150;
  const scoreResult = calculateBicepCurlScore({
    elbowAngle: curlAngle,
    elbowDrift,
    isBottom,
    isTop,
    shoulderDelta,
    velocity,
  });

  const makeFeedback = (
    message: string,
    tone: FeedbackTone,
    priority: FeedbackPriority,
  ): { feedback: TrainerFeedback; shoulderCenter: ShoulderCenter | null } => ({
    feedback: {
      formScore: scoreResult.score,
      message,
      penalties: scoreResult.penalties,
      priority,
      tone,
    },
    shoulderCenter,
  });

  if (scoreResult.penalties.includes("shoulderDelta")) {
    return makeFeedback("Stabilize your shoulder", "warning", 4);
  }

  if (scoreResult.penalties.includes("elbowDrift")) {
    return makeFeedback("Keep your elbow close to your body", "warning", 4);
  }

  if (scoreResult.penalties.includes("isTop")) {
    return makeFeedback("Curl higher", "warning", 3);
  }

  if (scoreResult.penalties.includes("isBottom")) {
    return makeFeedback("Fully extend at the bottom", "warning", 3);
  }

  if (scoreResult.penalties.includes("velocity")) {
    return makeFeedback("Control the movement", "warning", 2);
  }

  return makeFeedback("Excellent form", "good", 1);
}

export function evaluateSquatFeedback({
  depthReached,
  kneeAngle,
  landmarks,
  previousHipCenter,
}: {
  depthReached: boolean;
  kneeAngle: number;
  landmarks: PosePoint[];
  previousHipCenter: HipCenter | null;
}): { depthReached: boolean; feedback: TrainerFeedback; hipCenter: HipCenter | null } {
  const hipCenter = getHipCenter(landmarks);
  const hipAngle = getAverageHipAngle(landmarks) ?? 180;
  const kneeForwardDrift = getAverageKneeForwardDrift(landmarks);
  const nextDepthReached = depthReached || kneeAngle < 95;
  const scoreResult = calculateSquatScore({
    depthReached: nextDepthReached,
    hipAngle,
    kneeAngle,
    kneeForwardDrift,
    stability: getCenterMovement(hipCenter, previousHipCenter),
    torsoLean: getSquatTorsoLean(landmarks),
  });

  const makeFeedback = (
    message: string,
    tone: FeedbackTone,
    priority: FeedbackPriority,
  ): { depthReached: boolean; feedback: TrainerFeedback; hipCenter: HipCenter | null } => ({
    depthReached: nextDepthReached,
    feedback: {
      formScore: scoreResult.score,
      message,
      penalties: scoreResult.penalties,
      priority,
      tone,
    },
    hipCenter,
  });

  if (scoreResult.penalties.includes("depth")) {
    return makeFeedback("Go lower for full squat depth", "warning", 4);
  }

  if (scoreResult.penalties.includes("torsoLean")) {
    return makeFeedback("Keep your chest up", "warning", 4);
  }

  if (scoreResult.penalties.includes("kneeForwardDrift")) {
    return makeFeedback("Control knee position", "warning", 3);
  }

  if (scoreResult.penalties.includes("stability")) {
    return makeFeedback("Stabilize your stance", "warning", 3);
  }

  return makeFeedback("Strong squat form", "good", 1);
}
