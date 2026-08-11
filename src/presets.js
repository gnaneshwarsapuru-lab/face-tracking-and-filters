// Preset Definitions & Local Storage Custom Presets Manager

export const PRESETS = [
  {
    id: 'original',
    name: 'Original',
    category: 'Basic',
    icon: 'aperture',
    description: 'Clean camera feed with zero filter modifications.',
    defaults: { brightness: 100, contrast: 100, saturate: 100, hueRotate: 0, sepia: 0, invert: 0, blur: 0, vignette: 0, grain: 0, glitch: 0, pixelate: 1, chromatic: 0 }
  },
  {
    id: 'cyberpunk',
    name: 'Cyberpunk Neon',
    category: 'Sci-Fi',
    icon: 'zap',
    description: 'Futuristic cyan-magenta neon atmosphere with vibrant color contrast.',
    defaults: { brightness: 110, contrast: 135, saturate: 160, hueRotate: 310, sepia: 0, invert: 0, blur: 0, vignette: 40, grain: 15, glitch: 0, pixelate: 1, chromatic: 25 }
  },
  {
    id: 'vintage',
    name: 'Vintage Film 1970',
    category: 'Retro',
    icon: 'film',
    description: 'Nostalgic warm sepia tones with film grain texture and edge vignette.',
    defaults: { brightness: 105, contrast: 90, saturate: 80, hueRotate: 0, sepia: 45, invert: 0, blur: 0, vignette: 60, grain: 30, glitch: 0, pixelate: 1, chromatic: 0 }
  },
  {
    id: 'matrix',
    name: 'Matrix ASCII',
    category: 'Sci-Fi',
    icon: 'code',
    description: 'Streams bright green ASCII matrix character code based on image brightness.',
    defaults: { brightness: 120, contrast: 150, saturate: 100, hueRotate: 0, sepia: 0, invert: 0, blur: 0, vignette: 30, grain: 0, glitch: 0, pixelate: 1, chromatic: 0 }
  },
  {
    id: 'thermal',
    name: 'Thermal Vision',
    category: 'FX',
    icon: 'flame',
    description: 'Maps heat luminescence to a high-contrast rainbow spectrum.',
    defaults: { brightness: 100, contrast: 140, saturate: 150, hueRotate: 0, sepia: 0, invert: 0, blur: 0, vignette: 30, grain: 0, glitch: 0, pixelate: 1, chromatic: 0 }
  },
  {
    id: 'nightvision',
    name: 'Night Vision',
    category: 'FX',
    icon: 'eye',
    description: 'Green phosphor military scope with phosphor glow, noise grain & circular vignette.',
    defaults: { brightness: 130, contrast: 160, saturate: 200, hueRotate: 90, sepia: 0, invert: 0, blur: 0, vignette: 70, grain: 40, glitch: 0, pixelate: 1, chromatic: 0 }
  },
  {
    id: 'popart',
    name: 'Pop Art Duotone',
    category: 'Artistic',
    icon: 'palette',
    description: 'Bold dual-color high contrast pop art mapping.',
    defaults: { brightness: 110, contrast: 160, saturate: 180, hueRotate: 0, sepia: 0, invert: 0, blur: 0, vignette: 20, grain: 0, glitch: 0, pixelate: 1, chromatic: 0 }
  },
  {
    id: 'gameboy',
    name: 'Game Boy 8-Bit',
    category: 'Retro',
    icon: 'gamepad-2',
    description: 'Retro 4-color monochrome olive green screen with block pixelation.',
    defaults: { brightness: 110, contrast: 130, saturate: 100, hueRotate: 0, sepia: 0, invert: 0, blur: 0, vignette: 20, grain: 0, glitch: 0, pixelate: 4, chromatic: 0 }
  },
  {
    id: 'crt',
    name: 'CRT TV Scanlines',
    category: 'Retro',
    icon: 'tv',
    description: 'Analog cathoderay tube television monitor scanlines and subtle RGB glow.',
    defaults: { brightness: 105, contrast: 120, saturate: 120, hueRotate: 0, sepia: 0, invert: 0, blur: 0, vignette: 40, grain: 20, glitch: 10, pixelate: 1, chromatic: 15 }
  },
  {
    id: 'glitch',
    name: 'Cyber Glitch',
    category: 'Sci-Fi',
    icon: 'activity',
    description: 'Digital signal corruption with RGB split aberration and random horizontal slices.',
    defaults: { brightness: 100, contrast: 130, saturate: 140, hueRotate: 0, sepia: 0, invert: 0, blur: 0, vignette: 20, grain: 15, glitch: 60, pixelate: 1, chromatic: 50 }
  },
  {
    id: 'hologram',
    name: 'Sci-Fi Hologram',
    category: 'Sci-Fi',
    icon: 'radio',
    description: 'Cyan holographic projection feed with animated laser scanning line.',
    defaults: { brightness: 115, contrast: 120, saturate: 150, hueRotate: 180, sepia: 0, invert: 0, blur: 0, vignette: 50, grain: 10, glitch: 15, pixelate: 1, chromatic: 20 }
  },
  {
    id: 'bokeh',
    name: 'Floating Bokeh',
    category: 'Artistic',
    icon: 'sparkles',
    description: 'Dreamy floating neon light particles and soft focus glowing circles.',
    defaults: { brightness: 105, contrast: 105, saturate: 130, hueRotate: 0, sepia: 0, invert: 0, blur: 0, vignette: 30, grain: 0, glitch: 0, pixelate: 1, chromatic: 0 }
  },
  {
    id: 'fisheye',
    name: 'Fisheye Lens',
    category: 'FX',
    icon: 'disc',
    description: 'Wide-angle action camera barrel distortion simulation with dark outer ring.',
    defaults: { brightness: 100, contrast: 110, saturate: 110, hueRotate: 0, sepia: 0, invert: 0, blur: 0, vignette: 80, grain: 0, glitch: 0, pixelate: 1, chromatic: 10 }
  }
];

export class PresetManager {
  constructor() {
    this.customPresets = this.loadCustomPresets();
  }

  loadCustomPresets() {
    try {
      const stored = localStorage.getItem('webcam_custom_presets');
      return stored ? JSON.parse(stored) : [];
    } catch (e) {
      console.warn("Failed loading custom presets from storage:", e);
      return [];
    }
  }

  saveCustomPreset(name, settings) {
    const newPreset = {
      id: 'custom_' + Date.now(),
      name: name || `Custom ${this.customPresets.length + 1}`,
      category: 'Saved',
      icon: 'bookmark',
      description: 'User created filter combination.',
      defaults: { ...settings }
    };

    this.customPresets.push(newPreset);
    try {
      localStorage.setItem('webcam_custom_presets', JSON.stringify(this.customPresets));
    } catch (e) {
      console.warn("Failed saving preset:", e);
    }
    return newPreset;
  }

  deleteCustomPreset(id) {
    this.customPresets = this.customPresets.filter(p => p.id !== id);
    try {
      localStorage.setItem('webcam_custom_presets', JSON.stringify(this.customPresets));
    } catch (e) {
      console.warn("Failed deleting custom preset:", e);
    }
  }

  getAllPresets() {
    return [...PRESETS, ...this.customPresets];
  }
}
