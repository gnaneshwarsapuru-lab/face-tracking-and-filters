// Real-Time 60 FPS Precision Face Landmark Auto-Tracker

import * as faceapi from '@vladmandic/face-api';

export class FaceTracker {
  constructor(videoElement) {
    this.video = videoElement;
    this.isLoaded = false;
    this.isLoading = false;
    this.detectInterval = null;

    // Smoothed interpolated face anchor state (LERP)
    this.smoothedAnchor = null;
    this.targetAnchor = null;
    this.lerpAmount = 0.35; // Silky smooth 60 FPS motion interpolation
  }

  async loadModels() {
    if (this.isLoaded || this.isLoading) return;
    this.isLoading = true;

    try {
      const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model/';

      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
        faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL)
      ]);

      this.isLoaded = true;
      this.isLoading = false;
      console.log("Precision Face Tracking AI models loaded successfully!");
    } catch (err) {
      console.warn("Failed loading face-api models:", err);
      this.isLoading = false;
    }
  }

  startTracking() {
    if (this.detectInterval) clearInterval(this.detectInterval);

    const detectorOptions = new faceapi.TinyFaceDetectorOptions({
      inputSize: 224,
      scoreThreshold: 0.35
    });

    const detectFrame = async () => {
      if (!this.isLoaded || !this.video || this.video.readyState < 2) return;

      try {
        const detection = await faceapi
          .detectSingleFace(this.video, detectorOptions)
          .withFaceLandmarks();

        if (detection && detection.landmarks) {
          const landmarks = detection.landmarks;
          const vw = this.video.videoWidth || 1280;
          const vh = this.video.videoHeight || 720;

          // 68 Landmark feature groups
          const leftEye = landmarks.getLeftEye();
          const rightEye = landmarks.getRightEye();
          const nose = landmarks.getNose();
          const mouth = landmarks.getMouth();
          const jaw = landmarks.getJawOutline();

          // 1. Eye Centers & Interpupillary Distance
          const leftEyeCenter = this.getPointCenter(leftEye);
          const rightEyeCenter = this.getPointCenter(rightEye);
          
          const eyesCenter = {
            x: (leftEyeCenter.x + rightEyeCenter.x) / 2,
            y: (leftEyeCenter.y + rightEyeCenter.y) / 2
          };

          const dx = rightEyeCenter.x - leftEyeCenter.x;
          const dy = rightEyeCenter.y - leftEyeCenter.y;
          const eyeDistance = Math.sqrt(dx * dx + dy * dy);

          // Head roll tilt angle in degrees
          const eyeAngle = (Math.atan2(dy, dx) * 180) / Math.PI;

          // Unit vector along eye tilt and perpendicular head axis
          const rad = (eyeAngle * Math.PI) / 180;
          const upVector = { x: Math.sin(rad), y: -Math.cos(rad) };

          // 2. Forehead (Positioned above eyes along head vertical axis)
          const forehead = {
            x: eyesCenter.x + upVector.x * (eyeDistance * 0.9),
            y: eyesCenter.y + upVector.y * (eyeDistance * 0.9)
          };

          // 3. Top Head Crown / Hat Base (Further up along head vertical axis)
          const topHead = {
            x: eyesCenter.x + upVector.x * (eyeDistance * 1.35),
            y: eyesCenter.y + upVector.y * (eyeDistance * 1.35)
          };

          // 4. Nose Bridge (Between eyes, ideal for glasses & monocles)
          const noseBridge = nose[0] || eyesCenter;

          // 5. Nose Tip (Ideal for clown nose / masks)
          const noseTip = nose[3] || nose[nose.length - 1];

          // 6. Mustache / Upper Lip Center
          const topLip = mouth[3] || mouth[0];
          const mustacheCenter = {
            x: (noseTip.x + topLip.x) / 2,
            y: (noseTip.y + topLip.y) / 2
          };

          // 7. Lower Face Center (For face masks & ninja masks, between nose tip & chin)
          const chinPoint = jaw[Math.floor(jaw.length / 2)] || mouth[6];
          const lowerFaceCenter = {
            x: (noseTip.x + chinPoint.x) / 2,
            y: (noseTip.y + chinPoint.y) / 2
          };

          // 8. Jaw Width
          const jawLeft = jaw[0];
          const jawRight = jaw[jaw.length - 1];
          const jawWidth = Math.sqrt(
            Math.pow(jawRight.x - jawLeft.x, 2) + Math.pow(jawRight.y - jawLeft.y, 2)
          );

          // Normalize to 0-100% percentage coordinates
          this.targetAnchor = {
            eyesX: (eyesCenter.x / vw) * 100,
            eyesY: (eyesCenter.y / vh) * 100,
            
            noseBridgeX: (noseBridge.x / vw) * 100,
            noseBridgeY: (noseBridge.y / vh) * 100,

            noseTipX: (noseTip.x / vw) * 100,
            noseTipY: (noseTip.y / vh) * 100,

            foreheadX: (forehead.x / vw) * 100,
            foreheadY: (forehead.y / vh) * 100,

            topHeadX: (topHead.x / vw) * 100,
            topHeadY: (topHead.y / vh) * 100,

            mustacheX: (mustacheCenter.x / vw) * 100,
            mustacheY: (mustacheCenter.y / vh) * 100,

            lowerFaceX: (lowerFaceCenter.x / vw) * 100,
            lowerFaceY: (lowerFaceCenter.y / vh) * 100,

            chinX: (chinPoint.x / vw) * 100,
            chinY: (chinPoint.y / vh) * 100,

            scale: eyeDistance / (vw * 0.12),
            faceWidthScale: jawWidth / (vw * 0.28),
            rotation: eyeAngle
          };
        } else {
          this.targetAnchor = null;
        }
      } catch (e) {
        // Handle detection frame edge case
      }
    };

    this.detectInterval = setInterval(detectFrame, 45);
  }

  getInterpolatedAnchors() {
    if (!this.targetAnchor) return null;

    if (!this.smoothedAnchor) {
      this.smoothedAnchor = { ...this.targetAnchor };
      return this.smoothedAnchor;
    }

    const lerp = (s, e, a) => s + (e - s) * a;
    const a = this.lerpAmount;

    for (const key in this.targetAnchor) {
      this.smoothedAnchor[key] = lerp(this.smoothedAnchor[key], this.targetAnchor[key], a);
    }

    return this.smoothedAnchor;
  }

  getPointCenter(points) {
    let sumX = 0;
    let sumY = 0;
    points.forEach(p => {
      sumX += p.x;
      sumY += p.y;
    });
    return {
      x: sumX / points.length,
      y: sumY / points.length
    };
  }

  stopTracking() {
    if (this.detectInterval) {
      clearInterval(this.detectInterval);
      this.detectInterval = null;
    }
  }
}
