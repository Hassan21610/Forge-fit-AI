export type BicepCurlPenalty =
  | "elbowDrift"
  | "shoulderDelta"
  | "isTop"
  | "isBottom"
  | "velocity";

export type SquatPenalty = "depth" | "torsoLean" | "kneeForwardDrift" | "stability" | "hipAngle";

export type FormPenalty = BicepCurlPenalty | SquatPenalty;

export type BicepCurlScoreInput = {
  elbowAngle: number;
  shoulderDelta: number;
  elbowDrift: number;
  velocity: number;
  isTop: boolean;
  isBottom: boolean;
};

export type BicepCurlScoreResult = {
  penalties: BicepCurlPenalty[];
  score: number;
};

export type SquatScoreInput = {
  depthReached: boolean;
  hipAngle: number;
  kneeAngle: number;
  kneeForwardDrift: number;
  stability: number;
  torsoLean: number;
};

export type SquatScoreResult = {
  penalties: SquatPenalty[];
  score: number;
};

function clampScore(score: number) {
  return Math.max(0, Math.min(100, Math.round(score)));
}

export function calculateBicepCurlScore({
  elbowDrift,
  isBottom,
  isTop,
  shoulderDelta,
  velocity,
}: BicepCurlScoreInput): BicepCurlScoreResult {
  let score = 100;
  const penalties: BicepCurlPenalty[] = [];

  if (elbowDrift > 0.16) {
    score -= 15;
    penalties.push("elbowDrift");
  }

  if (shoulderDelta > 0.035) {
    score -= 15;
    penalties.push("shoulderDelta");
  }

  if (!isTop) {
    score -= 10;
    penalties.push("isTop");
  }

  if (!isBottom) {
    score -= 10;
    penalties.push("isBottom");
  }

  if (velocity > 0.18) {
    score -= 5;
    penalties.push("velocity");
  }

  return {
    penalties,
    score: clampScore(score),
  };
}

export function calculateSquatScore({
  depthReached,
  hipAngle,
  kneeForwardDrift,
  stability,
  torsoLean,
}: SquatScoreInput): SquatScoreResult {
  let score = 100;
  const penalties: SquatPenalty[] = [];

  if (!depthReached) {
    score -= 20;
    penalties.push("depth");
  }

  if (Math.abs(torsoLean) > 0.12) {
    score -= 15;
    penalties.push("torsoLean");
  }

  if (kneeForwardDrift > 0.13) {
    score -= 15;
    penalties.push("kneeForwardDrift");
  }

  if (stability > 0.045) {
    score -= 10;
    penalties.push("stability");
  }

  if (hipAngle > 165) {
    score -= 10;
    penalties.push("hipAngle");
  }

  return {
    penalties,
    score: clampScore(score),
  };
}
