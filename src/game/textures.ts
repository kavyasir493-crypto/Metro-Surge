import * as THREE from 'three';

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createTrackBedTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Rich wet stone ballast with subtle Vice sunset bounce sheen
  const bgGrad = ctx.createLinearGradient(0, 0, 512, 0);
  bgGrad.addColorStop(0, '#2a2438');
  bgGrad.addColorStop(0.5, '#332d42');
  bgGrad.addColorStop(1, '#262335');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle wet gravel speckles + glossy sunset puddle sheen
  for (let i = 0; i < 4200; i++) {
    const x = (i * 73) % 512;
    const y = (i * 197) % 512;
    const shade = 34 + (i % 38);
    ctx.fillStyle = i % 9 === 0 ? 'rgba(236, 118, 160, 0.22)' : `rgb(${shade}, ${shade + 2}, ${shade + 12})`;
    ctx.fillRect(x, y, 3, 3);
  }

  // Soft wet sunset water puddles between tracks
  for (const [px, py, rx, ry, col] of [
    [110, 140, 48, 95, 'rgba(255, 168, 110, 0.16)'],
    [402, 320, 44, 110, 'rgba(244, 114, 182, 0.16)'],
    [256, 410, 34, 70, 'rgba(56, 189, 248, 0.14)'],
  ] as [number, number, number, number, string][]) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Three railway tracks evenly spaced across the 11.4m wide corridor
  const trackCenters = [256 - 146, 256, 256 + 146];

  for (const cx of trackCenters) {
    // Deep wet track bed groove
    ctx.fillStyle = 'rgba(12, 14, 26, 0.62)';
    ctx.fillRect(cx - 58, 0, 116, 512);

    // Rich timber wooden sleepers with warm sunlit wood highlight
    for (let y = 0; y < 512; y += 32) {
      ctx.fillStyle = '#472c1d';
      ctx.fillRect(cx - 50, y + 4, 100, 15);
      ctx.fillStyle = '#7c4e32';
      ctx.fillRect(cx - 50, y + 4, 100, 5);
      ctx.fillStyle = '#a36843';
      ctx.fillRect(cx - 46, y + 5, 92, 2);
    }

    // Polished chrome steel rails with warm sunset reflection
    for (const railOffset of [-32, 32]) {
      ctx.fillStyle = '#475569';
      ctx.fillRect(cx + railOffset - 6, 0, 12, 512);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(cx + railOffset - 3, 0, 6, 512);
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(cx + railOffset - 1, 0, 2, 512);
    }
  }

  // Side concrete curb stripes with weathered GTA hazard blocks
  ctx.fillStyle = '#475569';
  ctx.fillRect(0, 0, 24, 512);
  ctx.fillRect(488, 0, 24, 512);
  for (let y = 0; y < 512; y += 64) {
    ctx.fillStyle = (y / 64) % 2 === 0 ? '#eab308' : '#334155';
    ctx.fillRect(15, y + 4, 7, 56);
    ctx.fillRect(490, y + 4, 7, 56);
  }

  return finalizeColorTexture(canvas, anisotropy, 1, 4);
}

export function createSunsetSkyTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Twilight sunset vertical gradient
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#1a1446'); // Deep violet zenith
  grad.addColorStop(0.24, '#4b237a'); // Neon purple upper sky
  grad.addColorStop(0.42, '#b83280'); // Hot magenta clouds
  grad.addColorStop(0.55, '#f47269'); // Warm coral pink
  grad.addColorStop(0.66, '#fbbf64'); // Golden sunset horizon
  grad.addColorStop(0.75, '#ffd79a'); // Horizon haze
  grad.addColorStop(1.0, '#2a1c3f'); // Lower ground bounce
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Soft sunlit cirrus & dusk clouds across mid-sky
  for (let i = 0; i < 28; i++) {
    const cx = (i * 89 + 40) % 512;
    const cy = 155 + ((i * 37) % 155);
    const rx = 60 + (i % 5) * 28;
    const ry = 10 + (i % 4) * 5;
    const cloudGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
    cloudGrad.addColorStop(0, i % 2 === 0 ? 'rgba(255, 200, 175, 0.35)' : 'rgba(244, 114, 182, 0.32)');
    cloudGrad.addColorStop(1, 'rgba(255, 160, 140, 0)');
    ctx.fillStyle = cloudGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Glowing sunset disc near horizon center-back
  const sunGrad = ctx.createRadialGradient(256, 315, 6, 256, 315, 115);
  sunGrad.addColorStop(0, 'rgba(255, 248, 214, 0.95)');
  sunGrad.addColorStop(0.32, 'rgba(253, 186, 116, 0.58)');
  sunGrad.addColorStop(1, 'rgba(244, 114, 182, 0)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(100, 190, 312, 240);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function createNeonSignTexture(
  anisotropy: number,
  topWord = 'METRO',
  bottomWord = 'SURGE',
  glowColor = '#ec4899'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#170a2e';
  ctx.fillRect(0, 0, 256, 384);

  // Outer pink neon double border
  ctx.strokeStyle = glowColor;
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, 228, 356);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 4;
  ctx.strokeRect(26, 26, 204, 332);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff1f8';
  ctx.shadowColor = glowColor;
  ctx.shadowBlur = 18;
  ctx.font = '900 72px Outfit, sans-serif';
  ctx.fillText(topWord, 128, 165);
  ctx.fillStyle = '#67e8f9';
  ctx.shadowColor = '#06b6d4';
  ctx.font = '900 68px Outfit, sans-serif';
  ctx.fillText(bottomWord, 128, 258);
  ctx.shadowBlur = 0;

  // Bottom accent wave
  ctx.fillStyle = glowColor;
  ctx.fillRect(54, 294, 148, 8);

  return finalizeColorTexture(canvas, anisotropy, 1, 1);
}

export function createHazardStripeTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(0, 0, 256, 128);

  ctx.fillStyle = '#18181b';
  for (let x = -128; x < 384; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 24, 0);
    ctx.lineTo(x + 24 - 64, 128);
    ctx.lineTo(x - 64, 128);
    ctx.closePath();
    ctx.fill();
  }

  return finalizeColorTexture(canvas, anisotropy, 2, 1);
}

export function createCrateTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#9a6332';
  ctx.fillRect(0, 0, 256, 256);

  // Horizontal planks
  for (let y = 0; y < 256; y += 42) {
    ctx.fillStyle = '#855226';
    ctx.fillRect(0, y, 256, 4);
    ctx.fillStyle = '#b47942';
    ctx.fillRect(0, y + 6, 256, 6);
  }

  // Outer frame + diagonal brace
  ctx.strokeStyle = '#693e1b';
  ctx.lineWidth = 22;
  ctx.strokeRect(11, 11, 234, 234);

  ctx.beginPath();
  ctx.moveTo(16, 16);
  ctx.lineTo(240, 240);
  ctx.stroke();

  return finalizeColorTexture(canvas, anisotropy, 1, 1);
}

export function createBuildingFacadeTexture(
  anisotropy: number,
  wallHex: string,
  litColor: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = wallHex;
  ctx.fillRect(0, 0, 256, 512);

  // Architectural floor ledges
  for (let y = 0; y < 512; y += 32) {
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.fillRect(0, y, 256, 3);
  }

  // High-contrast sunlit / neon skyscraper window grid
  for (let row = 1; row < 15; row++) {
    for (let col = 0; col < 5; col++) {
      const wx = 18 + col * 46;
      const wy = 10 + row * 32;
      const lit = ((row * 7 + col * 13) % 5) < 3;
      ctx.fillStyle = lit ? litColor : '#162033';
      ctx.fillRect(wx, wy, 30, 18);
      if (lit) {
        ctx.fillStyle = 'rgba(255,255,255,0.38)';
        ctx.fillRect(wx + 2, wy + 2, 10, 14);
      }
    }
  }

  return finalizeColorTexture(canvas, anisotropy, 1, 1);
}

export function createBillboardTexture(
  anisotropy: number,
  headline: string,
  subline: string,
  bgHex: string,
  accentHex: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 256);

  // Diagonal Vice neon accent stripe
  ctx.fillStyle = accentHex;
  ctx.beginPath();
  ctx.moveTo(350, 0);
  ctx.lineTo(512, 0);
  ctx.lineTo(512, 256);
  ctx.lineTo(270, 256);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, 488, 232);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 46px Outfit, sans-serif';
  ctx.fillText(headline, 34, 118);

  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(subline, 34, 168);

  return finalizeColorTexture(canvas, anisotropy, 1, 1);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.58)');
  grad.addColorStop(0.6, 'rgba(0, 0, 0, 0.25)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}
