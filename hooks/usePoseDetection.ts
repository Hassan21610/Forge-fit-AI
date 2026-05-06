"use client";

import { RefObject, useCallback, useEffect, useRef, useState } from "react";
import { FilesetResolver, PoseLandmarker, type NormalizedLandmark } from "@mediapipe/tasks-vision";
import {
  evaluateBicepCurlFeedback,
  evaluateSquatFeedback,
  type FeedbackPriority,
  type HipCenter,
  type ShoulderCenter,
} from "@/lib/feedbackUtils";
import {
  areKneesTooFarForward,
  getAnkleSpread,
  getAverageElbowAngle,
  getAverageKneeAngle,
  getAverageWristAboveShoulderOffset,
  getTorsoLean,
} from "@/lib/poseUtils";

type UsePoseDetectionOptions = {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  enabled: boolean;
  selectedExercise: string;
  videoRef: RefObject<HTMLVideoElement | null>;
};

export type FeedbackTone = "good" | "warning" | "neutral";

export type FeedbackItem = {
  id: string;
  message: string;
  tone: FeedbackTone;
  time: string;
};

const modelUrl =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task";
const wasmUrl = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm";

export function usePoseDetection({ canvasRef, enabled, selectedExercise, videoRef }: UsePoseDetectionOptions) {
  const poseLandmarkerRef = useRef<PoseLandmarker | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const stageRef = useRef<"up" | "down">("up");
  const repsRef = useRef(0);
  const feedbackIdRef = useRef(0);
  const formScoreRef = useRef(91);
  const currentRepScoresRef = useRef<number[]>([]);
  const lastLiveScoreUpdateRef = useRef(0);
  const lastFeedbackRef = useRef("");
  const lastFeedbackPriorityRef = useRef<FeedbackPriority>(1);
  const lastFeedbackTimeRef = useRef(0);
  const lastDetectionRunRef = useRef(0);
  const lastVideoTimeRef = useRef(-1);
  const previousElbowAngleRef = useRef<number | null>(null);
  const previousHipCenterRef = useRef<HipCenter | null>(null);
  const previousShoulderCenterRef = useRef<ShoulderCenter | null>(null);
  const squatDepthReachedRef = useRef(false);

  const [cameraError, setCameraError] = useState("");
  const [feedback, setFeedback] = useState("Enable camera to begin");
  const [feedbackTone, setFeedbackTone] = useState<FeedbackTone>("neutral");
  const [feedbackTimeline, setFeedbackTimeline] = useState<FeedbackItem[]>([]);
  const [formScore, setFormScore] = useState(91);
  const [repScores, setRepScores] = useState<number[]>([]);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [isModelLoading, setIsModelLoading] = useState(false);
  const [poseDetected, setPoseDetected] = useState(false);
  const [reps, setReps] = useState(0);
  const [stage, setStage] = useState<"up" | "down">("up");

  const resetSession = useCallback(() => {
    repsRef.current = 0;
    stageRef.current = "up";
    lastFeedbackRef.current = "";
    lastFeedbackPriorityRef.current = 1;
    lastFeedbackTimeRef.current = 0;
    lastDetectionRunRef.current = 0;
    previousElbowAngleRef.current = null;
    previousHipCenterRef.current = null;
    previousShoulderCenterRef.current = null;
    squatDepthReachedRef.current = false;
    feedbackIdRef.current = 0;
    formScoreRef.current = 91;
    currentRepScoresRef.current = [];
    lastLiveScoreUpdateRef.current = 0;
    setReps(0);
    setStage("up");
    setFormScore(91);
    setRepScores([]);
    setFeedback("Enable camera to begin");
    setFeedbackTone("neutral");
    setFeedbackTimeline([]);
  }, []);

  const recordLiveFormScore = useCallback((score: number, recordForRep = true) => {
    const now = performance.now();
    const nextScore = Math.max(0, Math.min(100, Math.round(score)));

    if (recordForRep) {
      currentRepScoresRef.current = [...currentRepScoresRef.current.slice(-59), nextScore];
    }

    if (now - lastLiveScoreUpdateRef.current < 125) {
      return;
    }

    const smoothedScore = Math.round(formScoreRef.current * 0.72 + nextScore * 0.28);
    formScoreRef.current = smoothedScore;
    lastLiveScoreUpdateRef.current = now;
    setFormScore(smoothedScore);
  }, []);

  const commitCurrentRepScore = useCallback(() => {
    const scores = currentRepScoresRef.current;
    const repScore = scores.length
      ? Math.round(scores.reduce((total, score) => total + score, 0) / scores.length)
      : formScoreRef.current;

    currentRepScoresRef.current = [];
    setRepScores((current) => [...current, repScore]);
  }, []);

  const pushFeedback = useCallback((message: string, tone: FeedbackTone, priority: FeedbackPriority = 1) => {
    const now = performance.now();
    const canOverrideThrottle = priority > lastFeedbackPriorityRef.current;

    if (now - lastFeedbackTimeRef.current < 1000 && !canOverrideThrottle) {
      return;
    }

    if (lastFeedbackRef.current === message) {
      return;
    }

    lastFeedbackTimeRef.current = now;
    lastFeedbackPriorityRef.current = priority;
    lastFeedbackRef.current = message;
    setFeedback(message);
    setFeedbackTone(tone);
    feedbackIdRef.current += 1;
    const feedbackId = `${Date.now()}-${feedbackIdRef.current}-${crypto.randomUUID()}`;
    setFeedbackTimeline((current) =>
      [
        {
          id: feedbackId,
          message,
          time: new Date().toLocaleTimeString([], { minute: "2-digit", second: "2-digit" }),
          tone,
        },
        ...current,
      ].slice(0, 5),
    );
  }, []);

  const drawPose = useCallback(
    (landmarks: NormalizedLandmark[]) => {
      const canvas = canvasRef.current;
      const video = videoRef.current;

      if (!canvas || !video) {
        return;
      }

      const context = canvas.getContext("2d");
      if (!context) {
        return;
      }

      const width = video.clientWidth;
      const height = video.clientHeight;
      const videoWidth = video.videoWidth || width;
      const videoHeight = video.videoHeight || height;
      const scale = Math.min(width / videoWidth, height / videoHeight);
      const drawWidth = videoWidth * scale;
      const drawHeight = videoHeight * scale;
      const offsetX = (width - drawWidth) / 2;
      const offsetY = (height - drawHeight) / 2;

      const toCanvasPoint = (landmark: NormalizedLandmark) => ({
        x: width - (offsetX + landmark.x * drawWidth),
        y: offsetY + landmark.y * drawHeight,
      });

      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }

      context.clearRect(0, 0, width, height);
      context.save();
      context.lineCap = "round";
      context.lineJoin = "round";

      const connections: Array<[number, number]> = [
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
      ];

      connections.forEach(([startIndex, endIndex]) => {
        const start = landmarks[startIndex];
        const end = landmarks[endIndex];

        if (!start || !end || (start.visibility ?? 1) < 0.35 || (end.visibility ?? 1) < 0.35) {
          return;
        }

        const startPoint = toCanvasPoint(start);
        const endPoint = toCanvasPoint(end);

        context.beginPath();
        context.moveTo(startPoint.x, startPoint.y);
        context.lineTo(endPoint.x, endPoint.y);
        context.strokeStyle = "rgba(255, 106, 0, 0.92)";
        context.lineWidth = 5;
        context.shadowBlur = 18;
        context.shadowColor = "rgba(255, 106, 0, 0.7)";
        context.stroke();
      });

      landmarks.forEach((landmark) => {
        if ((landmark.visibility ?? 1) < 0.35) {
          return;
        }

        const point = toCanvasPoint(landmark);

        context.beginPath();
        context.arc(point.x, point.y, 5, 0, Math.PI * 2);
        context.fillStyle = "#ffcf8a";
        context.shadowBlur = 12;
        context.shadowColor = "rgba(255, 106, 0, 0.9)";
        context.fill();
      });

      context.restore();
    },
    [canvasRef, videoRef],
  );

  const clearCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (canvas && context) {
      context.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, [canvasRef]);

  const updateSquatLogic = useCallback(
    (landmarks: NormalizedLandmark[]) => {
      const kneeAngle = getAverageKneeAngle(landmarks);

      if (!kneeAngle) {
        pushFeedback("Step back: show hips, knees, and ankles", "neutral");
        setPoseDetected(false);
        return;
      }

      setPoseDetected(true);
      const trainerResult = evaluateSquatFeedback({
        depthReached: squatDepthReachedRef.current,
        kneeAngle,
        landmarks,
        previousHipCenter: previousHipCenterRef.current,
      });
      previousHipCenterRef.current = trainerResult.hipCenter;
      squatDepthReachedRef.current = trainerResult.depthReached;
      recordLiveFormScore(trainerResult.feedback.formScore, stageRef.current === "down" || kneeAngle < 150);

      if (kneeAngle < 95) {
        if (stageRef.current !== "down") {
          stageRef.current = "down";
          setStage("down");
        }
        pushFeedback(trainerResult.feedback.message, trainerResult.feedback.tone, trainerResult.feedback.priority);
        return;
      }

      if (kneeAngle > 160 && stageRef.current === "down") {
        stageRef.current = "up";
        repsRef.current += 1;
        setStage("up");
        setReps(repsRef.current);
        commitCurrentRepScore();
        squatDepthReachedRef.current = false;
        pushFeedback("Squat counted. Strong squat form.", "good", 4);
        return;
      }

      pushFeedback(trainerResult.feedback.message, trainerResult.feedback.tone, trainerResult.feedback.priority);
    },
    [commitCurrentRepScore, pushFeedback, recordLiveFormScore],
  );

  const updateBicepCurlLogic = useCallback(
    (landmarks: NormalizedLandmark[]) => {
      const elbowAngle = getAverageElbowAngle(landmarks);

      if (!elbowAngle) {
        pushFeedback("Show shoulders, elbows, and wrists", "neutral", 3);
        setPoseDetected(false);
        return;
      }

      setPoseDetected(true);
      const trainerResult = evaluateBicepCurlFeedback({
        elbowAngle,
        landmarks,
        previousElbowAngle: previousElbowAngleRef.current,
        previousShoulderCenter: previousShoulderCenterRef.current,
        stage: stageRef.current,
      });
      previousShoulderCenterRef.current = trainerResult.shoulderCenter;
      previousElbowAngleRef.current = elbowAngle;
      recordLiveFormScore(trainerResult.feedback.formScore);

      if (elbowAngle > 150) {
        if (stageRef.current !== "down") {
          stageRef.current = "down";
          setStage("down");
        }
        pushFeedback(trainerResult.feedback.message, trainerResult.feedback.tone, trainerResult.feedback.priority);
        return;
      }

      if (elbowAngle < 65 && stageRef.current === "down") {
        stageRef.current = "up";
        repsRef.current += 1;
        setStage("up");
        setReps(repsRef.current);
        commitCurrentRepScore();
        pushFeedback("Curl counted. Excellent form.", "good", 4);
        return;
      }

      pushFeedback(trainerResult.feedback.message, trainerResult.feedback.tone, trainerResult.feedback.priority);
    },
    [commitCurrentRepScore, pushFeedback, recordLiveFormScore],
  );

  const updatePushupLogic = useCallback(
    (landmarks: NormalizedLandmark[]) => {
      const elbowAngle = getAverageElbowAngle(landmarks);

      if (!elbowAngle) {
        pushFeedback("Show shoulders, elbows, and wrists", "neutral");
        setPoseDetected(false);
        return;
      }

      setPoseDetected(true);

      if (elbowAngle < 90) {
        if (stageRef.current !== "down") {
          stageRef.current = "down";
          setStage("down");
        }
        pushFeedback("Good depth. Press up.", "good");
        setFormScore(94);
        return;
      }

      if (elbowAngle > 160 && stageRef.current === "down") {
        stageRef.current = "up";
        repsRef.current += 1;
        setStage("up");
        setReps(repsRef.current);
        pushFeedback("Push-up counted. Lock out clean.", "good");
        setFormScore(95);
        return;
      }

      if (elbowAngle > 105 && elbowAngle < 150) {
        pushFeedback("Go lower", "warning");
        setFormScore(83);
        return;
      }

      pushFeedback("Keep body straight", "neutral");
      setFormScore(88);
    },
    [pushFeedback],
  );

  const updateShoulderPressLogic = useCallback(
    (landmarks: NormalizedLandmark[]) => {
      const elbowAngle = getAverageElbowAngle(landmarks);
      const wristOffset = getAverageWristAboveShoulderOffset(landmarks);

      if (!elbowAngle || wristOffset === null) {
        pushFeedback("Show shoulders, elbows, and wrists", "neutral");
        setPoseDetected(false);
        return;
      }

      setPoseDetected(true);

      if (elbowAngle < 115 && wristOffset < 0.08) {
        if (stageRef.current !== "down") {
          stageRef.current = "down";
          setStage("down");
        }
        pushFeedback("Ready position. Press overhead.", "neutral");
        setFormScore(90);
        return;
      }

      if (elbowAngle > 150 && wristOffset > 0.12 && stageRef.current === "down") {
        stageRef.current = "up";
        repsRef.current += 1;
        setStage("up");
        setReps(repsRef.current);
        pushFeedback("Shoulder press counted. Lower with control.", "good");
        setFormScore(95);
        return;
      }

      if (wristOffset < 0.08 && elbowAngle > 120) {
        pushFeedback("Press higher", "warning");
        setFormScore(84);
        return;
      }

      pushFeedback("Keep wrists stacked over shoulders", "good");
      setFormScore(92);
    },
    [pushFeedback],
  );

  const updateLungeLogic = useCallback(
    (landmarks: NormalizedLandmark[]) => {
      const kneeAngle = getAverageKneeAngle(landmarks);

      if (!kneeAngle) {
        pushFeedback("Step back: show hips, knees, and ankles", "neutral");
        setPoseDetected(false);
        return;
      }

      setPoseDetected(true);

      if (kneeAngle < 105) {
        if (stageRef.current !== "down") {
          stageRef.current = "down";
          setStage("down");
        }
        pushFeedback("Good lunge depth. Drive back up.", "good");
        setFormScore(94);
        return;
      }

      if (kneeAngle > 158 && stageRef.current === "down") {
        stageRef.current = "up";
        repsRef.current += 1;
        setStage("up");
        setReps(repsRef.current);
        pushFeedback("Lunge counted. Reset posture.", "good");
        setFormScore(95);
        return;
      }

      if (kneeAngle > 118 && kneeAngle < 150) {
        pushFeedback("Drop lower with control", "warning");
        setFormScore(84);
        return;
      }

      if (areKneesTooFarForward(landmarks)) {
        pushFeedback("Keep front knee stacked", "warning");
        setFormScore(83);
        return;
      }

      pushFeedback("Stand tall and prepare next rep", "neutral");
      setFormScore(90);
    },
    [pushFeedback],
  );

  const updateLateralRaiseLogic = useCallback(
    (landmarks: NormalizedLandmark[]) => {
      const wristOffset = getAverageWristAboveShoulderOffset(landmarks);

      if (wristOffset === null) {
        pushFeedback("Show shoulders and wrists", "neutral");
        setPoseDetected(false);
        return;
      }

      setPoseDetected(true);

      if (wristOffset < -0.18) {
        if (stageRef.current !== "down") {
          stageRef.current = "down";
          setStage("down");
        }
        pushFeedback("Arms down. Raise to shoulder height.", "neutral");
        setFormScore(90);
        return;
      }

      if (wristOffset > -0.06 && wristOffset < 0.12 && stageRef.current === "down") {
        stageRef.current = "up";
        repsRef.current += 1;
        setStage("up");
        setReps(repsRef.current);
        pushFeedback("Lateral raise counted. Lower slowly.", "good");
        setFormScore(95);
        return;
      }

      if (wristOffset < -0.08) {
        pushFeedback("Raise a little higher", "warning");
        setFormScore(84);
        return;
      }

      if (wristOffset > 0.16) {
        pushFeedback("Do not raise above shoulder height", "warning");
        setFormScore(82);
        return;
      }

      pushFeedback("Good shoulder height", "good");
      setFormScore(92);
    },
    [pushFeedback],
  );

  const updateJumpingJackLogic = useCallback(
    (landmarks: NormalizedLandmark[]) => {
      const wristOffset = getAverageWristAboveShoulderOffset(landmarks);
      const ankleSpread = getAnkleSpread(landmarks);

      if (wristOffset === null || ankleSpread === null) {
        pushFeedback("Show full body: wrists and ankles visible", "neutral");
        setPoseDetected(false);
        return;
      }

      setPoseDetected(true);

      const isOpen = wristOffset > 0.1 && ankleSpread > 0.22;
      const isClosed = wristOffset < -0.12 && ankleSpread < 0.16;

      if (isOpen) {
        if (stageRef.current !== "down") {
          stageRef.current = "down";
          setStage("down");
        }
        pushFeedback("Open position. Bring feet together.", "good");
        setFormScore(94);
        return;
      }

      if (isClosed && stageRef.current === "down") {
        stageRef.current = "up";
        repsRef.current += 1;
        setStage("up");
        setReps(repsRef.current);
        pushFeedback("Jumping jack counted.", "good");
        setFormScore(95);
        return;
      }

      if (ankleSpread < 0.2 && wristOffset > 0.04) {
        pushFeedback("Jump feet wider", "warning");
        setFormScore(84);
        return;
      }

      if (wristOffset < 0.04 && ankleSpread > 0.2) {
        pushFeedback("Raise arms higher", "warning");
        setFormScore(84);
        return;
      }

      pushFeedback("Start closed, then jump open", "neutral");
      setFormScore(90);
    },
    [pushFeedback],
  );

  const updateSideBendLogic = useCallback(
    (landmarks: NormalizedLandmark[]) => {
      const torsoLean = getTorsoLean(landmarks);

      if (torsoLean === null) {
        pushFeedback("Show shoulders and hips", "neutral");
        setPoseDetected(false);
        return;
      }

      setPoseDetected(true);
      const absLean = Math.abs(torsoLean);

      if (absLean > 0.1) {
        if (stageRef.current !== "down") {
          stageRef.current = "down";
          setStage("down");
        }
        pushFeedback("Good side bend. Return to center.", "good");
        setFormScore(94);
        return;
      }

      if (absLean < 0.035 && stageRef.current === "down") {
        stageRef.current = "up";
        repsRef.current += 1;
        setStage("up");
        setReps(repsRef.current);
        pushFeedback("Side bend counted. Switch sides smoothly.", "good");
        setFormScore(95);
        return;
      }

      if (absLean < 0.075) {
        pushFeedback("Bend a little farther", "warning");
        setFormScore(84);
        return;
      }

      pushFeedback("Keep hips steady", "neutral");
      setFormScore(90);
    },
    [pushFeedback],
  );

  const detectFrame = useCallback(() => {
    const video = videoRef.current;
    const poseLandmarker = poseLandmarkerRef.current;

    if (!video || !poseLandmarker || video.readyState < 2) {
      animationFrameRef.current = window.requestAnimationFrame(detectFrame);
      return;
    }

    if (video.currentTime !== lastVideoTimeRef.current) {
      const now = performance.now();
      if (now - lastDetectionRunRef.current < 55) {
        animationFrameRef.current = window.requestAnimationFrame(detectFrame);
        return;
      }

      lastDetectionRunRef.current = now;
      lastVideoTimeRef.current = video.currentTime;
      const result = poseLandmarker.detectForVideo(video, now);
      const landmarks = result.landmarks[0];

      if (landmarks?.length) {
        drawPose(landmarks);
        if (selectedExercise === "Squat") {
          updateSquatLogic(landmarks);
        } else if (selectedExercise === "Bicep Curl") {
          updateBicepCurlLogic(landmarks);
        } else if (selectedExercise === "Push-up") {
          updatePushupLogic(landmarks);
        } else if (selectedExercise === "Shoulder Press") {
          updateShoulderPressLogic(landmarks);
        } else if (selectedExercise === "Lunge") {
          updateLungeLogic(landmarks);
        } else if (selectedExercise === "Lateral Raise") {
          updateLateralRaiseLogic(landmarks);
        } else if (selectedExercise === "Jumping Jack") {
          updateJumpingJackLogic(landmarks);
        } else if (selectedExercise === "Side Bend") {
          updateSideBendLogic(landmarks);
        } else {
          pushFeedback(`${selectedExercise} tracking is coming next`, "neutral");
        }
      } else {
        clearCanvas();
        setPoseDetected(false);
        pushFeedback(
          selectedExercise === "Bicep Curl" ||
          selectedExercise === "Push-up" ||
          selectedExercise === "Shoulder Press" ||
          selectedExercise === "Lateral Raise"
            ? "Show shoulders, elbows, and wrists"
            : "Step back: show hips, knees, and ankles",
          "neutral",
        );
      }
    }

    animationFrameRef.current = window.requestAnimationFrame(detectFrame);
  }, [
    clearCanvas,
    drawPose,
    pushFeedback,
    selectedExercise,
    updateBicepCurlLogic,
    updateJumpingJackLogic,
    updateLateralRaiseLogic,
    updateLungeLogic,
    updatePushupLogic,
    updateSideBendLogic,
    updateShoulderPressLogic,
    updateSquatLogic,
    videoRef,
  ]);

  const startCamera = useCallback(async () => {
    setCameraError("");
    setIsModelLoading(true);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: "user",
          height: { ideal: 720 },
          width: { ideal: 1280 },
        },
      });

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      if (!poseLandmarkerRef.current) {
        const vision = await FilesetResolver.forVisionTasks(wasmUrl);
        poseLandmarkerRef.current = await PoseLandmarker.createFromOptions(vision, {
          baseOptions: {
            delegate: "GPU",
            modelAssetPath: modelUrl,
          },
          minPoseDetectionConfidence: 0.55,
          minPosePresenceConfidence: 0.55,
          minTrackingConfidence: 0.55,
          numPoses: 1,
          runningMode: "VIDEO",
        });
      }

      setIsCameraReady(true);
      pushFeedback(
        selectedExercise === "Bicep Curl" ? "Camera ready. Start curling." : "Camera ready. Start squatting.",
        "good",
      );

      if (animationFrameRef.current) {
        window.cancelAnimationFrame(animationFrameRef.current);
      }
      animationFrameRef.current = window.requestAnimationFrame(detectFrame);
    } catch (error) {
      const message =
        error instanceof DOMException && error.name === "NotAllowedError"
          ? "Camera denied. Allow webcam access to start training."
          : "Camera unavailable. Check your webcam and browser permissions.";
      setCameraError(message);
      pushFeedback(message, "warning");
    } finally {
      setIsModelLoading(false);
    }
  }, [detectFrame, pushFeedback, selectedExercise, videoRef]);

  useEffect(() => {
    repsRef.current = 0;
    stageRef.current = "up";
    lastFeedbackRef.current = "";
    lastFeedbackPriorityRef.current = 1;
    lastFeedbackTimeRef.current = 0;
    lastDetectionRunRef.current = 0;
    previousElbowAngleRef.current = null;
    previousHipCenterRef.current = null;
    previousShoulderCenterRef.current = null;
    squatDepthReachedRef.current = false;
    formScoreRef.current = 91;
    currentRepScoresRef.current = [];
    lastLiveScoreUpdateRef.current = 0;
    setReps(0);
    setStage("up");
    setFormScore(91);
    setRepScores([]);
    setFeedbackTimeline([]);
    pushFeedback(
        selectedExercise === "Bicep Curl"
          ? "Show upper body and curl one arm or both arms"
          : selectedExercise === "Push-up"
            ? "Side view works best. Show shoulders, elbows, and wrists"
            : selectedExercise === "Shoulder Press"
              ? "Face the camera. Start with hands near shoulders, then press overhead"
              : selectedExercise === "Lunge"
                ? "Step back: show full body. Lunge down, then return to standing"
                : selectedExercise === "Lateral Raise"
                  ? "Face the camera. Start arms down, then raise to shoulder height"
                  : selectedExercise === "Jumping Jack"
                    ? "Step back: show full body. Jump arms overhead and feet apart"
                    : selectedExercise === "Side Bend"
                      ? "Face the camera. Keep hips steady and bend side to side"
          : selectedExercise === "Squat"
            ? "Step back: show hips, knees, and ankles"
          : `${selectedExercise} tracking is coming next`,
      selectedExercise === "Push-up" ? "neutral" : "good",
    );
  }, [pushFeedback, selectedExercise]);

  const stopCamera = useCallback(() => {
    if (animationFrameRef.current) {
      window.cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }

    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setIsCameraReady(false);
    setPoseDetected(false);
    clearCanvas();
  }, [clearCanvas]);

  useEffect(() => {
    if (enabled) {
      void startCamera();
      return;
    }

    stopCamera();
  }, [enabled, startCamera, stopCamera]);

  useEffect(() => {
    return () => {
      stopCamera();
      poseLandmarkerRef.current?.close();
      poseLandmarkerRef.current = null;
    };
  }, [stopCamera]);

  const activeScores = repScores.length ? repScores : currentRepScoresRef.current;
  const averageFormScore = activeScores.length
    ? Math.round(activeScores.reduce((total, score) => total + score, 0) / activeScores.length)
    : formScore;

  return {
    averageFormScore,
    cameraError,
    feedback,
    feedbackTimeline,
    feedbackTone,
    formScore,
    isCameraReady,
    isModelLoading,
    poseDetected,
    reps,
    resetSession,
    stage,
  };
}
