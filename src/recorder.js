// Photo Snapshot & Video Recorder Controller

import { sounds } from './audio.js';

export class MediaCaptureController {
  constructor(canvasElement, onMediaCaptured) {
    this.canvas = canvasElement;
    this.onMediaCaptured = onMediaCaptured;
    this.mediaRecorder = null;
    this.recordedChunks = [];
    this.isRecording = false;
    this.recordStartTime = 0;
    this.timerInterval = null;
  }

  // Take photo snapshot from canvas
  takePhoto(options = { timer: 0 }) {
    return new Promise((resolve) => {
      let countdown = options.timer || 0;
      
      const executeSnap = () => {
        sounds.playShutter();

        // Flash UI animation callback
        const flashEl = document.getElementById('flash-overlay');
        if (flashEl) {
          flashEl.classList.add('flash-active');
          setTimeout(() => flashEl.classList.remove('flash-active'), 300);
        }

        // Convert canvas to image blob
        this.canvas.toBlob((blob) => {
          if (!blob) return resolve(null);
          
          const mediaItem = {
            id: 'photo_' + Date.now(),
            type: 'image',
            blob: blob,
            url: URL.createObjectURL(blob),
            timestamp: new Date().toLocaleTimeString(),
            filename: `Webcam_Photo_${Date.now()}.png`
          };

          if (this.onMediaCaptured) {
            this.onMediaCaptured(mediaItem);
          }
          resolve(mediaItem);
        }, 'image/png', 0.95);
      };

      if (countdown > 0) {
        sounds.playBeep(false);
        const timerOverlay = document.getElementById('timer-overlay');
        if (timerOverlay) {
          timerOverlay.style.display = 'flex';
          timerOverlay.textContent = countdown;
        }

        const countInterval = setInterval(() => {
          countdown--;
          if (countdown > 0) {
            sounds.playBeep(false);
            if (timerOverlay) timerOverlay.textContent = countdown;
          } else {
            clearInterval(countInterval);
            sounds.playBeep(true);
            if (timerOverlay) timerOverlay.style.display = 'none';
            executeSnap();
          }
        }, 1000);
      } else {
        executeSnap();
      }
    });
  }

  // Toggle video recording
  toggleVideoRecord(onTimerUpdate) {
    if (this.isRecording) {
      return this.stopRecording();
    } else {
      return this.startRecording(onTimerUpdate);
    }
  }

  startRecording(onTimerUpdate) {
    return new Promise((resolve, reject) => {
      try {
        const stream = this.canvas.captureStream(60);
        
        let options = { mimeType: 'video/webm;codecs=vp9,opus' };
        if (!MediaRecorder.isTypeSupported(options.mimeType)) {
          options = { mimeType: 'video/webm;codecs=vp8,opus' };
        }
        if (!MediaRecorder.isTypeSupported(options.mimeType)) {
          options = { mimeType: 'video/webm' };
        }
        if (!MediaRecorder.isTypeSupported(options.mimeType)) {
          options = {}; // Browser default fallback
        }

        this.mediaRecorder = new MediaRecorder(stream, options);
        this.recordedChunks = [];

        this.mediaRecorder.ondataavailable = (event) => {
          if (event.data && event.data.size > 0) {
            this.recordedChunks.push(event.data);
          }
        };

        this.mediaRecorder.onstop = () => {
          const blob = new Blob(this.recordedChunks, { type: this.mediaRecorder.mimeType || 'video/webm' });
          const mediaItem = {
            id: 'video_' + Date.now(),
            type: 'video',
            blob: blob,
            url: URL.createObjectURL(blob),
            timestamp: new Date().toLocaleTimeString(),
            filename: `Webcam_Record_${Date.now()}.webm`
          };

          if (this.onMediaCaptured) {
            this.onMediaCaptured(mediaItem);
          }
          resolve(mediaItem);
        };

        this.mediaRecorder.start(100);
        this.isRecording = true;
        this.recordStartTime = Date.now();
        sounds.playRecordToggle(true);

        // Timer counter updates
        if (onTimerUpdate) {
          this.timerInterval = setInterval(() => {
            const elapsedMs = Date.now() - this.recordStartTime;
            const seconds = Math.floor(elapsedMs / 1000) % 60;
            const minutes = Math.floor(elapsedMs / 60000);
            const formatted = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
            onTimerUpdate(formatted);
          }, 1000);
          onTimerUpdate('00:00');
        }

      } catch (err) {
        console.error("Failed to start MediaRecorder:", err);
        this.isRecording = false;
        reject(err);
      }
    });
  }

  stopRecording() {
    if (!this.mediaRecorder || !this.isRecording) return Promise.resolve(null);

    return new Promise((resolve) => {
      this.isRecording = false;
      sounds.playRecordToggle(false);

      if (this.timerInterval) {
        clearInterval(this.timerInterval);
        this.timerInterval = null;
      }

      this.mediaRecorder.onstop = () => {
        const mime = this.mediaRecorder.mimeType || 'video/webm';
        const blob = new Blob(this.recordedChunks, { type: mime });
        const mediaItem = {
          id: 'video_' + Date.now(),
          type: 'video',
          blob: blob,
          url: URL.createObjectURL(blob),
          timestamp: new Date().toLocaleTimeString(),
          filename: `Webcam_Record_${Date.now()}.webm`
        };

        if (this.onMediaCaptured) {
          this.onMediaCaptured(mediaItem);
        }
        resolve(mediaItem);
      };

      this.mediaRecorder.stop();
    });
  }
}
