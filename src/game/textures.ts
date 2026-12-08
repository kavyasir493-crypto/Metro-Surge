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

  // Crushed stone ballast background
  ctx.fillStyle = '#303642';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle gravel speckles
  for (let i = 0; i < 3600; i++) {
    const x = (i * 73) % 512;
    const y = (i * 197) % 512;
    const shade = 38 + (i % 34);
    ctx.fillStyle = `rgb(${shade}, ${shade + 4}, ${shade + 10})`;
    ctx.fillRect(x, y, 3, 3);
  }

  // Three railway tracks evenly spaced across the 11.2m wide corridor
  // Corridor width ~11.2 units -> lane centers at -3.2, 0, +3.2
  // In UV X: center is 0.5 (256px), lane step 3.2/11.2 = 0.2857 -> ~146px
  const trackCenters = [256 - 146, 256, 256 + 146];

  for (const cx of trackCenters) {
    // Darker track bed groove
    ctx.fillStyle = 'rgba(15, 20, 30, 0.55)';
    ctx.fillRect(cx - 56, 0, 112, 512);

    // Wooden sleepers
    for (let y = 0; y < 512; y += 32) {
      ctx.fillStyle = '#4b3626';
      ctx.fillRect(cx - 48, y + 4, 96, 14);
      ctx.fillStyle = '#604531';
      ctx.fillRect(cx - 48, y + 4, 96, 4);
    }

    // Dual steel rails
    for (const railOffset of [-32, 32]) {
      ctx.fillStyle = '#64748b';
      ctx.fillRect(cx + railOffset - 5, 0, 10, 512);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(cx + railOffset - 2, 0, 4, 512);
    }
  }

  // Side concrete curb stripes
  ctx.fillStyle = '#475569';
  ctx.fillRect(0, 0, 22, 512);
  ctx.fillRect(490, 0, 22, 512);
  ctx.fillStyle = '#eab308';
  for (let y = 0; y < 512; y += 64) {
    ctx.fillRect(16, y + 8, 5, 36);
    ctx.fillRect(491, y + 8, 5, 36);
  }

  return finalizeColorTexture(canvas, anisotropy, 1, 4);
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

  // Subtle floor bands
  for (let y = 0; y < 512; y += 32) {
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.fillRect(0, y, 256, 3);
  }

  // Window grid
  for (let row = 1; row < 15; row++) {
    for (let col = 0; col < 5; col++) {
      const wx = 18 + col * 46;
      const wy = 10 + row * 32;
      const lit = ((row * 7 + col * 13) % 5) < 2;
      ctx.fillStyle = lit ? litColor : '#1e293b';
      ctx.fillRect(wx, wy, 30, 18);
      if (lit) {
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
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

  // Diagonal geometric stripe
  ctx.fillStyle = accentHex;
  ctx.beginPath();
  ctx.moveTo(350, 0);
  ctx.lineTo(512, 0);
  ctx.lineTo(512, 256);
  ctx.lineTo(270, 256);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, 488, 232);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 48px sans-serif';
  ctx.fillText(headline, 36, 118);

  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(subline, 36, 168);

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
