// Camera & Video Media Stream Controller

export class CameraController {
  constructor(videoElement, onStreamReady, onError) {
    this.video = videoElement;
    this.onStreamReady = onStreamReady;
    this.onError = onError;
    this.currentStream = null;
    this.devices = [];
    this.selectedDeviceId = null;
    this.isMirrored = true;
    this.resolution = '720p'; // '1080p', '720p', '480p', 'square'
    this.isDemoMode = false;
    this.demoAnimId = null;
  }

  async getDevices() {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) {
        return [];
      }
      const devices = await navigator.mediaDevices.enumerateDevices();
      this.devices = devices.filter(device => device.kind === 'videoinput');
      return this.devices;
    } catch (err) {
      console.warn("Could not enumerate camera devices:", err);
      return [];
    }
  }

  getConstraints() {
    let width = 1280;
    let height = 720;
    let aspectRatio = 16 / 9;

    if (this.resolution === '1080p') {
      width = 1920;
      height = 1080;
    } else if (this.resolution === '480p') {
      width = 640;
      height = 480;
      aspectRatio = 4 / 3;
    } else if (this.resolution === 'square') {
      width = 720;
      height = 720;
      aspectRatio = 1;
    }

    const videoConstraints = {
      width: { ideal: width },
      height: { ideal: height },
      aspectRatio: { ideal: aspectRatio },
      frameRate: { ideal: 60, min: 30 }
    };

    if (this.selectedDeviceId) {
      videoConstraints.deviceId = { exact: this.selectedDeviceId };
    } else {
      videoConstraints.facingMode = 'user';
    }

    return {
      video: videoConstraints,
      audio: false
    };
  }

  async startCamera(deviceId = null, resolution = null) {
    if (deviceId !== null) this.selectedDeviceId = deviceId;
    if (resolution !== null) this.resolution = resolution;

    this.stopCamera();

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("Camera API (getUserMedia) not supported in this browser environment.");
      }

      const constraints = this.getConstraints();
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      
      this.currentStream = stream;
      this.video.srcObject = stream;
      
      await new Promise((resolve) => {
        this.video.onloadedmetadata = () => {
          this.video.play().then(resolve);
        };
      });

      this.isDemoMode = false;
      await this.getDevices();
      
      if (this.onStreamReady) {
        this.onStreamReady({
          width: this.video.videoWidth,
          height: this.video.videoHeight,
          stream: this.currentStream,
          isDemo: false
        });
      }

      return true;
    } catch (err) {
      console.warn("Camera start failed, switching to interactive demo animation:", err);
      this.startDemoMode();
      if (this.onError) {
        this.onError(err);
      }
      return false;
    }
  }

  stopCamera() {
    if (this.currentStream) {
      this.currentStream.getTracks().forEach(track => track.stop());
      this.currentStream = null;
    }
    if (this.video) {
      this.video.srcObject = null;
    }
    if (this.demoAnimId) {
      cancelAnimationFrame(this.demoAnimId);
      this.demoAnimId = null;
    }
  }

  toggleMirror() {
    this.isMirrored = !this.isMirrored;
    return this.isMirrored;
  }

  // Demo synthetic video generator for cases where user has no webcam or permission denied
  startDemoMode() {
    this.isDemoMode = true;
    const demoCanvas = document.createElement('canvas');
    demoCanvas.width = 1280;
    demoCanvas.height = 720;
    const ctx = demoCanvas.getContext('2d');

    let angle = 0;
    const renderDemoFrame = () => {
      angle += 0.03;
      const w = demoCanvas.width;
      const h = demoCanvas.height;

      // Dark animated gradient background
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#0f172a');
      grad.addColorStop(0.5, '#1e1b4b');
      grad.addColorStop(1, '#311042');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Rotating glowing rings
      ctx.save();
      ctx.translate(w / 2, h / 2);

      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        const r = 100 + i * 45 + Math.sin(angle + i) * 20;
        ctx.arc(0, 0, r, angle * (i % 2 === 0 ? 1 : -1), angle * (i % 2 === 0 ? 1 : -1) + Math.PI * 1.5);
        ctx.lineWidth = 12 - i * 2;
        ctx.strokeStyle = `hsl(${(angle * 50 + i * 60) % 360}, 85%, 60%)`;
        ctx.stroke();
      }

      // Simulated avatar subject in center
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 32px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('DEMO FEED (No Camera Detected)', 0, -180);
      ctx.font = '400 20px sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.fillText('All live filters work on this interactive test feed!', 0, -140);

      // Stylized animated cyber sphere
      const sphereY = Math.sin(angle * 2) * 15;
      ctx.beginPath();
      ctx.arc(0, sphereY, 80, 0, Math.PI * 2);
      ctx.fillStyle = `hsl(${(angle * 80) % 360}, 90%, 65%)`;
      ctx.shadowColor = `hsl(${(angle * 80) % 360}, 90%, 65%)`;
      ctx.shadowBlur = 40;
      ctx.fill();
      ctx.shadowBlur = 0;

      // Eyes on cyber sphere
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(-25, sphereY - 10, 10 + Math.sin(angle * 4) * 2, 0, Math.PI * 2);
      ctx.arc(25, sphereY - 10, 10 + Math.sin(angle * 4) * 2, 0, Math.PI * 2);
      ctx.fill();

      // Cyber smile
      ctx.beginPath();
      ctx.arc(0, sphereY + 15, 30, 0.2, Math.PI - 0.2);
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#0f172a';
      ctx.stroke();

      ctx.restore();

      this.demoAnimId = requestAnimationFrame(renderDemoFrame);
    };

    renderDemoFrame();

    // Stream from demo canvas
    const demoStream = demoCanvas.captureStream(60);
    this.currentStream = demoStream;
    this.video.srcObject = demoStream;
    this.video.play();

    if (this.onStreamReady) {
      this.onStreamReady({
        width: 1280,
        height: 720,
        stream: demoStream,
        isDemo: true
      });
    }
  }
}
