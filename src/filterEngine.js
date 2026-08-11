// Real-time Canvas 2D Live Filter Engine with Precision Multi-Item AR Head Tracking

export class FilterEngine {
  constructor(canvasElement, videoElement) {
    this.canvas = canvasElement;
    this.ctx = canvasElement.getContext('2d', { willReadFrequently: true });
    this.video = videoElement;
    this.animId = null;

    // Active Filter State
    this.activePreset = 'original';
    this.settings = {
      brightness: 100,
      contrast: 100,
      saturate: 100,
      hueRotate: 0,
      sepia: 0,
      invert: 0,
      blur: 0,
      vignette: 0,
      grain: 0,
      glitch: 0,
      pixelate: 1,
      chromatic: 0
    };

    // AR Accessories / Props State
    this.activeProp = 'none';
    this.isAutoFaceTrack = true;
    this.faceTracker = null;

    this.propTransform = {
      x: 50,      // % manual offset
      y: 35,      // % manual offset
      scale: 1.0, // multiplier
      rotation: 0 // degrees manual offset
    };

    this.isMirrored = true;
    this.frameCount = 0;

    // Performance monitor
    this.fps = 60;
    this.lastTime = performance.now();
    this.frameCountForFps = 0;

    // Pre-calculated offscreen buffers
    this.offscreenCanvas = document.createElement('canvas');
    this.offscreenCtx = this.offscreenCanvas.getContext('2d', { willReadFrequently: true });
  }

  setPreset(presetId, defaultParams = {}) {
    this.activePreset = presetId;
    this.settings = {
      brightness: 100,
      contrast: 100,
      saturate: 100,
      hueRotate: 0,
      sepia: 0,
      invert: 0,
      blur: 0,
      vignette: 0,
      grain: 0,
      glitch: 0,
      pixelate: 1,
      chromatic: 0,
      ...defaultParams
    };
  }

  updateSetting(key, value) {
    if (key in this.settings) {
      this.settings[key] = Number(value);
    }
  }

  setProp(propId) {
    this.activeProp = propId;
  }

  updatePropTransform(key, value) {
    if (key in this.propTransform) {
      this.propTransform[key] = Number(value);
    }
  }

  setFaceTracker(tracker) {
    this.faceTracker = tracker;
  }

  start() {
    if (this.animId) cancelAnimationFrame(this.animId);

    const renderLoop = () => {
      this.renderFrame();
      this.calculateFps();
      this.animId = requestAnimationFrame(renderLoop);
    };

    renderLoop();
  }

  stop() {
    if (this.animId) {
      cancelAnimationFrame(this.animId);
      this.animId = null;
    }
  }

  calculateFps() {
    this.frameCountForFps++;
    const now = performance.now();
    if (now - this.lastTime >= 1000) {
      this.fps = Math.round((this.frameCountForFps * 1000) / (now - this.lastTime));
      this.frameCountForFps = 0;
      this.lastTime = now;
    }
  }

  renderFrame() {
    if (!this.video || this.video.readyState < 2) return;

    const vw = this.video.videoWidth || 1280;
    const vh = this.video.videoHeight || 720;

    if (this.canvas.width !== vw || this.canvas.height !== vh) {
      this.canvas.width = vw;
      this.canvas.height = vh;
      this.offscreenCanvas.width = vw;
      this.offscreenCanvas.height = vh;
    }

    const w = this.canvas.width;
    const h = this.canvas.height;

    this.frameCount++;

    // 1. Apply CSS Filter Pass
    const cssFilter = [
      `brightness(${this.settings.brightness}%)`,
      `contrast(${this.settings.contrast}%)`,
      `saturate(${this.settings.saturate}%)`,
      `hue-rotate(${this.settings.hueRotate}deg)`,
      `sepia(${this.settings.sepia}%)`,
      `invert(${this.settings.invert}%)`,
      this.settings.blur > 0 ? `blur(${this.settings.blur}px)` : ''
    ].filter(Boolean).join(' ');

    this.ctx.save();
    this.ctx.filter = cssFilter;

    // 2. Handle Mirror Flip
    if (this.isMirrored) {
      this.ctx.translate(w, 0);
      this.ctx.scale(-1, 1);
    }

    // 3. Draw Base Video Stream
    if (this.settings.pixelate > 1 || this.activePreset === 'gameboy') {
      const pxSize = Math.max(2, this.settings.pixelate);
      const smallW = Math.ceil(w / pxSize);
      const smallH = Math.ceil(h / pxSize);

      this.offscreenCtx.imageSmoothingEnabled = false;
      this.offscreenCtx.drawImage(this.video, 0, 0, smallW, smallH);

      this.ctx.imageSmoothingEnabled = false;
      this.ctx.drawImage(this.offscreenCanvas, 0, 0, smallW, smallH, 0, 0, w, h);
    } else {
      this.ctx.drawImage(this.video, 0, 0, w, h);
    }

    this.ctx.restore();

    // 4. Procedural Preset Effects
    this.applyPresetEffects(w, h);

    // 5. Render AR Accessories with AI Face Tracking
    if (this.activeProp !== 'none') {
      this.renderARProp(w, h);
    }

    // 6. Post-Processing Shaders
    if (this.settings.chromatic > 0 || this.settings.glitch > 0) {
      this.applyGlitchAndChromatic(w, h);
    }

    if (this.settings.vignette > 0) {
      this.applyVignette(w, h, this.settings.vignette);
    }

    if (this.settings.grain > 0) {
      this.applyFilmGrain(w, h, this.settings.grain);
    }
  }

  // --- PRECISION AR PROPS RENDERER ---

  renderARProp(w, h) {
    this.ctx.save();

    let posX = (this.propTransform.x / 100) * w;
    let posY = (this.propTransform.y / 100) * h;
    let scale = this.propTransform.scale;
    let rotation = this.propTransform.rotation;

    const faceAnchor = (this.isAutoFaceTrack && this.faceTracker) 
      ? this.faceTracker.getInterpolatedAnchors() 
      : null;

    if (faceAnchor) {
      let anchorX = faceAnchor.noseBridgeX;
      let anchorY = faceAnchor.noseBridgeY;

      // Map prop to specific landmark anchor point
      if (['sunglasses_thug', 'sunglasses_neon', 'glasses_aviator', 'glasses_round', 'goggles_steampunk'].includes(this.activeProp)) {
        anchorX = faceAnchor.noseBridgeX;
        anchorY = faceAnchor.noseBridgeY;
      } else if (this.activeProp === 'glasses_monocle') {
        anchorX = faceAnchor.eyesX + (this.isMirrored ? -15 : 15);
        anchorY = faceAnchor.eyesY;
      } else if (['cap_baseball', 'crown_gold', 'hat_santa', 'hat_pirate', 'helmet_viking', 'hat_beanie', 'halo_angel'].includes(this.activeProp)) {
        anchorX = faceAnchor.topHeadX;
        anchorY = faceAnchor.topHeadY;
      } else if (['cat_ears', 'horns_devil', 'bunny_ears'].includes(this.activeProp)) {
        anchorX = faceAnchor.foreheadX;
        anchorY = faceAnchor.foreheadY;
      } else if (this.activeProp === 'mustache') {
        anchorX = faceAnchor.mustacheX;
        anchorY = faceAnchor.mustacheY;
      } else if (['beard_santa', 'mask_ninja'].includes(this.activeProp)) {
        anchorX = faceAnchor.lowerFaceX;
        anchorY = faceAnchor.lowerFaceY;
      } else if (this.activeProp === 'mask_party') {
        anchorX = faceAnchor.eyesX;
        anchorY = faceAnchor.eyesY;
      } else if (this.activeProp === 'nose_clown') {
        anchorX = faceAnchor.noseTipX;
        anchorY = faceAnchor.noseTipY;
      }

      if (this.isMirrored) {
        anchorX = 100 - anchorX;
      }

      posX = (anchorX / 100) * w + ((this.propTransform.x - 50) / 100) * w;
      posY = (anchorY / 100) * h + ((this.propTransform.y - 35) / 100) * h;

      scale = faceAnchor.scale * this.propTransform.scale;
      const headTilt = this.isMirrored ? -faceAnchor.rotation : faceAnchor.rotation;
      rotation = headTilt + this.propTransform.rotation;
    }

    this.ctx.translate(posX, posY);
    this.ctx.rotate((rotation * Math.PI) / 180);
    this.ctx.scale(scale, scale);

    switch (this.activeProp) {
      case 'sunglasses_thug':
        this.drawPixelThugGlasses();
        break;
      case 'sunglasses_neon':
        this.drawNeonCyberShades();
        break;
      case 'glasses_aviator':
        this.drawAviatorGlasses();
        break;
      case 'glasses_round':
        this.drawRoundGlasses();
        break;
      case 'glasses_monocle':
        this.drawMonocle();
        break;
      case 'goggles_steampunk':
        this.drawSteampunkGoggles();
        break;
      case 'cap_baseball':
        this.drawBaseballCap();
        break;
      case 'crown_gold':
        this.drawRoyalCrown();
        break;
      case 'hat_santa':
        this.drawSantaHat();
        break;
      case 'hat_pirate':
        this.drawPirateHat();
        break;
      case 'helmet_viking':
        this.drawVikingHelmet();
        break;
      case 'hat_beanie':
        this.drawBeanie();
        break;
      case 'halo_angel':
        this.drawAngelHalo();
        break;
      case 'mustache':
        this.drawGentlemanMustache();
        break;
      case 'beard_santa':
        this.drawSantaBeard();
        break;
      case 'mask_ninja':
        this.drawNinjaMask();
        break;
      case 'mask_party':
        this.drawVenetianMask();
        break;
      case 'nose_clown':
        this.drawClownNose();
        break;
      case 'cat_ears':
        this.drawNeonCatEars();
        break;
      case 'horns_devil':
        this.drawFieryDevilHorns();
        break;
      case 'bunny_ears':
        this.drawBunnyEars();
        break;
    }

    this.ctx.restore();
  }

  // --- AR ITEM DRAWING FUNCTIONS ---

  // 1. Thug Life 8-Bit Pixel Shades
  drawPixelThugGlasses() {
    this.ctx.fillStyle = '#000000';
    const p = 8;
    this.ctx.fillRect(-14 * p, -3 * p, 11 * p, 6 * p);
    this.ctx.fillRect(3 * p, -3 * p, 11 * p, 6 * p);
    this.ctx.fillRect(-3 * p, -2 * p, 6 * p, 2 * p);
    this.ctx.fillRect(-18 * p, -4 * p, 4 * p, 2 * p);
    this.ctx.fillRect(14 * p, -4 * p, 4 * p, 2 * p);

    this.ctx.fillStyle = '#ffffff';
    this.ctx.fillRect(-12 * p, -2 * p, 2 * p, 2 * p);
    this.ctx.fillRect(-10 * p, -1 * p, 2 * p, 2 * p);
    this.ctx.fillRect(5 * p, -2 * p, 2 * p, 2 * p);
    this.ctx.fillRect(7 * p, -1 * p, 2 * p, 2 * p);
  }

  // 2. Neon Cyber Shades
  drawNeonCyberShades() {
    this.ctx.save();
    this.ctx.beginPath();
    this.ctx.moveTo(-120, -25);
    this.ctx.lineTo(120, -25);
    this.ctx.lineTo(95, 30);
    this.ctx.lineTo(0, 45);
    this.ctx.lineTo(-95, 30);
    this.ctx.closePath();

    this.ctx.fillStyle = 'rgba(10, 10, 25, 0.9)';
    this.ctx.fill();

    this.ctx.lineWidth = 5;
    this.ctx.strokeStyle = '#00f0ff';
    this.ctx.shadowColor = '#00f0ff';
    this.ctx.shadowBlur = 20;
    this.ctx.stroke();

    this.ctx.beginPath();
    this.ctx.moveTo(-110, 0);
    this.ctx.lineTo(110, 0);
    this.ctx.strokeStyle = '#ff0080';
    this.ctx.shadowColor = '#ff0080';
    this.ctx.lineWidth = 3;
    this.ctx.stroke();
    this.ctx.restore();
  }

  // 3. Classic Aviator Sunglasses
  drawAviatorGlasses() {
    this.ctx.save();
    const drawLens = (x) => {
      this.ctx.beginPath();
      this.ctx.moveTo(x - 45, -25);
      this.ctx.lineTo(x + 45, -25);
      this.ctx.quadraticCurveTo(x + 45, 35, x + 10, 40);
      this.ctx.quadraticCurveTo(x - 40, 40, x - 45, -25);
      this.ctx.closePath();

      const grad = this.ctx.createLinearGradient(x, -25, x, 40);
      grad.addColorStop(0, 'rgba(30, 41, 59, 0.95)');
      grad.addColorStop(1, 'rgba(15, 23, 42, 0.8)');
      this.ctx.fillStyle = grad;
      this.ctx.fill();

      this.ctx.lineWidth = 4;
      this.ctx.strokeStyle = '#eab308'; // Gold rim
      this.ctx.stroke();
    };

    drawLens(-55);
    drawLens(55);

    // Double bridge
    this.ctx.beginPath();
    this.ctx.moveTo(-15, -20);
    this.ctx.lineTo(15, -20);
    this.ctx.moveTo(-12, -12);
    this.ctx.lineTo(12, -12);
    this.ctx.lineWidth = 3;
    this.ctx.strokeStyle = '#eab308';
    this.ctx.stroke();

    this.ctx.restore();
  }

  // 4. Retro Round Glasses
  drawRoundGlasses() {
    this.ctx.save();
    this.ctx.lineWidth = 4;
    this.ctx.strokeStyle = '#38bdf8';

    // Left lens
    this.ctx.beginPath();
    this.ctx.arc(-50, 0, 36, 0, Math.PI * 2);
    this.ctx.fillStyle = 'rgba(15, 23, 42, 0.4)';
    this.ctx.fill();
    this.ctx.stroke();

    // Right lens
    this.ctx.beginPath();
    this.ctx.arc(50, 0, 36, 0, Math.PI * 2);
    this.ctx.fillStyle = 'rgba(15, 23, 42, 0.4)';
    this.ctx.fill();
    this.ctx.stroke();

    // Bridge
    this.ctx.beginPath();
    this.ctx.arc(0, -10, 16, Math.PI, 0);
    this.ctx.stroke();

    this.ctx.restore();
  }

  // 5. Monocle
  drawMonocle() {
    this.ctx.save();
    this.ctx.lineWidth = 4;
    this.ctx.strokeStyle = '#eab308';

    this.ctx.beginPath();
    this.ctx.arc(45, 0, 35, 0, Math.PI * 2);
    this.ctx.fillStyle = 'rgba(234, 179, 8, 0.15)';
    this.ctx.fill();
    this.ctx.stroke();

    // Gold Chain
    this.ctx.beginPath();
    this.ctx.moveTo(80, 0);
    this.ctx.quadraticCurveTo(100, 40, 70, 90);
    this.ctx.lineWidth = 2;
    this.ctx.strokeStyle = '#eab308';
    this.ctx.stroke();

    this.ctx.restore();
  }

  // 6. Steampunk Goggles
  drawSteampunkGoggles() {
    this.ctx.save();
    const drawEyeGoggle = (x) => {
      this.ctx.beginPath();
      this.ctx.arc(x, 0, 42, 0, Math.PI * 2);
      this.ctx.fillStyle = '#451a03';
      this.ctx.fill();
      this.ctx.lineWidth = 6;
      this.ctx.strokeStyle = '#b45309';
      this.ctx.stroke();

      // Brass Inner Ring
      this.ctx.beginPath();
      this.ctx.arc(x, 0, 32, 0, Math.PI * 2);
      this.ctx.fillStyle = 'rgba(217, 119, 6, 0.3)';
      this.ctx.fill();
      this.ctx.lineWidth = 4;
      this.ctx.strokeStyle = '#f59e0b';
      this.ctx.stroke();
    };

    drawEyeGoggle(-55);
    drawEyeGoggle(55);

    // Leather Strap
    this.ctx.beginPath();
    this.ctx.moveTo(-15, 0);
    this.ctx.lineTo(15, 0);
    this.ctx.lineWidth = 8;
    this.ctx.strokeStyle = '#78350f';
    this.ctx.stroke();

    this.ctx.restore();
  }

  // 7. Tactical Baseball Cap
  drawBaseballCap() {
    this.ctx.save();
    this.ctx.beginPath();
    this.ctx.arc(0, 0, 90, Math.PI, 0);
    this.ctx.fillStyle = '#1e293b';
    this.ctx.fill();
    this.ctx.lineWidth = 4;
    this.ctx.strokeStyle = '#38bdf8';
    this.ctx.stroke();

    this.ctx.fillStyle = '#38bdf8';
    this.ctx.font = 'bold 32px sans-serif';
    this.ctx.textAlign = 'center';
    this.ctx.fillText('CYBER', 0, -35);

    this.ctx.beginPath();
    this.ctx.ellipse(20, 0, 120, 25, -0.1, 0, Math.PI * 2);
    this.ctx.fillStyle = '#0f172a';
    this.ctx.fill();
    this.ctx.strokeStyle = '#38bdf8';
    this.ctx.lineWidth = 3;
    this.ctx.stroke();

    this.ctx.restore();
  }

  // 8. Royal Gold Crown
  drawRoyalCrown() {
    this.ctx.save();
    this.ctx.beginPath();
    this.ctx.moveTo(-90, 40);
    this.ctx.lineTo(-100, -50);
    this.ctx.lineTo(-50, -10);
    this.ctx.lineTo(0, -70);
    this.ctx.lineTo(50, -10);
    this.ctx.lineTo(100, -50);
    this.ctx.lineTo(90, 40);
    this.ctx.closePath();

    const goldGrad = this.ctx.createLinearGradient(0, -70, 0, 40);
    goldGrad.addColorStop(0, '#ffe57f');
    goldGrad.addColorStop(0.5, '#ffc107');
    goldGrad.addColorStop(1, '#ff8f00');

    this.ctx.fillStyle = goldGrad;
    this.ctx.fill();
    this.ctx.lineWidth = 3;
    this.ctx.strokeStyle = '#fff8e1';
    this.ctx.stroke();

    const gemColors = ['#e91e63', '#00e676', '#00e5ff', '#00e676', '#e91e63'];
    const gemX = [-100, -50, 0, 50, 100];
    const gemY = [-50, -10, -70, -10, -50];

    for (let i = 0; i < 5; i++) {
      this.ctx.beginPath();
      this.ctx.arc(gemX[i], gemY[i], 9, 0, Math.PI * 2);
      this.ctx.fillStyle = gemColors[i];
      this.ctx.fill();
    }

    this.ctx.restore();
  }

  // 9. Festive Santa Hat
  drawSantaHat() {
    this.ctx.save();
    // Red Cone
    this.ctx.beginPath();
    this.ctx.moveTo(-90, 10);
    this.ctx.quadraticCurveTo(-40, -120, 70, -130);
    this.ctx.quadraticCurveTo(80, -20, 90, 10);
    this.ctx.closePath();
    this.ctx.fillStyle = '#dc2626';
    this.ctx.fill();

    // White Trim Band
    this.ctx.beginPath();
    this.ctx.roundRect(-100, 0, 200, 30, 15);
    this.ctx.fillStyle = '#f8fafc';
    this.ctx.fill();

    // Pompom
    this.ctx.beginPath();
    this.ctx.arc(75, -130, 22, 0, Math.PI * 2);
    this.ctx.fillStyle = '#ffffff';
    this.ctx.fill();

    this.ctx.restore();
  }

  // 10. Pirate Tricorne Hat
  drawPirateHat() {
    this.ctx.save();
    this.ctx.beginPath();
    this.ctx.moveTo(-130, 20);
    this.ctx.quadraticCurveTo(0, -90, 130, 20);
    this.ctx.lineTo(0, -15);
    this.ctx.closePath();
    this.ctx.fillStyle = '#0f172a';
    this.ctx.fill();
    this.ctx.lineWidth = 4;
    this.ctx.strokeStyle = '#eab308';
    this.ctx.stroke();

    // Skull Icon
    this.ctx.fillStyle = '#f8fafc';
    this.ctx.beginPath();
    this.ctx.arc(0, -25, 14, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.fillRect(-8, -15, 16, 10);

    this.ctx.restore();
  }

  // 11. Viking Helmet
  drawVikingHelmet() {
    this.ctx.save();
    // Dome
    this.ctx.beginPath();
    this.ctx.arc(0, 10, 85, Math.PI, 0);
    this.ctx.fillStyle = '#475569';
    this.ctx.fill();
    this.ctx.lineWidth = 4;
    this.ctx.strokeStyle = '#94a3b8';
    this.ctx.stroke();

    // Horns
    const drawVHorn = (dir) => {
      this.ctx.beginPath();
      this.ctx.moveTo(dir * 70, 0);
      this.ctx.quadraticCurveTo(dir * 120, -50, dir * 100, -110);
      this.ctx.quadraticCurveTo(dir * 60, -60, dir * 55, -15);
      this.ctx.closePath();
      this.ctx.fillStyle = '#fef3c7';
      this.ctx.fill();
      this.ctx.stroke();
    };

    drawVHorn(-1);
    drawVHorn(1);

    this.ctx.restore();
  }

  // 12. Winter Beanie
  drawBeanie() {
    this.ctx.save();
    this.ctx.beginPath();
    this.ctx.arc(0, 10, 85, Math.PI, 0);
    this.ctx.fillStyle = '#0284c7';
    this.ctx.fill();

    // Fold band
    this.ctx.beginPath();
    this.ctx.roundRect(-90, -10, 180, 30, 10);
    this.ctx.fillStyle = '#0369a1';
    this.ctx.fill();

    // Pompom
    this.ctx.beginPath();
    this.ctx.arc(0, -85, 20, 0, Math.PI * 2);
    this.ctx.fillStyle = '#e0f2fe';
    this.ctx.fill();

    this.ctx.restore();
  }

  // 13. Angel Halo
  drawAngelHalo() {
    this.ctx.save();
    this.ctx.beginPath();
    this.ctx.ellipse(0, -70, 90, 22, 0, 0, Math.PI * 2);
    this.ctx.lineWidth = 10;
    this.ctx.strokeStyle = '#fef08a';
    this.ctx.shadowColor = '#fef08a';
    this.ctx.shadowBlur = 25;
    this.ctx.stroke();
    this.ctx.restore();
  }

  // 14. Vintage Mustache
  drawGentlemanMustache() {
    this.ctx.save();
    this.ctx.fillStyle = '#1e1b18';
    this.ctx.beginPath();
    this.ctx.moveTo(0, 0);
    this.ctx.bezierCurveTo(-20, -25, -60, -25, -90, -5);
    this.ctx.bezierCurveTo(-110, 10, -100, 30, -85, 20);
    this.ctx.bezierCurveTo(-70, 10, -40, 15, 0, 5);
    this.ctx.fill();

    this.ctx.beginPath();
    this.ctx.moveTo(0, 0);
    this.ctx.bezierCurveTo(20, -25, 60, -25, 90, -5);
    this.ctx.bezierCurveTo(110, 10, 100, 30, 85, 20);
    this.ctx.bezierCurveTo(70, 10, 40, 15, 0, 5);
    this.ctx.fill();
    this.ctx.restore();
  }

  // 15. Santa Beard
  drawSantaBeard() {
    this.ctx.save();
    this.ctx.beginPath();
    this.ctx.moveTo(-90, -20);
    this.ctx.quadraticCurveTo(0, 140, 90, -20);
    this.ctx.quadraticCurveTo(0, 40, -90, -20);
    this.ctx.closePath();
    this.ctx.fillStyle = '#f8fafc';
    this.ctx.fill();
    this.ctx.strokeStyle = '#e2e8f0';
    this.ctx.lineWidth = 3;
    this.ctx.stroke();
    this.ctx.restore();
  }

  // 16. Cyber Ninja Mask
  drawNinjaMask() {
    this.ctx.save();
    this.ctx.beginPath();
    this.ctx.moveTo(-95, -20);
    this.ctx.lineTo(95, -20);
    this.ctx.lineTo(80, 80);
    this.ctx.lineTo(0, 110);
    this.ctx.lineTo(-80, 80);
    this.ctx.closePath();
    this.ctx.fillStyle = '#0f172a';
    this.ctx.fill();

    this.ctx.lineWidth = 3;
    this.ctx.strokeStyle = '#38bdf8';
    this.ctx.stroke();
    this.ctx.restore();
  }

  // 17. Venetian Party Mask
  drawVenetianMask() {
    this.ctx.save();
    this.ctx.beginPath();
    this.ctx.moveTo(-110, -10);
    this.ctx.quadraticCurveTo(-60, -45, 0, -15);
    this.ctx.quadraticCurveTo(60, -45, 110, -10);
    this.ctx.quadraticCurveTo(80, 35, 0, 20);
    this.ctx.quadraticCurveTo(-80, 35, -110, -10);
    this.ctx.closePath();

    this.ctx.fillStyle = '#eab308';
    this.ctx.fill();
    this.ctx.lineWidth = 3;
    this.ctx.strokeStyle = '#ffffff';
    this.ctx.stroke();
    this.ctx.restore();
  }

  // 18. Clown Nose
  drawClownNose() {
    this.ctx.save();
    this.ctx.beginPath();
    this.ctx.arc(0, 0, 26, 0, Math.PI * 2);
    this.ctx.fillStyle = '#ef4444';
    this.ctx.shadowColor = '#ef4444';
    this.ctx.shadowBlur = 20;
    this.ctx.fill();
    this.ctx.restore();
  }

  // 19. Neon Cat Ears
  drawNeonCatEars() {
    this.ctx.save();
    const drawEar = (dir) => {
      this.ctx.save();
      this.ctx.translate(dir * 70, -60);
      this.ctx.beginPath();
      this.ctx.moveTo(dir * -35, 40);
      this.ctx.lineTo(dir * 10, -65);
      this.ctx.lineTo(dir * 45, 40);
      this.ctx.closePath();
      this.ctx.fillStyle = 'rgba(244, 63, 94, 0.2)';
      this.ctx.fill();
      this.ctx.lineWidth = 5;
      this.ctx.strokeStyle = '#f43f5e';
      this.ctx.stroke();
      this.ctx.restore();
    };
    drawEar(-1);
    drawEar(1);
    this.ctx.restore();
  }

  // 20. Fiery Devil Horns
  drawFieryDevilHorns() {
    this.ctx.save();
    const drawHorn = (dir) => {
      this.ctx.save();
      this.ctx.translate(dir * 60, -60);
      this.ctx.beginPath();
      this.ctx.moveTo(dir * -20, 30);
      this.ctx.bezierCurveTo(dir * -30, -20, dir * 10, -70, dir * 40, -85);
      this.ctx.bezierCurveTo(dir * 25, -30, dir * 20, 0, dir * 20, 30);
      this.ctx.closePath();
      const grad = this.ctx.createLinearGradient(0, -85, 0, 30);
      grad.addColorStop(0, '#dc2626');
      grad.addColorStop(1, '#f97316');
      this.ctx.fillStyle = grad;
      this.ctx.fill();
      this.ctx.restore();
    };
    drawHorn(-1);
    drawHorn(1);
    this.ctx.restore();
  }

  // 21. Bunny Ears
  drawBunnyEars() {
    this.ctx.save();
    const drawBunnyEar = (dir) => {
      this.ctx.save();
      this.ctx.translate(dir * 40, -80);
      this.ctx.beginPath();
      this.ctx.ellipse(0, 0, 22, 70, dir * 0.15, 0, Math.PI * 2);
      this.ctx.fillStyle = '#f8fafc';
      this.ctx.fill();
      this.ctx.lineWidth = 3;
      this.ctx.strokeStyle = '#cbd5e1';
      this.ctx.stroke();

      // Inner pink
      this.ctx.beginPath();
      this.ctx.ellipse(0, 0, 12, 50, dir * 0.15, 0, Math.PI * 2);
      this.ctx.fillStyle = '#f472b6';
      this.ctx.fill();
      this.ctx.restore();
    };
    drawBunnyEar(-1);
    drawBunnyEar(1);
    this.ctx.restore();
  }

  // --- PRESET SHADER EFFECTS ---

  applyPresetEffects(w, h) {
    switch (this.activePreset) {
      case 'cyberpunk':
        this.applyCyberpunk(w, h);
        break;
      case 'vintage':
        this.applyVignette(w, h, 60);
        this.applyFilmGrain(w, h, 25);
        break;
      case 'matrix':
        this.applyMatrixASCII(w, h);
        break;
      case 'thermal':
        this.applyThermalVision(w, h);
        break;
      case 'nightvision':
        this.applyNightVision(w, h);
        break;
      case 'popart':
        this.applyPopArtDuotone(w, h);
        break;
      case 'gameboy':
        this.applyGameBoyPalette(w, h);
        break;
      case 'crt':
        this.applyCRTScanlines(w, h);
        break;
      case 'hologram':
        this.applyHologram(w, h);
        break;
      case 'bokeh':
        this.applyBokehParticles(w, h);
        break;
      case 'fisheye':
        this.applyFisheyeDistortion(w, h);
        break;
      default:
        break;
    }
  }

  applyCyberpunk(w, h) {
    this.ctx.save();
    this.ctx.globalCompositeOperation = 'color-burn';
    const grad = this.ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, 'rgba(0, 240, 255, 0.4)');
    grad.addColorStop(0.5, 'rgba(255, 0, 128, 0.2)');
    grad.addColorStop(1, 'rgba(120, 0, 255, 0.4)');
    this.ctx.fillStyle = grad;
    this.ctx.fillRect(0, 0, w, h);
    this.ctx.restore();
  }

  applyMatrixASCII(w, h) {
    const imageData = this.ctx.getImageData(0, 0, w, h);
    const data = imageData.data;
    
    this.ctx.fillStyle = '#030a03';
    this.ctx.fillRect(0, 0, w, h);

    const chars = '@#S%?*+;:,.. ';
    const fontSize = 12;
    this.ctx.font = `${fontSize}px monospace`;
    this.ctx.fillStyle = '#00ff66';

    const cols = Math.floor(w / fontSize);
    const rows = Math.floor(h / fontSize);

    for (let r = 0; r < rows; r += 2) {
      for (let c = 0; c < cols; c += 2) {
        const x = c * fontSize;
        const y = r * fontSize;
        const index = (y * w + x) * 4;

        const red = data[index];
        const green = data[index + 1];
        const blue = data[index + 2];
        const brightness = (red * 0.299 + green * 0.587 + blue * 0.114) / 255;

        const charIdx = Math.floor((1 - brightness) * (chars.length - 1));
        const char = chars[charIdx];

        if (brightness > 0.1) {
          this.ctx.fillStyle = `rgb(0, ${Math.floor(brightness * 255)}, ${Math.floor(brightness * 100)})`;
          this.ctx.fillText(char, x, y);
        }
      }
    }
  }

  applyThermalVision(w, h) {
    const imageData = this.ctx.getImageData(0, 0, w, h);
    const data = imageData.data;

    for (let i = 0; i < data.length; i += 4) {
      const luminance = (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) / 255;
      
      let r, g, b;
      if (luminance < 0.2) {
        r = 0; g = 0; b = Math.floor(luminance * 5 * 255);
      } else if (luminance < 0.4) {
        r = 0; g = Math.floor((luminance - 0.2) * 5 * 255); b = 255;
      } else if (luminance < 0.6) {
        r = 0; g = 255; b = Math.floor((0.6 - luminance) * 5 * 255);
      } else if (luminance < 0.8) {
        r = Math.floor((luminance - 0.6) * 5 * 255); g = 255; b = 0;
      } else {
        r = 255; g = Math.floor((1.0 - luminance) * 5 * 255); b = Math.floor((luminance - 0.8) * 5 * 255);
      }

      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
    }

    this.ctx.putImageData(imageData, 0, 0);
  }

  applyNightVision(w, h) {
    this.ctx.save();
    this.ctx.globalCompositeOperation = 'source-over';
    this.applyCRTScanlines(w, h, 'rgba(0, 50, 0, 0.4)', 3);

    this.ctx.fillStyle = 'rgba(0, 255, 64, 0.18)';
    this.ctx.fillRect(0, 0, w, h);

    const centerX = w / 2;
    const centerY = h / 2;
    const radius = Math.min(w, h) * 0.48;

    const grad = this.ctx.createRadialGradient(centerX, centerY, radius * 0.85, centerX, centerY, radius * 1.05);
    grad.addColorStop(0, 'transparent');
    grad.addColorStop(0.2, 'rgba(0,0,0,0.7)');
    grad.addColorStop(1, '#000000');

    this.ctx.fillStyle = grad;
    this.ctx.fillRect(0, 0, w, h);
    
    this.ctx.restore();
    this.applyFilmGrain(w, h, 35);
  }

  applyPopArtDuotone(w, h) {
    const imageData = this.ctx.getImageData(0, 0, w, h);
    const data = imageData.data;

    const c1 = { r: 255, g: 0, b: 128 };
    const c2 = { r: 0, g: 240, b: 255 };

    for (let i = 0; i < data.length; i += 4) {
      const luminance = (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) / 255;
      data[i]     = Math.floor(c1.r * (1 - luminance) + c2.r * luminance);
      data[i + 1] = Math.floor(c1.g * (1 - luminance) + c2.g * luminance);
      data[i + 2] = Math.floor(c1.b * (1 - luminance) + c2.b * luminance);
    }

    this.ctx.putImageData(imageData, 0, 0);
  }

  applyGameBoyPalette(w, h) {
    const imageData = this.ctx.getImageData(0, 0, w, h);
    const data = imageData.data;

    const palette = [
      [15, 56, 15],
      [48, 98, 48],
      [139, 172, 15],
      [155, 188, 15]
    ];

    for (let i = 0; i < data.length; i += 4) {
      const lum = (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) / 255;
      const paletteIndex = Math.min(3, Math.floor(lum * 4));
      const col = palette[paletteIndex];

      data[i]     = col[0];
      data[i + 1] = col[1];
      data[i + 2] = col[2];
    }

    this.ctx.putImageData(imageData, 0, 0);
  }

  applyCRTScanlines(w, h, color = 'rgba(0, 0, 0, 0.35)', spacing = 4) {
    this.ctx.save();
    this.ctx.fillStyle = color;
    for (let y = 0; y < h; y += spacing) {
      this.ctx.fillRect(0, y, w, 1);
    }
    this.ctx.restore();
  }

  applyHologram(w, h) {
    this.ctx.save();
    this.ctx.fillStyle = 'rgba(0, 240, 255, 0.15)';
    this.ctx.fillRect(0, 0, w, h);

    const laserY = (this.frameCount * 5) % (h + 100) - 50;
    const laserGrad = this.ctx.createLinearGradient(0, laserY - 20, 0, laserY + 20);
    laserGrad.addColorStop(0, 'rgba(0, 255, 255, 0)');
    laserGrad.addColorStop(0.5, 'rgba(0, 255, 255, 0.8)');
    laserGrad.addColorStop(1, 'rgba(0, 255, 255, 0)');

    this.ctx.fillStyle = laserGrad;
    this.ctx.fillRect(0, laserY - 20, w, 40);

    this.ctx.restore();
    this.applyCRTScanlines(w, h, 'rgba(0, 200, 255, 0.15)', 3);
  }

  applyBokehParticles(w, h) {
    this.ctx.save();
    this.ctx.globalCompositeOperation = 'screen';

    for (let i = 0; i < 20; i++) {
      const speed = (i + 1) * 0.8;
      const x = ((i * 137 + this.frameCount * speed) % (w + 100)) - 50;
      const y = ((i * 219 + Math.sin(this.frameCount * 0.02 + i) * 80) % (h + 100)) - 50;
      const r = 20 + (i % 5) * 15;

      const grad = this.ctx.createRadialGradient(x, y, 0, x, y, r);
      const hue = (i * 45 + this.frameCount) % 360;
      grad.addColorStop(0, `hsla(${hue}, 90%, 75%, 0.6)`);
      grad.addColorStop(0.7, `hsla(${hue}, 80%, 50%, 0.2)`);
      grad.addColorStop(1, 'transparent');

      this.ctx.fillStyle = grad;
      this.ctx.beginPath();
      this.ctx.arc(x, y, r, 0, Math.PI * 2);
      this.ctx.fill();
    }

    this.ctx.restore();
  }

  applyFisheyeDistortion(w, h) {
    this.ctx.save();
    const cx = w / 2;
    const cy = h / 2;
    const r = Math.min(w, h) * 0.55;

    const grad = this.ctx.createRadialGradient(cx, cy, r * 0.7, cx, cy, r);
    grad.addColorStop(0, 'transparent');
    grad.addColorStop(1, '#000000');

    this.ctx.fillStyle = grad;
    this.ctx.fillRect(0, 0, w, h);
    this.ctx.restore();
  }

  applyGlitchAndChromatic(w, h) {
    const glitchAmount = (this.settings.glitch / 100) || (this.activePreset === 'glitch' ? 0.6 : 0);
    const chromaticAmount = (this.settings.chromatic / 100) || (this.activePreset === 'glitch' ? 0.5 : 0);

    if (glitchAmount <= 0 && chromaticAmount <= 0) return;

    this.ctx.save();

    if (chromaticAmount > 0) {
      const shift = Math.floor(chromaticAmount * 25);
      this.offscreenCtx.drawImage(this.canvas, 0, 0);
      this.ctx.globalCompositeOperation = 'screen';
      this.ctx.drawImage(this.offscreenCanvas, shift, 0, w - shift, h, 0, 0, w - shift, h);
      this.ctx.drawImage(this.offscreenCanvas, 0, 0, w - shift, h, shift, 0, w - shift, h);
    }

    if (glitchAmount > 0 && Math.random() < glitchAmount * 0.7) {
      const numSlices = Math.floor(Math.random() * 5 * glitchAmount) + 1;
      
      for (let i = 0; i < numSlices; i++) {
        const sliceY = Math.floor(Math.random() * (h - 40));
        const sliceH = Math.floor(Math.random() * 30) + 10;
        const offsetX = (Math.random() - 0.5) * 60 * glitchAmount;

        this.ctx.drawImage(this.canvas, 0, sliceY, w, sliceH, offsetX, sliceY, w, sliceH);
      }
    }

    this.ctx.restore();
  }

  applyVignette(w, h, intensityPercent = 50) {
    this.ctx.save();
    const cx = w / 2;
    const cy = h / 2;
    const outerRadius = Math.sqrt(cx * cx + cy * cy);
    const factor = intensityPercent / 100;

    const grad = this.ctx.createRadialGradient(cx, cy, outerRadius * (1 - factor * 0.7), cx, cy, outerRadius);
    grad.addColorStop(0, 'transparent');
    grad.addColorStop(1, `rgba(0, 0, 0, ${0.85 * factor})`);

    this.ctx.fillStyle = grad;
    this.ctx.fillRect(0, 0, w, h);
    this.ctx.restore();
  }

  applyFilmGrain(w, h, intensityPercent = 30) {
    this.ctx.save();
    const factor = intensityPercent / 100;
    const grainCanvas = document.createElement('canvas');
    grainCanvas.width = 120;
    grainCanvas.height = 120;
    const gCtx = grainCanvas.getContext('2d');
    const imgData = gCtx.createImageData(120, 120);
    const data = imgData.data;

    for (let i = 0; i < data.length; i += 4) {
      const noise = Math.random() * 255;
      data[i] = noise;
      data[i + 1] = noise;
      data[i + 2] = noise;
      data[i + 3] = Math.floor(noise * 0.25 * factor);
    }
    gCtx.putImageData(imgData, 0, 0);

    const pattern = this.ctx.createPattern(grainCanvas, 'repeat');
    this.ctx.fillStyle = pattern;
    this.ctx.fillRect(0, 0, w, h);
    this.ctx.restore();
  }
}
