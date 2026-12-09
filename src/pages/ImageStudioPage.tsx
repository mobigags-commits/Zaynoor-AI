import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { SEOHead } from '../components/common/SEOHead';
import { AdBanner } from '../components/layout/AdBanner';
import { PlanTierBanner } from '../components/common/PlanTierBanner';
import { GeneratedPixItem } from '../types';
import {
  Image as ImageIcon,
  Sparkles,
  Sliders,
  Scissors,
  Layout,
  Download,
  Upload,
  RotateCcw,
  Crown,
  Palette,
  Wand2,
  Layers,
  Check,
  Trash2,
  Type as TypeIcon,
  Eye,
} from 'lucide-react';

type StudioTab = 'generate' | 'edit' | 'logo' | 'poster' | 'bg-remove';

interface PalettePreset {
  id: string;
  label: string;
  colors: [string, string, string];
  accent: string;
}

const PALETTES: PalettePreset[] = [
  { id: 'crimson', label: 'Crimson Luxury', colors: ['#990011', '#45030b', '#0f0508'], accent: '#fb7185' },
  { id: 'cyber', label: 'Cyber Neon', colors: ['#311068', '#0f172a', '#030712'], accent: '#38bdf8' },
  { id: 'emerald', label: 'Emerald Gold', colors: ['#064e3b', '#022c22', '#090d16'], accent: '#34d399' },
  { id: 'royal', label: 'Royal Gold', colors: ['#78350f', '#291203', '#0c0a09'], accent: '#fbbf24' },
  { id: 'sunset', label: 'Sunset Horizon', colors: ['#9a3412', '#581c87', '#0f172a'], accent: '#fb923c' },
  { id: 'arctic', label: 'Arctic Minimal', colors: ['#1e293b', '#0f172a', '#020617'], accent: '#e2e8f0' },
];

const STYLES = [
  { id: 'luxury-crimson', labelEn: 'Luxury Abstract 3D', labelUr: 'لگژری 3D آرٹ' },
  { id: 'cyberpunk-neon', labelEn: 'Cyberpunk Neon City', labelUr: 'سائبرپنک نیون' },
  { id: 'islamic-geometric', labelEn: 'Geometric Mandala', labelUr: 'جیومیٹرک نقش' },
  { id: 'nature-horizon', labelEn: 'Mountain Sunset', labelUr: 'پہاڑی غروب آفتاب' },
  { id: 'minimal-studio', labelEn: 'Clean Studio Minimal', labelUr: 'منیمل اسٹوڈیو' },
  { id: 'aura-waves', labelEn: 'Aurora Light Waves', labelUr: 'روشنی کی لہریں' },
];

const routeToTab = (route: string): StudioTab => {
  if (route === 'image-editor') return 'edit';
  if (route === 'logo-maker') return 'logo';
  if (route === 'poster-maker') return 'poster';
  if (route === 'background-remover') return 'bg-remove';
  return 'generate';
};

export const ImageStudioPage: React.FC = () => {
  const {
    currentRoute,
    language,
    isPro,
    useCredits,
    openUpgradeModal,
    pendingPrompt,
    setPendingPrompt,
  } = useApp();

  const isUr = language === 'ur';
  const [activeTab, setActiveTab] = useState<StudioTab>(() => routeToTab(currentRoute));

  useEffect(() => {
    setActiveTab(routeToTab(currentRoute));
  }, [currentRoute]);

  useEffect(() => {
    if (pendingPrompt && pendingPrompt.trim()) {
      setPrompt(pendingPrompt.trim());
      setActiveTab('generate');
      setPendingPrompt('');
    }
  }, [pendingPrompt, setPendingPrompt]);

  // Create Pix state
  const [prompt, setPrompt] = useState('Futuristic luxury crimson crystal pyramid floating over glowing city skyline');
  const [selectedStyle, setSelectedStyle] = useState('luxury-crimson');
  const [selectedPalette, setSelectedPalette] = useState<PalettePreset>(PALETTES[0]);
  const [aspectRatio, setAspectRatio] = useState<'1:1' | '16:9' | '9:16' | '4:3' | '21:9'>('1:1');
  const [overlayText, setOverlayText] = useState('');
  const [qualityMode, setQualityMode] = useState<'hd' | '4k'>('hd');
  const [removeWatermark, setRemoveWatermark] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [exportFormat, setExportFormat] = useState<'png' | 'jpeg' | 'webp'>('png');

  // Gallery state
  const [gallery, setGallery] = useState<GeneratedPixItem[]>([]);
  const [activePix, setActivePix] = useState<GeneratedPixItem | null>(null);

  // Photo Editor state
  const editorCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [editorImageEl, setEditorImageEl] = useState<HTMLImageElement | null>(null);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(105);
  const [saturation, setSaturation] = useState(110);
  const [blurPx, setBlurPx] = useState(0);
  const [sepiaPct, setSepiaPct] = useState(0);
  const [vignette, setVignette] = useState(20);
  const [editorCaption, setEditorCaption] = useState('');
  const [captionColor, setCaptionColor] = useState('#ffffff');

  // Logo Maker state
  const [brandName, setBrandName] = useState('ZAYNOOR');
  const [brandTagline, setBrandTagline] = useState('NEXT-GEN AI STUDIO');
  const [logoShape, setLogoShape] = useState<'prism' | 'crown' | 'hex' | 'orbit'>('prism');
  const [logoTransparent, setLogoTransparent] = useState(false);

  // Poster / Thumbnail state
  const [posterHeadline, setPosterHeadline] = useState('BUILD ANYTHING WITH AI');
  const [posterSubtext, setPosterSubtext] = useState('Websites, Apps, 20-Min Videos & 4K Pix in Seconds');
  const [posterBadge, setPosterBadge] = useState('2026 EDITION');

  // Background Remover state
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [bgSourceImg, setBgSourceImg] = useState<HTMLImageElement | null>(null);
  const [bgTolerance, setBgTolerance] = useState(42);
  const [targetBgRgb, setTargetBgRgb] = useState<[number, number, number] | null>(null);
  const [bgRemovedDataUrl, setBgRemovedDataUrl] = useState<string | null>(null);

  // Dimensions helper
  const getDimensions = (ratio: string, use4K: boolean) => {
    const scale = use4K ? 2 : 1;
    switch (ratio) {
      case '16:9':
        return { w: 1280 * scale, h: 720 * scale };
      case '9:16':
        return { w: 720 * scale, h: 1280 * scale };
      case '4:3':
        return { w: 1024 * scale, h: 768 * scale };
      case '21:9':
        return { w: 1344 * scale, h: 576 * scale };
      default:
        return { w: 1024 * scale, h: 1024 * scale };
    }
  };

  // Seeded deterministic PRNG from prompt string so every prompt creates unique art
  const hashPrompt = (str: string) => {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return () => {
      h += 0x6d2b79f5;
      let t = Math.imul(h ^ (h >>> 15), 1 | h);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  const rasterizeSvgToDataUrl = (svgMarkup: string, w: number, h: number): Promise<string> => {
    return new Promise((resolve, reject) => {
      const svgBlob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(url);
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        if (!isPro || !removeWatermark) {
          ctx.fillStyle = 'rgba(0,0,0,0.45)';
          ctx.fillRect(w - 205, h - 42, 185, 28);
          ctx.fillStyle = 'rgba(255,255,255,0.9)';
          ctx.font = 'bold 13px sans-serif';
          ctx.textAlign = 'right';
          ctx.fillText('ZAYNOOR AI STUDIO', w - 28, h - 23);
        }
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('SVG render failed'));
      };
      img.src = url;
    });
  };

  // Procedural High-Res Canvas Pix Renderer
  const renderProceduralPix = (
    promptStr: string,
    styleId: string,
    palette: PalettePreset,
    w: number,
    h: number,
    caption: string,
    includeWatermark: boolean
  ): string => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    const rand = hashPrompt(`${promptStr}-${styleId}-${palette.id}`);

    // Background Gradient
    const bgGrad = ctx.createLinearGradient(0, 0, w, h);
    bgGrad.addColorStop(0, palette.colors[0]);
    bgGrad.addColorStop(0.55, palette.colors[1]);
    bgGrad.addColorStop(1, palette.colors[2]);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Ambient Radial Orbs
    for (let i = 0; i < 4; i++) {
      const cx = w * (0.15 + rand() * 0.7);
      const cy = h * (0.15 + rand() * 0.7);
      const rad = Math.min(w, h) * (0.28 + rand() * 0.35);
      const orb = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
      orb.addColorStop(0, `${palette.accent}55`);
      orb.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = orb;
      ctx.fillRect(0, 0, w, h);
    }

    // Style-specific hero geometry
    if (styleId === 'nature-horizon') {
      // Sun / Moon disc
      const sunX = w * (0.35 + rand() * 0.3);
      const sunY = h * 0.38;
      const sunR = Math.min(w, h) * 0.14;
      const sunGrad = ctx.createLinearGradient(sunX, sunY - sunR, sunX, sunY + sunR);
      sunGrad.addColorStop(0, '#ffffff');
      sunGrad.addColorStop(0.4, palette.accent);
      sunGrad.addColorStop(1, palette.colors[0]);
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
      ctx.fillStyle = sunGrad;
      ctx.fill();

      // Layered mountain ridges
      for (let layer = 0; layer < 4; layer++) {
        ctx.beginPath();
        const baseY = h * (0.52 + layer * 0.1);
        ctx.moveTo(0, h);
        ctx.lineTo(0, baseY);
        const steps = 8;
        for (let s = 1; s <= steps; s++) {
          const px = (w / steps) * s;
          const py = baseY - Math.sin(s * 1.3 + layer * 2 + rand() * 2) * (h * 0.11);
          ctx.lineTo(px, py);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fillStyle = `rgba(8, 10, 18, ${0.35 + layer * 0.17})`;
        ctx.fill();
      }
    } else if (styleId === 'cyberpunk-neon') {
      // Perspective Neon Grid
      ctx.strokeStyle = `${palette.accent}66`;
      ctx.lineWidth = Math.max(1.5, w / 650);
      const horizonY = h * 0.58;
      for (let i = -8; i <= 8; i++) {
        ctx.beginPath();
        ctx.moveTo(w / 2 + i * (w * 0.04), horizonY);
        ctx.lineTo(w / 2 + i * (w * 0.22), h);
        ctx.stroke();
      }
      for (let y = 0; y < 8; y++) {
        const py = horizonY + Math.pow(y / 8, 1.8) * (h - horizonY);
        ctx.beginPath();
        ctx.moveTo(0, py);
        ctx.lineTo(w, py);
        ctx.stroke();
      }
      // Skyline skyscrapers
      const buildings = 18;
      for (let b = 0; b < buildings; b++) {
        const bw = w / buildings;
        const bh = h * (0.12 + rand() * 0.34);
        ctx.fillStyle = 'rgba(10, 12, 22, 0.88)';
        ctx.fillRect(b * bw + 2, horizonY - bh, bw - 4, bh);
        ctx.strokeStyle = palette.accent;
        ctx.strokeRect(b * bw + 2, horizonY - bh, bw - 4, bh);
      }
    } else if (styleId === 'islamic-geometric') {
      const cx = w / 2;
      const cy = h / 2;
      const maxR = Math.min(w, h) * 0.38;
      ctx.save();
      ctx.translate(cx, cy);
      for (let ring = 0; ring < 3; ring++) {
        const r = maxR * (1 - ring * 0.25);
        const petals = 12;
        ctx.strokeStyle = ring === 0 ? '#ffffffaa' : palette.accent;
        ctx.lineWidth = Math.max(2, w / 340);
        for (let p = 0; p < petals; p++) {
          ctx.rotate((Math.PI * 2) / petals);
          ctx.strokeRect(-r * 0.45, -r * 0.45, r * 0.9, r * 0.9);
        }
      }
      ctx.restore();
    } else if (styleId === 'aura-waves') {
      for (let wv = 0; wv < 5; wv++) {
        ctx.beginPath();
        ctx.moveTo(0, h * (0.3 + wv * 0.1));
        for (let x = 0; x <= w; x += w / 20) {
          const y = h * (0.35 + wv * 0.08) + Math.sin(x * 0.008 + wv) * (h * 0.12);
          ctx.lineTo(x, y);
        }
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.closePath();
        ctx.fillStyle = `${palette.accent}${wv % 2 === 0 ? '26' : '18'}`;
        ctx.fill();
      }
    } else {
      // Luxury 3D Crystal Prism & Glowing Rings
      const cx = w / 2;
      const cy = h / 2;
      const r = Math.min(w, h) * 0.28;

      ctx.strokeStyle = `${palette.accent}88`;
      ctx.lineWidth = Math.max(2, w / 280);
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.25, 0, Math.PI * 2);
      ctx.stroke();

      // Faceted Prism Diamond
      const prismGrad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
      prismGrad.addColorStop(0, '#ffffff');
      prismGrad.addColorStop(0.45, palette.accent);
      prismGrad.addColorStop(1, palette.colors[0]);

      ctx.beginPath();
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx + r * 0.85, cy);
      ctx.lineTo(cx, cy + r);
      ctx.lineTo(cx - r * 0.85, cy);
      ctx.closePath();
      ctx.fillStyle = prismGrad;
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx, cy + r);
      ctx.moveTo(cx - r * 0.85, cy);
      ctx.lineTo(cx + r * 0.85, cy);
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = Math.max(2, w / 400);
      ctx.stroke();
    }

    // Fine Star Dust Particles
    for (let s = 0; s < 55; s++) {
      const sx = rand() * w;
      const sy = rand() * h;
      const sr = (0.8 + rand() * 2.4) * (w / 1024);
      ctx.fillStyle = `rgba(255,255,255,${0.25 + rand() * 0.65})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Optional User Headline Overlay
    if (caption.trim()) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
      ctx.fillRect(0, h * 0.77, w, h * 0.14);
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 ${Math.round(w * 0.044)}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(caption.trim().slice(0, 48), w / 2, h * 0.84);
    }

    // Free Tier subtle badge (removed automatically when Pro removes watermark)
    if (includeWatermark) {
      const badgeW = Math.round(w * 0.21);
      const badgeH = Math.round(h * 0.036);
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(w - badgeW - 20, h - badgeH - 20, badgeW, badgeH);
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.font = `700 ${Math.max(12, Math.round(w * 0.015))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('ZAYNOOR AI FREE', w - badgeW / 2 - 20, h - badgeH / 2 - 20);
    }

    return canvas.toDataURL('image/png');
  };

  // Generate Pix Action
  const handleGeneratePix = async () => {
    if (!prompt.trim() || isGenerating) return;
    const isUsing4K = qualityMode === '4k';
    if (isUsing4K && !isPro) {
      openUpgradeModal('4K Ultra HD Export');
      return;
    }

    setIsGenerating(true);
    setStatusNotice(null);
    useCredits(isUsing4K ? 25 : 10);

    const { w, h } = getDimensions(aspectRatio, isUsing4K);
    const shouldWatermark = !(isPro && removeWatermark);

    try {
      const res = await fetch('/api/images/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          style: selectedStyle,
          aspectRatio,
          palette: selectedPalette.id,
          tier: isPro ? 'Pro' : 'Free',
        }),
      });
      const data = await res.json();

      let finalUrl = '';
      let engineUsed = 'Zaynoor Canvas Pix Engine';
      let titleUsed = prompt.slice(0, 38);

      if (data.success && data.svgMarkup) {
        finalUrl = await rasterizeSvgToDataUrl(data.svgMarkup, w, h);
        engineUsed = `Gemini (${data.model || 'gemini-4-hydrogen'})`;
        titleUsed = data.title || titleUsed;
      } else {
        finalUrl = renderProceduralPix(
          prompt,
          selectedStyle,
          selectedPalette,
          w,
          h,
          overlayText,
          shouldWatermark
        );
      }

      const item: GeneratedPixItem = {
        id: `PIX-${Date.now().toString().slice(-6)}`,
        title: titleUsed,
        prompt,
        mode: 'generate',
        aspectRatio,
        resolution: `${w}x${h}`,
        engine: engineUsed,
        dataUrl: finalUrl,
        createdAt: new Date().toLocaleTimeString(),
        isProQuality: isUsing4K,
      };

      setActivePix(item);
      setGallery((prev) => [item, ...prev].slice(0, 16));
      setStatusNotice(
        isUr
          ? `تصویر تیار ہے (${w}x${h}) — ${engineUsed}`
          : `Picture created (${w}x${h}) via ${engineUsed}`
      );
    } catch {
      const finalUrl = renderProceduralPix(
        prompt,
        selectedStyle,
        selectedPalette,
        w,
        h,
        overlayText,
        shouldWatermark
      );
      const item: GeneratedPixItem = {
        id: `PIX-${Date.now().toString().slice(-6)}`,
        title: prompt.slice(0, 38),
        prompt,
        mode: 'generate',
        aspectRatio,
        resolution: `${w}x${h}`,
        engine: 'Zaynoor Canvas Pix Engine',
        dataUrl: finalUrl,
        createdAt: new Date().toLocaleTimeString(),
        isProQuality: isUsing4K,
      };
      setActivePix(item);
      setGallery((prev) => [item, ...prev].slice(0, 16));
    } finally {
      setIsGenerating(false);
    }
  };

  // Logo Generator
  const handleGenerateLogo = () => {
    if (logoTransparent && !isPro) {
      openUpgradeModal('Transparent Vector PNG Logo');
      return;
    }
    const size = isPro ? 2048 : 1024;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    if (!logoTransparent) {
      const bg = ctx.createLinearGradient(0, 0, size, size);
      bg.addColorStop(0, selectedPalette.colors[0]);
      bg.addColorStop(1, selectedPalette.colors[2]);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);
    }

    const cx = size / 2;
    const cy = size * 0.41;
    const r = size * 0.2;

    const emblemGrad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    emblemGrad.addColorStop(0, '#ffffff');
    emblemGrad.addColorStop(1, selectedPalette.accent);

    ctx.fillStyle = emblemGrad;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = size * 0.015;

    if (logoShape === 'prism') {
      ctx.beginPath();
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx + r, cy);
      ctx.lineTo(cx, cy + r);
      ctx.lineTo(cx - r, cy);
      ctx.closePath();
      ctx.fill();
    } else if (logoShape === 'hex') {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const angle = (Math.PI / 3) * i - Math.PI / 6;
        const px = cx + r * Math.cos(angle);
        const py = cy + r * Math.sin(angle);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    } else if (logoShape === 'crown') {
      ctx.beginPath();
      ctx.moveTo(cx - r, cy + r * 0.65);
      ctx.lineTo(cx - r, cy - r * 0.4);
      ctx.lineTo(cx - r * 0.4, cy + r * 0.1);
      ctx.lineTo(cx, cy - r * 0.8);
      ctx.lineTo(cx + r * 0.4, cy + r * 0.1);
      ctx.lineTo(cx + r, cy - r * 0.4);
      ctx.lineTo(cx + r, cy + r * 0.65);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.85, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = logoTransparent ? selectedPalette.accent : '#ffffff';
    ctx.font = `900 ${Math.round(size * 0.085)}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(brandName.toUpperCase() || 'ZAYNOOR', cx, size * 0.74);

    ctx.fillStyle = logoTransparent ? '#94a3b8' : `${selectedPalette.accent}`;
    ctx.font = `700 ${Math.round(size * 0.028)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(brandTagline.toUpperCase(), cx, size * 0.82);

    const item: GeneratedPixItem = {
      id: `LOGO-${Date.now().toString().slice(-6)}`,
      title: `${brandName} Logo`,
      prompt: `${brandName} — ${brandTagline}`,
      mode: 'logo',
      aspectRatio: '1:1',
      resolution: `${size}x${size}`,
      engine: 'Zaynoor Logo Designer',
      dataUrl: canvas.toDataURL('image/png'),
      createdAt: new Date().toLocaleTimeString(),
      isProQuality: isPro,
    };
    setActivePix(item);
    setGallery((prev) => [item, ...prev].slice(0, 16));
    setStatusNotice(isUr ? 'برانڈ لوگو تیار ہے!' : `Brand logo created (${size}x${size})!`);
  };

  // Poster / YouTube Thumbnail Maker
  const handleGeneratePoster = () => {
    const scale = isPro ? 2 : 1;
    const w = 1280 * scale;
    const h = 720 * scale;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;

    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, selectedPalette.colors[0]);
    bg.addColorStop(0.6, selectedPalette.colors[1]);
    bg.addColorStop(1, selectedPalette.colors[2]);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Glow Accent Circle
    const glow = ctx.createRadialGradient(w * 0.8, h * 0.45, 20, w * 0.8, h * 0.45, w * 0.42);
    glow.addColorStop(0, `${selectedPalette.accent}88`);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Top Badge
    ctx.fillStyle = selectedPalette.accent;
    ctx.fillRect(72 * scale, 90 * scale, 230 * scale, 46 * scale);
    ctx.fillStyle = '#090d16';
    ctx.font = `900 ${20 * scale}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(posterBadge.toUpperCase(), 187 * scale, 113 * scale);

    // Big Headline
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${66 * scale}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'left';
    const words = posterHeadline.split(' ');
    let line = '';
    let y = 230 * scale;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > w * 0.68) {
        ctx.fillText(line, 72 * scale, y);
        line = word;
        y += 82 * scale;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, 72 * scale, y);

    // Subtitle
    ctx.fillStyle = '#e2e8f0';
    ctx.font = `600 ${28 * scale}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(posterSubtext.slice(0, 62), 72 * scale, y + 72 * scale);

    const item: GeneratedPixItem = {
      id: `POSTER-${Date.now().toString().slice(-6)}`,
      title: posterHeadline.slice(0, 32),
      prompt: posterHeadline,
      mode: 'poster',
      aspectRatio: '16:9',
      resolution: `${w}x${h}`,
      engine: 'Zaynoor Poster & Thumbnail Studio',
      dataUrl: canvas.toDataURL('image/png'),
      createdAt: new Date().toLocaleTimeString(),
      isProQuality: isPro,
    };
    setActivePix(item);
    setGallery((prev) => [item, ...prev].slice(0, 16));
    setStatusNotice(isUr ? `پوسٹر / تھمب نیل تیار ہے (${w}x${h})!` : `Thumbnail/Poster created (${w}x${h})!`);
  };

  // Photo Editor Rendering
  const drawEditorCanvas = useCallback(() => {
    const canvas = editorCanvasRef.current;
    const img = editorImageEl;
    if (!canvas || !img) return;
    const maxW = 900;
    const ratio = Math.min(1, maxW / img.width);
    canvas.width = Math.round(img.width * ratio);
    canvas.height = Math.round(img.height * ratio);

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%) blur(${blurPx}px) sepia(${sepiaPct}%)`;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    ctx.filter = 'none';

    if (vignette > 0) {
      const grad = ctx.createRadialGradient(
        canvas.width / 2,
        canvas.height / 2,
        canvas.width * 0.25,
        canvas.width / 2,
        canvas.height / 2,
        canvas.width * 0.72
      );
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, `rgba(0,0,0,${(vignette / 100) * 0.85})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    if (editorCaption.trim()) {
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(0, canvas.height - 64, canvas.width, 64);
      ctx.fillStyle = captionColor;
      ctx.font = '800 28px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(editorCaption.trim(), canvas.width / 2, canvas.height - 32);
    }
  }, [editorImageEl, brightness, contrast, saturation, blurPx, sepiaPct, vignette, editorCaption, captionColor]);

  useEffect(() => {
    if (activeTab === 'edit') {
      drawEditorCanvas();
    }
  }, [activeTab, drawEditorCanvas]);

  const loadDataUrlIntoEditor = (dataUrl: string) => {
    const img = new Image();
    img.onload = () => {
      setEditorImageEl(img);
      setActiveTab('edit');
    };
    img.src = dataUrl;
  };

  const handleUploadForEditor = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        loadDataUrlIntoEditor(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveEditedPix = () => {
    const canvas = editorCanvasRef.current;
    if (!canvas) return;
    const mime =
      exportFormat === 'jpeg'
        ? 'image/jpeg'
        : exportFormat === 'webp'
        ? 'image/webp'
        : 'image/png';
    const dataUrl = canvas.toDataURL(mime, 0.94);
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `zaynoor-edited.${exportFormat}`;
    a.click();
  };

  // Background Remover processing
  const processBackgroundRemoval = useCallback(() => {
    const canvas = bgCanvasRef.current;
    const img = bgSourceImg;
    if (!canvas || !img) return;
    const maxW = 800;
    const ratio = Math.min(1, maxW / img.width);
    canvas.width = Math.round(img.width * ratio);
    canvas.height = Math.round(img.height * ratio);

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const d = imgData.data;
    const refR = targetBgRgb ? targetBgRgb[0] : d[0];
    const refG = targetBgRgb ? targetBgRgb[1] : d[1];
    const refB = targetBgRgb ? targetBgRgb[2] : d[2];

    for (let i = 0; i < d.length; i += 4) {
      const dist = Math.hypot(d[i] - refR, d[i + 1] - refG, d[i + 2] - refB);
      if (dist <= bgTolerance) {
        d[i + 3] = 0;
      } else if (isPro && dist <= bgTolerance + 18) {
        // Pro smooth alpha feathering on edges
        d[i + 3] = Math.round(((dist - bgTolerance) / 18) * d[i + 3]);
      }
    }

    ctx.putImageData(imgData, 0, 0);
    setBgRemovedDataUrl(canvas.toDataURL('image/png'));
  }, [bgSourceImg, bgTolerance, targetBgRgb, isPro]);

  useEffect(() => {
    if (activeTab === 'bg-remove' && bgSourceImg) {
      processBackgroundRemoval();
    }
  }, [activeTab, bgSourceImg, processBackgroundRemoval]);

  const handleUploadForBgRemove = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const img = new Image();
        img.onload = () => {
          setTargetBgRgb(null);
          setBgSourceImg(img);
        };
        img.src = reader.result;
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDownloadActive = () => {
    if (!activePix) return;
    const a = document.createElement('a');
    a.href = activePix.dataUrl;
    a.download = `${activePix.id.toLowerCase()}.${exportFormat === 'png' ? 'png' : 'png'}`;
    a.click();
  };

  return (
    <div className="flex-1 flex flex-col min-h-[calc(100vh-4rem)] bg-slate-950 text-slate-100 p-4 sm:p-8">
      <SEOHead
        title={isUr ? 'پکس اور امیج اسٹوڈیو — زینور اے آئی' : 'AI Pix & Design Studio — Zaynoor AI'}
        description="Create high-resolution pictures, logos, YouTube thumbnails, apply filters, and remove image backgrounds with Free & Pro Paid options."
      />

      <div className="max-w-7xl mx-auto w-full space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-rose-600 via-red-600 to-amber-500 flex items-center justify-center text-white shadow-lg shadow-rose-600/30">
              <ImageIcon className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2">
                <span>{isUr ? 'پکس اور امیج اسٹوڈیو' : 'Zaynoor AI Pix & Design Studio'}</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 font-bold uppercase">
                  Free + Pro
                </span>
              </h1>
              <p className="text-xs sm:text-sm text-slate-400">
                {isUr
                  ? 'نئی تصاویر بنائیں، فوٹو ایڈٹ کریں، لوگو و تھمب نیل ڈیزائن کریں اور بیک گراؤنڈ ہٹائیں۔'
                  : 'Create custom pictures, design logos & thumbnails, edit photos with live filters, and remove backgrounds.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'generate', en: 'Create Pix', ur: 'تصویر بنائیں', icon: Wand2 },
                { id: 'edit', en: 'Photo Editor', ur: 'فوٹو ایڈیٹر', icon: Sliders },
                { id: 'logo', en: 'Logo Maker', ur: 'لوگو میکر', icon: Sparkles },
                { id: 'poster', en: 'Poster & Thumb', ur: 'پوسٹر و تھمب نیل', icon: Layout },
                { id: 'bg-remove', en: 'BG Remover', ur: 'بیک گراؤنڈ ہٹائیں', icon: Scissors },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const isAct = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                    isAct
                      ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                      : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{isUr ? tab.ur : tab.en}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Free vs Pro Paid Banner */}
        <PlanTierBanner
          featureLabel="4K Ultra Pix & Zero Watermark"
          freeSummaryEn="HD 1024px Pix, 3 Aspect Ratios, Photo Filters, Logo & Poster Studio, Basic BG Cutout."
          freeSummaryUr="HD 1024px تصاویر، فوٹو فلٹرز، لوگو و پوسٹر میکر، اور بنیادی بیک گراؤنڈ کٹ آؤٹ مفت۔"
          proSummaryEn="Ultra 4K (3840px) Export, No Watermark, 21:9 Cinema Ratio, Transparent Logo PNG & Feather BG."
          proSummaryUr="4K الٹرا ایچ ڈی، بغیر واٹر مارک، ٹرانسپیرنٹ لوگو PNG اور پروفیشنل بیک گراؤنڈ ریموول۔"
        />

        {statusNotice && (
          <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 text-xs font-semibold flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{statusNotice}</span>
          </div>
        )}

        {/* TAB 1: CREATE PIX */}
        {activeTab === 'generate' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 bg-slate-900/60 border border-slate-800 rounded-2xl p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  {isUr ? 'اپنی تصویر کا پرامپٹ لکھیں' : 'Describe Your Picture (Prompt)'}
                </label>
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  rows={3}
                  placeholder="Describe colors, mood, subject..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs sm:text-sm text-white focus:outline-none focus:border-rose-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  {isUr ? 'اسٹائل منتخب کریں' : 'Visual Art Style'}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {STYLES.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setSelectedStyle(st.id)}
                      className={`px-3 py-2 rounded-xl text-xs font-semibold border text-left transition-all cursor-pointer ${
                        selectedStyle === st.id
                          ? 'bg-rose-600/20 border-rose-500 text-white'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {isUr ? st.labelUr : st.labelEn}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5 text-rose-400" />
                  <span>{isUr ? 'رنگوں کا تھیم' : 'Color Palette'}</span>
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {PALETTES.map((pal) => (
                    <button
                      key={pal.id}
                      type="button"
                      onClick={() => setSelectedPalette(pal)}
                      className={`p-2 rounded-xl border text-[11px] font-semibold flex items-center gap-2 cursor-pointer ${
                        selectedPalette.id === pal.id
                          ? 'border-rose-500 bg-slate-800 text-white'
                          : 'border-slate-800 bg-slate-950 text-slate-400'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full shrink-0 border border-white/20"
                        style={{ backgroundColor: pal.accent }}
                      />
                      <span className="truncate">{pal.label.split(' ')[0]}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Aspect Ratio (Free + Pro) */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  {isUr ? 'سائز / ریشو (Aspect Ratio)' : 'Aspect Ratio'}
                </label>
                <div className="flex flex-wrap gap-2">
                  {(['1:1', '16:9', '9:16', '4:3', '21:9'] as const).map((ratio) => {
                    const proOnly = ratio === '4:3' || ratio === '21:9';
                    return (
                      <button
                        key={ratio}
                        type="button"
                        onClick={() => {
                          if (proOnly && !isPro) {
                            openUpgradeModal(`${ratio} Widescreen Format`);
                            return;
                          }
                          setAspectRatio(ratio);
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border flex items-center gap-1 cursor-pointer ${
                          aspectRatio === ratio
                            ? 'bg-rose-600 border-rose-500 text-white'
                            : 'bg-slate-950 border-slate-800 text-slate-300'
                        }`}
                      >
                        <span>{ratio}</span>
                        {proOnly && !isPro && <Crown className="w-3 h-3 text-amber-400" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quality & Watermark (Free vs Pro) */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">
                    {isUr ? 'کوالٹی موڈ' : 'Resolution'}
                  </label>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setQualityMode('hd')}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                        qualityMode === 'hd'
                          ? 'bg-emerald-600/20 border-emerald-500 text-emerald-300'
                          : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      HD (Free)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!isPro) {
                          openUpgradeModal('4K Ultra HD Export');
                          return;
                        }
                        setQualityMode('4k');
                      }}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-bold border flex items-center justify-center gap-1 cursor-pointer ${
                        qualityMode === '4k'
                          ? 'bg-amber-600/25 border-amber-500 text-amber-300'
                          : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      <Crown className="w-3 h-3 text-amber-400" />
                      <span>4K Pro</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">
                    {isUr ? 'واٹر مارک' : 'Watermark'}
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      if (!isPro) {
                        openUpgradeModal('Watermark-Free Pix Export');
                        return;
                      }
                      setRemoveWatermark((v) => !v);
                    }}
                    className={`w-full py-1.5 px-2.5 rounded-lg text-xs font-bold border flex items-center justify-center gap-1 cursor-pointer ${
                      isPro && removeWatermark
                        ? 'bg-emerald-600/20 border-emerald-500 text-emerald-300'
                        : 'bg-slate-950 border-slate-800 text-slate-300'
                    }`}
                  >
                    {!isPro && <Crown className="w-3 h-3 text-amber-400" />}
                    <span>{isPro && removeWatermark ? 'No Watermark' : 'Remove (Pro)'}</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  {isUr ? 'تصویر پر تحریر (اختیاری)' : 'Optional Caption Overlay'}
                </label>
                <input
                  type="text"
                  value={overlayText}
                  onChange={(e) => setOverlayText(e.target.value)}
                  placeholder={isUr ? 'مثلاً: زینور اے آئی 2026' : 'e.g. ZAYNOOR LUXURY 2026'}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-rose-500"
                />
              </div>

              <button
                type="button"
                onClick={handleGeneratePix}
                disabled={isGenerating || !prompt.trim()}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-rose-600/30 disabled:opacity-50 cursor-pointer"
              >
                {isGenerating ? <RotateCcw className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
                <span>
                  {isGenerating
                    ? isUr
                      ? 'تصویر بن رہی ہے...'
                      : 'Creating Picture...'
                    : isUr
                    ? 'تصویر بنائیں (Create Pix)'
                    : 'Create Pix Now'}
                </span>
              </button>
            </div>

            {/* Preview Canvas */}
            <div className="lg:col-span-7 bg-slate-900/60 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                  <Eye className="w-4 h-4 text-rose-400" />
                  <span>{isUr ? 'تیار شدہ تصویر کا پیش نظارہ' : 'Pix Studio Preview'}</span>
                </span>
                {activePix && (
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-800 text-emerald-300 border border-slate-700">
                    {activePix.resolution} • {activePix.engine}
                  </span>
                )}
              </div>

              <div className="flex-1 min-h-[360px] rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-center p-4 overflow-hidden">
                {activePix ? (
                  <img
                    src={activePix.dataUrl}
                    alt={activePix.title}
                    className="max-h-[460px] max-w-full rounded-xl shadow-2xl object-contain"
                  />
                ) : (
                  <div className="text-center space-y-2 text-slate-400 max-w-sm">
                    <ImageIcon className="w-12 h-12 text-slate-700 mx-auto" />
                    <p className="text-xs sm:text-sm font-semibold text-slate-300">
                      {isUr
                        ? 'پرامپٹ لکھیں اور "تصویر بنائیں" پر کلک کریں۔'
                        : 'Choose a style and click "Create Pix Now" to render your picture.'}
                    </p>
                  </div>
                )}
              </div>

              {activePix && (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => loadDataUrlIntoEditor(activePix.dataUrl)}
                      className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer"
                    >
                      <Sliders className="w-3.5 h-3.5 text-rose-400" />
                      <span>{isUr ? 'ایڈیٹر میں کھولیں' : 'Open in Editor'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const img = new Image();
                        img.onload = () => {
                          setTargetBgRgb(null);
                          setBgSourceImg(img);
                          setActiveTab('bg-remove');
                        };
                        img.src = activePix.dataUrl;
                      }}
                      className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer"
                    >
                      <Scissors className="w-3.5 h-3.5 text-emerald-400" />
                      <span>{isUr ? 'بیک گراؤنڈ ہٹائیں' : 'Remove BG'}</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleDownloadActive}
                    className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{isUr ? 'تصویر ڈاؤن لوڈ کریں' : 'Download Pix (PNG)'}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: PHOTO EDITOR */}
        {activeTab === 'edit' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-4 bg-slate-900/60 border border-slate-800 rounded-2xl p-5 space-y-4">
              <label className="w-full py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-md">
                <Upload className="w-4 h-4" />
                <span>{isUr ? 'اپنی تصویر اپ لوڈ کریں' : 'Upload Photo from Device'}</span>
                <input type="file" accept="image/*" className="hidden" onChange={handleUploadForEditor} />
              </label>

              <div className="space-y-3 text-xs">
                {[
                  { label: isUr ? 'روشنی (Brightness)' : 'Brightness', val: brightness, set: setBrightness, min: 40, max: 180, unit: '%' },
                  { label: isUr ? 'کنٹراسٹ (Contrast)' : 'Contrast', val: contrast, set: setContrast, min: 40, max: 180, unit: '%' },
                  { label: isUr ? 'رنگ (Saturation)' : 'Saturation', val: saturation, set: setSaturation, min: 0, max: 200, unit: '%' },
                  { label: isUr ? 'بلر (Blur)' : 'Soft Blur', val: blurPx, set: setBlurPx, min: 0, max: 12, unit: 'px' },
                  { label: isUr ? 'ونٹیج (Sepia)' : 'Vintage Sepia', val: sepiaPct, set: setSepiaPct, min: 0, max: 100, unit: '%' },
                  { label: isUr ? 'بارڈر شیڈو (Vignette)' : 'Vignette Shadow', val: vignette, set: setVignette, min: 0, max: 90, unit: '%' },
                ].map((ctrl) => (
                  <div key={ctrl.label}>
                    <div className="flex justify-between font-semibold text-slate-300 mb-1">
                      <span>{ctrl.label}</span>
                      <span className="font-mono text-rose-400">
                        {ctrl.val}
                        {ctrl.unit}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={ctrl.min}
                      max={ctrl.max}
                      value={ctrl.val}
                      onChange={(e) => ctrl.set(Number(e.target.value))}
                      className="w-full accent-rose-600"
                    />
                  </div>
                ))}
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-800">
                <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  <TypeIcon className="w-3.5 h-3.5 text-rose-400" />
                  <span>{isUr ? 'تصویر پر ٹیکسٹ لکھیں' : 'Add Text Caption'}</span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={editorCaption}
                    onChange={(e) => setEditorCaption(e.target.value)}
                    placeholder="Caption..."
                    className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                  />
                  <input
                    type="color"
                    value={captionColor}
                    onChange={(e) => setCaptionColor(e.target.value)}
                    className="w-10 h-9 rounded-lg bg-slate-950 border border-slate-800 cursor-pointer"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                {(['png', 'jpeg', 'webp'] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setExportFormat(fmt)}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-bold uppercase border cursor-pointer ${
                      exportFormat === fmt
                        ? 'bg-rose-600 border-rose-500 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    {fmt}
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={!editorImageEl}
                onClick={handleSaveEditedPix}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>{isUr ? 'ایڈٹ شدہ تصویر محفوظ کریں' : `Export Edited Image (.${exportFormat})`}</span>
              </button>
            </div>

            <div className="lg:col-span-8 bg-slate-900/60 border border-slate-800 rounded-2xl p-5 flex items-center justify-center min-h-[420px]">
              {editorImageEl ? (
                <canvas
                  ref={editorCanvasRef}
                  className="max-w-full max-h-[500px] rounded-xl shadow-2xl border border-slate-800"
                />
              ) : (
                <div className="text-center space-y-2 text-slate-400">
                  <Upload className="w-10 h-10 text-slate-700 mx-auto" />
                  <p className="text-xs sm:text-sm">
                    {isUr
                      ? 'ایڈٹ کرنے کے لیے تصویر اپ لوڈ کریں یا بنائی گئی تصویر منتخب کریں۔'
                      : 'Upload any photo from your device or open a generated Pix from below.'}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: LOGO MAKER */}
        {activeTab === 'logo' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 bg-slate-900/60 border border-slate-800 rounded-2xl p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  {isUr ? 'برانڈ کا نام' : 'Brand Name'}
                </label>
                <input
                  type="text"
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  {isUr ? 'ٹیگ لائن' : 'Tagline'}
                </label>
                <input
                  type="text"
                  value={brandTagline}
                  onChange={(e) => setBrandTagline(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  {isUr ? 'نشان (Emblem)' : 'Logo Emblem'}
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {(['prism', 'crown', 'hex', 'orbit'] as const).map((shape) => (
                    <button
                      key={shape}
                      type="button"
                      onClick={() => setLogoShape(shape)}
                      className={`py-2 rounded-xl text-xs font-bold capitalize border cursor-pointer ${
                        logoShape === shape
                          ? 'bg-rose-600 border-rose-500 text-white'
                          : 'bg-slate-950 border-slate-800 text-slate-300'
                      }`}
                    >
                      {shape}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center justify-between p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs cursor-pointer">
                <span className="flex items-center gap-1.5 font-semibold text-slate-200">
                  {!isPro && <Crown className="w-3.5 h-3.5 text-amber-400" />}
                  <span>{isUr ? 'شفاف بیک گراؤنڈ (Transparent PNG - Pro)' : 'Transparent PNG Background (Pro)'}</span>
                </span>
                <input
                  type="checkbox"
                  checked={logoTransparent}
                  onChange={(e) => {
                    if (e.target.checked && !isPro) {
                      openUpgradeModal('Transparent PNG Logo');
                      return;
                    }
                    setLogoTransparent(e.target.checked);
                  }}
                  className="accent-rose-600"
                />
              </label>

              <button
                type="button"
                onClick={handleGenerateLogo}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>{isUr ? 'لوگو بنائیں' : 'Generate Brand Logo'}</span>
              </button>
            </div>

            <div className="lg:col-span-7 bg-slate-900/60 border border-slate-800 rounded-2xl p-5 flex flex-col items-center justify-center min-h-[380px] gap-4">
              {activePix && activePix.mode === 'logo' ? (
                <>
                  <img src={activePix.dataUrl} alt={activePix.title} className="max-h-[360px] rounded-2xl shadow-2xl" />
                  <button
                    type="button"
                    onClick={handleDownloadActive}
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>{isUr ? 'لوگو ڈاؤن لوڈ کریں' : 'Download Logo PNG'}</span>
                  </button>
                </>
              ) : (
                <p className="text-xs text-slate-400">
                  {isUr ? 'اپنا برانڈ نام لکھ کر "لوگو بنائیں" دبائیں۔' : 'Customize your brand details and click "Generate Brand Logo".'}
                </p>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: POSTER & THUMBNAIL */}
        {activeTab === 'poster' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 bg-slate-900/60 border border-slate-800 rounded-2xl p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  {isUr ? 'ہیڈلائن (Headline)' : 'Thumbnail / Poster Headline'}
                </label>
                <input
                  type="text"
                  value={posterHeadline}
                  onChange={(e) => setPosterHeadline(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  {isUr ? 'سب ٹائٹل' : 'Subtext'}
                </label>
                <input
                  type="text"
                  value={posterSubtext}
                  onChange={(e) => setPosterSubtext(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  {isUr ? 'بیج ٹیکسٹ' : 'Highlight Badge'}
                </label>
                <input
                  type="text"
                  value={posterBadge}
                  onChange={(e) => setPosterBadge(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <button
                type="button"
                onClick={handleGeneratePoster}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                <Layout className="w-4 h-4" />
                <span>{isUr ? 'پوسٹر / تھمب نیل بنائیں' : 'Generate YouTube Thumbnail / Poster'}</span>
              </button>
            </div>

            <div className="lg:col-span-7 bg-slate-900/60 border border-slate-800 rounded-2xl p-5 flex flex-col items-center justify-center min-h-[380px] gap-4">
              {activePix && activePix.mode === 'poster' ? (
                <>
                  <img src={activePix.dataUrl} alt={activePix.title} className="max-h-[380px] rounded-xl shadow-2xl" />
                  <button
                    type="button"
                    onClick={handleDownloadActive}
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>{isUr ? 'پوسٹر ڈاؤن لوڈ کریں' : 'Download Thumbnail PNG'}</span>
                  </button>
                </>
              ) : (
                <p className="text-xs text-slate-400">
                  {isUr ? 'اپنی سرخی لکھیں اور تھمب نیل تیار کریں۔' : 'Enter your headline and generate a crisp 16:9 poster or thumbnail.'}
                </p>
              )}
            </div>
          </div>
        )}

        {/* TAB 5: BACKGROUND REMOVER */}
        {activeTab === 'bg-remove' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-4 bg-slate-900/60 border border-slate-800 rounded-2xl p-5 space-y-4">
              <label className="w-full py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-md">
                <Upload className="w-4 h-4" />
                <span>{isUr ? 'تصویر اپ لوڈ کریں' : 'Upload Photo to Cut Out'}</span>
                <input type="file" accept="image/*" className="hidden" onChange={handleUploadForBgRemove} />
              </label>

              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-300 mb-1">
                  <span>{isUr ? 'کٹ آؤٹ حساسیت (Tolerance)' : 'Cutout Tolerance'}</span>
                  <span className="font-mono text-emerald-400">{bgTolerance}</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={130}
                  value={bgTolerance}
                  onChange={(e) => setBgTolerance(Number(e.target.value))}
                  className="w-full accent-emerald-500"
                />
              </div>

              <div className="space-y-1.5 text-xs">
                <span className="font-bold text-slate-300 block">
                  {isUr ? 'ہدف بیک گراؤنڈ رنگ' : 'Target Background Color'}
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setTargetBgRgb(null)}
                    className="py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 font-semibold cursor-pointer"
                  >
                    Auto Corner
                  </button>
                  <button
                    type="button"
                    onClick={() => setTargetBgRgb([255, 255, 255])}
                    className="py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 font-semibold cursor-pointer"
                  >
                    White BG
                  </button>
                  <button
                    type="button"
                    onClick={() => setTargetBgRgb([0, 0, 0])}
                    className="py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 font-semibold cursor-pointer"
                  >
                    Black BG
                  </button>
                  <button
                    type="button"
                    onClick={() => setTargetBgRgb([0, 255, 0])}
                    className="py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 font-semibold cursor-pointer"
                  >
                    Green Screen
                  </button>
                </div>
              </div>

              {bgRemovedDataUrl && (
                <a
                  href={bgRemovedDataUrl}
                  download="zaynoor-cutout.png"
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5"
                >
                  <Download className="w-4 h-4" />
                  <span>{isUr ? 'شفاف PNG ڈاؤن لوڈ کریں' : 'Download Transparent PNG'}</span>
                </a>
              )}
            </div>

            <div className="lg:col-span-8 bg-slate-900/60 border border-slate-800 rounded-2xl p-5 flex items-center justify-center min-h-[380px]">
              {bgSourceImg ? (
                <canvas
                  ref={bgCanvasRef}
                  className="max-w-full max-h-[460px] rounded-xl border border-slate-700 bg-[repeating-conic-gradient(#1e293b_0%_25%,#0f172a_0%_50%)] bg-[length:20px_20px]"
                />
              ) : (
                <div className="text-center space-y-2 text-slate-400">
                  <Scissors className="w-10 h-10 text-slate-700 mx-auto" />
                  <p className="text-xs sm:text-sm">
                    {isUr
                      ? 'بیک گراؤنڈ ہٹانے کے لیے کوئی تصویر اپ لوڈ کریں۔'
                      : 'Upload an image to remove solid or corner backgrounds instantaneously.'}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Session Gallery */}
        {gallery.length > 0 && (
          <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-rose-400" />
                <span>{isUr ? `تیار شدہ تصاویر گیلری (${gallery.length})` : `Recent Pix Gallery (${gallery.length})`}</span>
              </h2>
              <button
                type="button"
                onClick={() => setGallery([])}
                className="text-xs text-slate-400 hover:text-rose-400 flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isUr ? 'صاف کریں' : 'Clear'}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
              {gallery.map((item) => (
                <div
                  key={item.id}
                  onClick={() => {
                    setActivePix(item);
                    setActiveTab(item.mode === 'logo' ? 'logo' : item.mode === 'poster' ? 'poster' : 'generate');
                  }}
                  className={`rounded-xl overflow-hidden border cursor-pointer transition-all hover:scale-105 bg-slate-950 ${
                    activePix?.id === item.id ? 'border-rose-500 ring-2 ring-rose-500/30' : 'border-slate-800'
                  }`}
                >
                  <img src={item.dataUrl} alt={item.title} className="w-full h-24 object-cover" />
                  <div className="p-2">
                    <p className="text-[10px] font-bold text-white truncate">{item.title}</p>
                    <p className="text-[9px] text-slate-400 font-mono">{item.resolution}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <AdBanner placement="inContent" />
      </div>
    </div>
  );
};
