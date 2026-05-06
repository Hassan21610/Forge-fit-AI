import type { NormalizedLandmark } from "@mediapipe/tasks-vision";

export type PosePoint = Pick<NormalizedLandmark, "x" | "y" | "z" | "visibility">;

export const POSE_CONNECTIONS: Array<[number, number]> = [
  [11, 12],
  [11, 13],
  [13, 15],
  [12, 14],
  [14, 16],
  [11, 23],
  [12, 24],
  [23, 24],
  [23, 25],
  [25, 27],
  [24, 26],
  [26, 28],
  [27, 31],
  [28, 32],
];

export function calculateAngle(a: PosePoint, b: PosePoint, c: PosePoint) {
  const radians = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x);
  let angle = Math.abs((radians * 180) / Math.PI);

  if (angle > 180) {
    angle = 360 - angle;
  }

  return angle;
}

export function hasVisibleLandmarks(landmarks: PosePoint[], indexes: number[], minVisibility = 0.45) {
  return indexes.every((index) => {
    const landmark = landmarks[index];
    return landmark && (landmark.visibility ?? 1) >= minVisibility;
  });
}

export function getAverageKneeAngle(landmarks: PosePoint[]) {
  const leftVisible = hasVisibleLandmarks(landmarks, [23, 25, 27]);
  const rightVisible = hasVisibleLandmarks(landmarks, [24, 26, 28]);
  const angles: number[] = [];

  if (leftVisible) {
    angles.push(calculateAngle(landmarks[23], landmarks[25], landmarks[27]));
  }

  if (rightVisible) {
    angles.push(calculateAngle(landmarks[24], landmarks[26], landmarks[28]));
  }

  if (!angles.length) {
    return null;
  }

  return angles.reduce((total, angle) => total + angle, 0) / angles.length;
}

export function getAverageElbowAngle(landmarks: PosePoint[]) {
  const leftVisible = hasVisibleLandmarks(landmarks, [11, 13, 15]);
  const rightVisible = hasVisibleLandmarks(landmarks, [12, 14, 16]);
  const angles: number[] = [];

  if (leftVisible) {
    angles.push(calculateAngle(landmarks[11], landmarks[13], landmarks[15]));
  }

  if (rightVisible) {
    angles.push(calculateAngle(landmarks[12], landmarks[14], landmarks[16]));
  }

  if (!angles.length) {
    return null;
  }

  return angles.reduce((total, angle) => total + angle, 0) / angles.length;
}

export function getAverageWristAboveShoulderOffset(landmarks: PosePoint[]) {
  const leftVisible = hasVisibleLandmarks(landmarks, [11, 15]);
  const rightVisible = hasVisibleLandmarks(landmarks, [12, 16]);
  const offsets: number[] = [];

  if (leftVisible) {
    offsets.push(landmarks[11].y - landmarks[15].y);
  }

  if (rightVisible) {
    offsets.push(landmarks[12].y - landmarks[16].y);
  }

  if (!offsets.length) {
    return null;
  }

  return offsets.reduce((total, offset) => total + offset, 0) / offsets.length;
}

export function getAnkleSpread(landmarks: PosePoint[]) {
  if (!hasVisibleLandmarks(landmarks, [27, 28], 0.35)) {
    return null;
  }

  return Math.abs(landmarks[27].x - landmarks[28].x);
}

export function getTorsoLean(landmarks: PosePoint[]) {
  if (!hasVisibleLandmarks(landmarks, [11, 12, 23, 24], 0.35)) {
    return null;
  }

  const shoulderCenterX = (landmarks[11].x + landmarks[12].x) / 2;
  const hipCenterX = (landmarks[23].x + landmarks[24].x) / 2;

  return shoulderCenterX - hipCenterX;
}

export function areKneesTooFarForward(landmarks: PosePoint[]) {
  const leftVisible = hasVisibleLandmarks(landmarks, [25, 27]);
  const rightVisible = hasVisibleLandmarks(landmarks, [26, 28]);
  const offsets: number[] = [];

  if (leftVisible) {
    offsets.push(Math.abs(landmarks[25].x - landmarks[27].x));
  }

  if (rightVisible) {
    offsets.push(Math.abs(landmarks[26].x - landmarks[28].x));
  }

  if (!offsets.length) {
    return false;
  }

  const averageOffset = offsets.reduce((total, offset) => total + offset, 0) / offsets.length;
  return averageOffset > 0.13;
}
