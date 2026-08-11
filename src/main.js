// Main Application Orchestrator with AI Head Tracking & Precision AR

import { 
  createIcons, Camera, Aperture, Zap, Film, Code, Flame, Eye, Palette, 
  Gamepad2, Tv, Activity, Radio, Sparkles, Disc, Sliders, Video, 
  FlipHorizontal, Grid, Image, Bookmark, Trash2, Glasses, Cpu, Ban, Scan, 
  HardHat, Crown, UserCheck, Save, RotateCcw, Skull, Shield, Sun, User 
} from 'lucide';
import { CameraController } from './camera.js';
import { FilterEngine } from './filterEngine.js';
import { FaceTracker } from './faceTracker.js';
import { PRESETS, PresetManager } from './presets.js';
import { MediaCaptureController } from './recorder.js';
import { GalleryController } from './gallery.js';

class CyberCamApp {
  constructor() {
    this.videoEl = document.getElementById('webcam-video');
    this.canvasEl = document.getElementById('filter-canvas');
    this.timerOverlay = document.getElementById('timer-overlay');
    this.gridOverlay = document.getElementById('grid-overlay');

    this.presetManager = new PresetManager();
    this.cameraController = null;
    this.filterEngine = null;
    this.faceTracker = null;
    this.mediaRecorder = null;
    this.galleryController = null;

    this.timerSeconds = 0; // 0, 3, 5, 10
  }

  async init() {
    // 1. Initialize Lucide vector icons
    this.renderLucideIcons();

    // 2. Instantiate core modules
    this.filterEngine = new FilterEngine(this.canvasEl, this.videoEl);
    this.faceTracker = new FaceTracker(this.videoEl);
    this.filterEngine.setFaceTracker(this.faceTracker);

    this.cameraController = new CameraController(
      this.videoEl,
      (streamInfo) => this.onCameraReady(streamInfo),
      (err) => this.onCameraError(err)
    );

    this.galleryController = new GalleryController(
      document.getElementById('gallery-container'),
      document.getElementById('media-modal')
    );

    this.mediaRecorder = new MediaCaptureController(
      this.canvasEl,
      (mediaItem) => {
        this.galleryController.addItem(mediaItem);
        this.showToast(`${mediaItem.type === 'image' ? 'Snapshot' : 'Video Clip'} saved to gallery`);
      }
    );

    // 3. Setup UI Controls & Event Listeners
    this.setupUI();
    this.renderPresets();
    this.setupSliders();
    this.setupARProps();

    // 4. Start Camera Stream & Canvas Filter Loop
    await this.cameraController.startCamera();
    this.filterEngine.start();

    // 5. Load AI Face Tracking Models
    this.loadFaceTrackingAI();

    // 6. Start FPS monitor interval update
    setInterval(() => {
      const fpsBadge = document.getElementById('fps-badge');
      if (fpsBadge && this.filterEngine) {
        fpsBadge.textContent = `${this.filterEngine.fps} FPS`;
      }
    }, 500);
  }

  renderLucideIcons() {
    createIcons({
      icons: {
        Camera, Aperture, Zap, Film, Code, Flame, Eye, Palette,
        Gamepad2, Tv, Activity, Radio, Sparkles, Disc, Sliders, Video,
        FlipHorizontal, Grid, Image, Bookmark, Trash2, Glasses, Cpu,
        Ban, Scan, HardHat, Crown, UserCheck, Save, RotateCcw, Skull, Shield, Sun, User
      }
    });
  }

  async loadFaceTrackingAI() {
    const aiBadge = document.getElementById('ai-track-badge');
    if (aiBadge) {
      aiBadge.innerHTML = `<i data-lucide="cpu" style="width: 14px; height: 14px;"></i> Face Tracking: Loading...`;
      this.renderLucideIcons();
    }

    await this.faceTracker.loadModels();
    this.faceTracker.startTracking();

    if (aiBadge) {
      aiBadge.innerHTML = `<i data-lucide="cpu" style="width: 14px; height: 14px;"></i> Face Tracking: Active`;
      this.renderLucideIcons();
      this.showToast('AI Precision Face Tracking active');
    }
  }

  onCameraReady(info) {
    const statusBadge = document.getElementById('stream-status');
    const resBadge = document.getElementById('res-badge');

    if (statusBadge) {
      statusBadge.innerHTML = `<span class="pulse-dot"></span> ${info.isDemo ? 'Demo Mode' : 'Live Stream'}`;
      statusBadge.className = `badge ${info.isDemo ? '' : 'badge-live'}`;
    }

    if (resBadge) {
      resBadge.textContent = `${info.width}x${info.height}`;
    }

    this.populateCameraDevices();
  }

  onCameraError(err) {
    this.showToast('Camera access offline. Operating in demo mode.', 'warning');
  }

  async populateCameraDevices() {
    const select = document.getElementById('camera-select');
    if (!select) return;

    const devices = await this.cameraController.getDevices();
    select.innerHTML = '<option value="">Default Camera</option>';
    
    devices.forEach((device, idx) => {
      const option = document.createElement('option');
      option.value = device.deviceId;
      option.textContent = device.label || `Camera Device ${idx + 1}`;
      select.appendChild(option);
    });
  }

  setupUI() {
    // Camera Select
    const cameraSelect = document.getElementById('camera-select');
    if (cameraSelect) {
      cameraSelect.addEventListener('change', (e) => {
        this.cameraController.startCamera(e.target.value);
      });
    }

    // Resolution Select
    const resSelect = document.getElementById('resolution-select');
    if (resSelect) {
      resSelect.addEventListener('change', (e) => {
        this.cameraController.startCamera(null, e.target.value);
      });
    }

    // Mirror Toggle Button
    const btnMirror = document.getElementById('btn-mirror');
    if (btnMirror) {
      btnMirror.addEventListener('click', () => {
        const isMirrored = this.cameraController.toggleMirror();
        this.filterEngine.isMirrored = isMirrored;
        btnMirror.classList.toggle('active', isMirrored);
        this.showToast(`Mirror mode ${isMirrored ? 'Enabled' : 'Disabled'}`);
      });
      btnMirror.classList.add('active');
    }

    // Rule of Thirds Grid Toggle
    const btnGrid = document.getElementById('btn-grid');
    if (btnGrid) {
      btnGrid.addEventListener('click', () => {
        const isVisible = this.gridOverlay.style.display === 'block';
        this.gridOverlay.style.display = isVisible ? 'none' : 'block';
        btnGrid.classList.toggle('active', !isVisible);
      });
    }

    // Countdown Timer Toggle
    const btnTimer = document.getElementById('btn-timer-toggle');
    const timerLabel = document.getElementById('timer-label');
    if (btnTimer && timerLabel) {
      const timers = [0, 3, 5, 10];
      let timerIdx = 0;

      btnTimer.addEventListener('click', () => {
        timerIdx = (timerIdx + 1) % timers.length;
        this.timerSeconds = timers[timerIdx];
        timerLabel.textContent = this.timerSeconds === 0 ? 'OFF' : `${this.timerSeconds}s`;
        btnTimer.classList.toggle('active', this.timerSeconds > 0);
        this.showToast(`Snapshot timer: ${this.timerSeconds === 0 ? 'Off' : this.timerSeconds + 's'}`);
      });
    }

    // Shutter Photo Snapshot
    const btnShutter = document.getElementById('btn-shutter');
    if (btnShutter) {
      btnShutter.addEventListener('click', () => {
        this.mediaRecorder.takePhoto({ timer: this.timerSeconds });
      });
    }

    // Record Video Clip Button
    const btnRecord = document.getElementById('btn-record');
    const recTimer = document.getElementById('rec-timer');
    if (btnRecord) {
      btnRecord.addEventListener('click', async () => {
        if (this.mediaRecorder.isRecording) {
          await this.mediaRecorder.stopRecording();
          btnRecord.classList.remove('recording');
          recTimer.style.display = 'none';
        } else {
          try {
            await this.mediaRecorder.startRecording((timeStr) => {
              recTimer.textContent = timeStr;
            });
            btnRecord.classList.add('recording');
            recTimer.style.display = 'block';
            this.showToast('Recording video stream...');
          } catch (e) {
            this.showToast('Failed to start recording', 'error');
          }
        }
      });
    }

    // AI Face Tracking Toggle
    const toggleFaceTrack = () => {
      const isAuto = !this.filterEngine.isAutoFaceTrack;
      this.filterEngine.isAutoFaceTrack = isAuto;

      const aiBadge = document.getElementById('ai-track-badge');
      const drawerBtn = document.getElementById('btn-toggle-facetrack');

      if (aiBadge) {
        aiBadge.innerHTML = `<i data-lucide="cpu" style="width: 14px; height: 14px;"></i> Face Tracking: ${isAuto ? 'Active' : 'Disabled'}`;
        aiBadge.style.opacity = isAuto ? '1' : '0.5';
        this.renderLucideIcons();
      }
      if (drawerBtn) {
        drawerBtn.textContent = isAuto ? 'ENABLED' : 'DISABLED';
      }
      this.showToast(`Face Tracking ${isAuto ? 'Enabled' : 'Disabled'}`);
    };

    document.getElementById('ai-track-badge')?.addEventListener('click', toggleFaceTrack);
    document.getElementById('btn-toggle-facetrack')?.addEventListener('click', toggleFaceTrack);

    // Drawer Toggle Buttons
    this.setupDrawerToggles();

    // Modal Close Button
    const btnCloseModal = document.getElementById('btn-close-modal');
    if (btnCloseModal) {
      btnCloseModal.addEventListener('click', () => {
        this.galleryController.closeModal();
      });
    }
  }

  setupDrawerToggles() {
    const btnPresets = document.getElementById('btn-toggle-presets');
    const btnProps = document.getElementById('btn-toggle-props');
    const btnSliders = document.getElementById('btn-toggle-sliders');
    const btnGallery = document.getElementById('btn-toggle-gallery');

    const drawerPresets = document.getElementById('drawer-presets');
    const drawerProps = document.getElementById('drawer-props');
    const drawerSliders = document.getElementById('drawer-sliders');
    const drawerGallery = document.getElementById('drawer-gallery');

    const closeAllDrawers = () => {
      [drawerPresets, drawerProps, drawerSliders, drawerGallery].forEach(d => d && d.classList.remove('open'));
      [btnPresets, btnProps, btnSliders, btnGallery].forEach(b => b && b.classList.remove('active'));
    };

    const toggleDrawer = (drawer, btn) => {
      const isOpen = drawer.classList.contains('open');
      closeAllDrawers();
      if (!isOpen) {
        drawer.classList.add('open');
        btn.classList.add('active');
      }
    };

    if (btnPresets && drawerPresets) {
      btnPresets.addEventListener('click', () => toggleDrawer(drawerPresets, btnPresets));
      document.getElementById('btn-close-presets')?.addEventListener('click', closeAllDrawers);
    }

    if (btnProps && drawerProps) {
      btnProps.addEventListener('click', () => toggleDrawer(drawerProps, btnProps));
      document.getElementById('btn-close-props')?.addEventListener('click', closeAllDrawers);
    }

    if (btnSliders && drawerSliders) {
      btnSliders.addEventListener('click', () => toggleDrawer(drawerSliders, btnSliders));
      document.getElementById('btn-close-sliders')?.addEventListener('click', closeAllDrawers);
    }

    if (btnGallery && drawerGallery) {
      btnGallery.addEventListener('click', () => toggleDrawer(drawerGallery, btnGallery));
      document.getElementById('btn-close-gallery')?.addEventListener('click', closeAllDrawers);
    }
  }

  setupARProps() {
    const grid = document.getElementById('props-grid');
    if (!grid) return;

    grid.querySelectorAll('.preset-card').forEach(card => {
      card.addEventListener('click', () => {
        const propId = card.dataset.prop;
        this.filterEngine.setProp(propId);

        grid.querySelectorAll('.preset-card').forEach(c => c.classList.remove('active'));
        card.classList.add('active');

        const title = card.querySelector('.preset-card-title')?.textContent || 'Overlay';
        this.showToast(`Active Overlay: ${title}`);
      });
    });

    // AR Transform Sliders
    const sliderY = document.getElementById('slider-propY');
    const sliderX = document.getElementById('slider-propX');
    const sliderScale = document.getElementById('slider-propScale');
    const sliderRot = document.getElementById('slider-propRotation');

    if (sliderY) {
      sliderY.addEventListener('input', (e) => {
        const val = Number(e.target.value);
        this.filterEngine.updatePropTransform('y', val);
        document.getElementById('val-propY').textContent = `${val}%`;
      });
    }

    if (sliderX) {
      sliderX.addEventListener('input', (e) => {
        const val = Number(e.target.value);
        this.filterEngine.updatePropTransform('x', val);
        document.getElementById('val-propX').textContent = `${val}%`;
      });
    }

    if (sliderScale) {
      sliderScale.addEventListener('input', (e) => {
        const raw = Number(e.target.value);
        const scaleVal = raw / 10;
        this.filterEngine.updatePropTransform('scale', scaleVal);
        document.getElementById('val-propScale').textContent = `${scaleVal.toFixed(1)}x`;
      });
    }

    if (sliderRot) {
      sliderRot.addEventListener('input', (e) => {
        const val = Number(e.target.value);
        this.filterEngine.updatePropTransform('rotation', val);
        document.getElementById('val-propRotation').textContent = `${val}°`;
      });
    }
  }

  renderPresets() {
    const grid = document.getElementById('preset-grid');
    if (!grid) return;

    const allPresets = this.presetManager.getAllPresets();

    grid.innerHTML = allPresets.map(preset => `
      <div class="preset-card ${preset.id === this.filterEngine.activePreset ? 'active' : ''}" data-id="${preset.id}">
        <div class="preset-card-icon">
          <i data-lucide="${preset.icon || 'sparkles'}"></i>
        </div>
        <div class="preset-card-title">${preset.name}</div>
        <div class="preset-card-cat">${preset.category}</div>
      </div>
    `).join('');

    this.renderLucideIcons();

    grid.querySelectorAll('.preset-card').forEach(card => {
      card.addEventListener('click', () => {
        const id = card.dataset.id;
        const selected = allPresets.find(p => p.id === id);
        if (selected) {
          this.filterEngine.setPreset(id, selected.defaults);
          this.syncSliderInputs();
          
          grid.querySelectorAll('.preset-card').forEach(c => c.classList.remove('active'));
          card.classList.add('active');
          this.showToast(`Applied preset: ${selected.name}`);
        }
      });
    });

    // Save Custom Preset
    const btnSaveCustom = document.getElementById('btn-save-custom');
    if (btnSaveCustom) {
      btnSaveCustom.onclick = () => {
        const name = prompt('Enter custom preset label:', 'Custom Grade 1');
        if (name) {
          const newPreset = this.presetManager.saveCustomPreset(name, this.filterEngine.settings);
          this.renderPresets();
          this.showToast(`Preset '${newPreset.name}' saved`);
        }
      };
    }
  }

  setupSliders() {
    const sliders = [
      'brightness', 'contrast', 'saturate', 'hueRotate', 'vignette', 
      'grain', 'glitch', 'chromatic', 'pixelate', 'sepia', 'invert', 'blur'
    ];

    sliders.forEach(key => {
      const input = document.getElementById(`slider-${key}`);
      const valLabel = document.getElementById(`val-${key}`);
      
      if (input) {
        input.addEventListener('input', (e) => {
          const val = Number(e.target.value);
          this.filterEngine.updateSetting(key, val);
          
          if (valLabel) {
            let unit = '%';
            if (key === 'hueRotate') unit = '°';
            if (key === 'blur' || key === 'pixelate') unit = 'px';
            valLabel.textContent = `${val}${unit}`;
          }
        });
      }
    });

    // Reset Sliders Button
    const btnReset = document.getElementById('btn-reset-sliders');
    if (btnReset) {
      btnReset.addEventListener('click', () => {
        this.filterEngine.setPreset('original');
        this.syncSliderInputs();
        this.renderPresets();
        this.showToast('Reset all parameters to default');
      });
    }
  }

  syncSliderInputs() {
    const s = this.filterEngine.settings;
    for (const key in s) {
      const input = document.getElementById(`slider-${key}`);
      const valLabel = document.getElementById(`val-${key}`);
      if (input) {
        input.value = s[key];
      }
      if (valLabel) {
        let unit = '%';
        if (key === 'hueRotate') unit = '°';
        if (key === 'blur' || key === 'pixelate') unit = 'px';
        valLabel.textContent = `${s[key]}${unit}`;
      }
    }
  }

  showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;

    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 2500);
  }
}

// Instantiate on DOM load
window.addEventListener('DOMContentLoaded', () => {
  const app = new CyberCamApp();
  app.init();
});
