import * as THREE from 'three';

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

function finalizeDataTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = anisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export interface TextureBundle {
  steelColor: THREE.CanvasTexture;
  steelRough: THREE.CanvasTexture;
  brassColor: THREE.CanvasTexture;
  marbleColor: THREE.CanvasTexture;
  marbleRough: THREE.CanvasTexture;
  carpetColor: THREE.CanvasTexture;
  wallpaperColor: THREE.CanvasTexture;
  oakColor: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  paintingNormal: THREE.CanvasTexture;
  paintingUncanny: THREE.CanvasTexture;
  dispose: () => void;
}

export function buildTextureBundle(maxAnisotropy: number): TextureBundle {
  const aniso = Math.min(8, Math.max(1, maxAnisotropy));

  // 1. Weathered brushed dark steel wall panel
  const [sc, sctx] = createCanvas(512, 512);
  sctx.fillStyle = '#25272d';
  sctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * 512;
    const len = 30 + Math.random() * 140;
    const y = Math.random() * 512;
    const alpha = 0.03 + Math.random() * 0.06;
    const bright = Math.random() > 0.5 ? 200 : 12;
    sctx.fillStyle = `rgba(${bright},${bright + 2},${bright + 5},${alpha})`;
    sctx.fillRect(x, y, 1, len);
  }
  // Subtle grime gradients at top & bottom
  const grimeTop = sctx.createLinearGradient(0, 0, 0, 120);
  grimeTop.addColorStop(0, 'rgba(8,8,10,0.68)');
  grimeTop.addColorStop(1, 'rgba(8,8,10,0)');
  sctx.fillStyle = grimeTop;
  sctx.fillRect(0, 0, 512, 120);
  const grimeBot = sctx.createLinearGradient(0, 390, 0, 512);
  grimeBot.addColorStop(0, 'rgba(10,8,6,0)');
  grimeBot.addColorStop(1, 'rgba(10,8,6,0.72)');
  sctx.fillStyle = grimeBot;
  sctx.fillRect(0, 390, 512, 122);
  // Subtle vertical scratches
  for (let i = 0; i < 24; i++) {
    sctx.strokeStyle = `rgba(170,175,185,${0.05 + Math.random() * 0.09})`;
    sctx.lineWidth = 0.8;
    sctx.beginPath();
    const sx = Math.random() * 512;
    const sy = Math.random() * 440;
    sctx.moveTo(sx, sy);
    sctx.lineTo(sx + (Math.random() - 0.5) * 6, sy + 20 + Math.random() * 80);
    sctx.stroke();
  }
  // Panel seam
  sctx.strokeStyle = 'rgba(0,0,0,0.55)';
  sctx.lineWidth = 3;
  sctx.strokeRect(10, 10, 492, 492);
  const steelColor = finalizeColorTexture(sc, aniso, 1, 1);

  // Steel roughness map
  const [sr, srctx] = createCanvas(256, 256);
  srctx.fillStyle = '#8e8e8e';
  srctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 700; i++) {
    const v = 95 + Math.floor(Math.random() * 120);
    srctx.fillStyle = `rgb(${v},${v},${v})`;
    srctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 18 + Math.random() * 40);
  }
  const steelRough = finalizeDataTexture(sr, aniso, 1, 1);

  // 2. Tarnished brushed brass
  const [bc, bctx] = createCanvas(256, 256);
  bctx.fillStyle = '#a07f4d';
  bctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const alpha = 0.04 + Math.random() * 0.08;
    bctx.fillStyle = Math.random() > 0.45
      ? `rgba(225,190,122,${alpha})`
      : `rgba(52,38,18,${alpha})`;
    bctx.fillRect(0, Math.random() * 256, 256, 1 + Math.random() * 1.5);
  }
  const brassColor = finalizeColorTexture(bc, aniso, 1, 1);

  // 3. Checkered marble elevator floor (aged ivory & dark obsidian)
  const [mc, mctx] = createCanvas(512, 512);
  const tile = 128;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const dark = (x + y) % 2 === 0;
      mctx.fillStyle = dark ? '#191b1f' : '#585249';
      mctx.fillRect(x * tile, y * tile, tile, tile);
      // Marble veins
      for (let v = 0; v < 5; v++) {
        mctx.strokeStyle = dark
          ? `rgba(92,88,82,${0.09 + Math.random() * 0.1})`
          : `rgba(28,25,22,${0.09 + Math.random() * 0.1})`;
        mctx.lineWidth = 0.8 + Math.random() * 1.4;
        mctx.beginPath();
        let vx = x * tile + Math.random() * tile;
        let vy = y * tile;
        mctx.moveTo(vx, vy);
        for (let s = 0; s < 5; s++) {
          vx += (Math.random() - 0.5) * 32;
          vy += tile / 5;
          mctx.lineTo(vx, vy);
        }
        mctx.stroke();
      }
      // Tile border grout
      mctx.strokeStyle = 'rgba(8,8,10,0.75)';
      mctx.lineWidth = 3;
      mctx.strokeRect(x * tile, y * tile, tile, tile);
    }
  }
  // Scuff / dirt blotches
  for (let i = 0; i < 60; i++) {
    const rad = 18 + Math.random() * 44;
    const g = mctx.createRadialGradient(
      Math.random() * 512,
      Math.random() * 512,
      2,
      Math.random() * 512,
      Math.random() * 512,
      rad
    );
    g.addColorStop(0, 'rgba(10,9,8,0.2)');
    g.addColorStop(1, 'rgba(10,9,8,0)');
    mctx.fillStyle = g;
    mctx.fillRect(0, 0, 512, 512);
  }
  const marbleColor = finalizeColorTexture(mc, aniso, 1, 1);

  const [mr, mrctx] = createCanvas(256, 256);
  mrctx.fillStyle = '#5c5c5c';
  mrctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 160; i++) {
    const v = 50 + Math.floor(Math.random() * 130);
    mrctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
    mrctx.beginPath();
    mrctx.arc(Math.random() * 256, Math.random() * 256, 6 + Math.random() * 24, 0, Math.PI * 2);
    mrctx.fill();
  }
  const marbleRough = finalizeDataTexture(mr, aniso, 1, 1);

  // 4. Grand Meridian worn burgundy diamond hotel carpet
  const [cc, cctx] = createCanvas(512, 512);
  cctx.fillStyle = '#2d1115';
  cctx.fillRect(0, 0, 512, 512);
  cctx.strokeStyle = 'rgba(164, 128, 72, 0.34)';
  cctx.lineWidth = 5;
  const step = 128;
  for (let y = -step; y <= 512 + step; y += step) {
    for (let x = -step; x <= 512 + step; x += step) {
      cctx.beginPath();
      cctx.moveTo(x, y - step / 2);
      cctx.lineTo(x + step / 2, y);
      cctx.lineTo(x, y + step / 2);
      cctx.lineTo(x - step / 2, y);
      cctx.closePath();
      cctx.stroke();

      cctx.strokeStyle = 'rgba(85, 22, 28, 0.55)';
      cctx.lineWidth = 2;
      cctx.beginPath();
      cctx.moveTo(x, y - step / 4);
      cctx.lineTo(x + step / 4, y);
      cctx.lineTo(x, y + step / 4);
      cctx.lineTo(x - step / 4, y);
      cctx.closePath();
      cctx.stroke();
      cctx.strokeStyle = 'rgba(164, 128, 72, 0.34)';
      cctx.lineWidth = 5;
    }
  }
  // Carpet fibers & wear
  for (let i = 0; i < 4200; i++) {
    cctx.fillStyle = Math.random() > 0.5 ? 'rgba(0,0,0,0.16)' : 'rgba(110,70,58,0.08)';
    cctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  const carpetColor = finalizeColorTexture(cc, aniso, 3, 4);

  // 5. Faded damask hotel wallpaper
  const [wc, wctx] = createCanvas(512, 512);
  wctx.fillStyle = '#26231d';
  wctx.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 64) {
    wctx.fillStyle = (x / 64) % 2 === 0 ? 'rgba(42,37,29,0.9)' : 'rgba(30,27,22,0.9)';
    wctx.fillRect(x, 0, 64, 512);
    wctx.strokeStyle = 'rgba(112,95,66,0.16)';
    wctx.lineWidth = 2;
    for (let y = 32; y < 512; y += 96) {
      wctx.beginPath();
      wctx.moveTo(x + 32, y - 24);
      wctx.quadraticCurveTo(x + 54, y, x + 32, y + 24);
      wctx.quadraticCurveTo(x + 10, y, x + 32, y - 24);
      wctx.stroke();
    }
  }
  // Water stains & aging
  const wTop = wctx.createLinearGradient(0, 0, 0, 140);
  wTop.addColorStop(0, 'rgba(8,7,6,0.72)');
  wTop.addColorStop(1, 'rgba(8,7,6,0)');
  wctx.fillStyle = wTop;
  wctx.fillRect(0, 0, 512, 140);
  for (let i = 0; i < 6; i++) {
    const sx = Math.random() * 512;
    const sg = wctx.createLinearGradient(sx, 0, sx, 220 + Math.random() * 200);
    sg.addColorStop(0, 'rgba(18,13,9,0.35)');
    sg.addColorStop(1, 'rgba(18,13,9,0)');
    wctx.fillStyle = sg;
    wctx.fillRect(sx - 18, 0, 36, 420);
  }
  const wallpaperColor = finalizeColorTexture(wc, aniso, 2, 1);

  // 6. Dark varnished oak door texture
  const [oc, octx] = createCanvas(256, 512);
  octx.fillStyle = '#2d1c13';
  octx.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 650; i++) {
    octx.fillStyle = Math.random() > 0.5 ? 'rgba(65,38,22,0.16)' : 'rgba(18,10,6,0.22)';
    octx.fillRect(Math.random() * 256, 0, 1 + Math.random() * 2, 512);
  }
  octx.strokeStyle = 'rgba(15,8,4,0.7)';
  octx.lineWidth = 6;
  octx.strokeRect(32, 36, 192, 190);
  octx.strokeRect(32, 260, 192, 210);
  octx.strokeStyle = 'rgba(120,82,48,0.18)';
  octx.lineWidth = 2;
  octx.strokeRect(40, 44, 176, 174);
  octx.strokeRect(40, 268, 176, 194);
  const oakColor = finalizeColorTexture(oc, aniso, 1, 1);

  // 7. Soft radial contact shadow decal
  const [shc, shctx] = createCanvas(128, 128);
  const shg = shctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  shg.addColorStop(0, 'rgba(0,0,0,0.78)');
  shg.addColorStop(0.5, 'rgba(0,0,0,0.34)');
  shg.addColorStop(1, 'rgba(0,0,0,0)');
  shctx.fillStyle = shg;
  shctx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(shc);
  contactShadow.needsUpdate = true;

  // 8. Normal corridor landscape painting (faded dusk hotel garden)
  const [pn, pnctx] = createCanvas(256, 320);
  const sky = pnctx.createLinearGradient(0, 0, 0, 200);
  sky.addColorStop(0, '#1e2128');
  sky.addColorStop(0.65, '#463f38');
  sky.addColorStop(1, '#7a634c');
  pnctx.fillStyle = sky;
  pnctx.fillRect(0, 0, 256, 320);
  // Distant moon
  pnctx.fillStyle = 'rgba(215, 200, 170, 0.72)';
  pnctx.beginPath();
  pnctx.arc(178, 76, 22, 0, Math.PI * 2);
  pnctx.fill();
  // Dark hills & silhouette trees
  pnctx.fillStyle = '#191a1c';
  pnctx.beginPath();
  pnctx.moveTo(0, 210);
  pnctx.quadraticCurveTo(80, 175, 160, 200);
  pnctx.quadraticCurveTo(220, 185, 256, 198);
  pnctx.lineTo(256, 320);
  pnctx.lineTo(0, 320);
  pnctx.closePath();
  pnctx.fill();
  pnctx.fillStyle = '#0f1011';
  for (const tx of [38, 62, 118, 212]) {
    pnctx.beginPath();
    pnctx.moveTo(tx, 120);
    pnctx.lineTo(tx - 16, 235);
    pnctx.lineTo(tx + 16, 235);
    pnctx.closePath();
    pnctx.fill();
  }
  const paintingNormal = finalizeColorTexture(pn, aniso);

  // 9. Uncanny shifted painting (dark staring figure)
  const [pu, puctx] = createCanvas(256, 320);
  puctx.fillStyle = '#09090b';
  puctx.fillRect(0, 0, 256, 320);
  const redBg = puctx.createRadialGradient(128, 130, 10, 128, 150, 160);
  redBg.addColorStop(0, 'rgba(128,22,28,0.65)');
  redBg.addColorStop(1, 'rgba(8,6,8,0.95)');
  puctx.fillStyle = redBg;
  puctx.fillRect(0, 0, 256, 320);
  // Shadow figure silhouette
  puctx.fillStyle = '#070709';
  puctx.beginPath();
  puctx.ellipse(128, 122, 42, 58, 0, 0, Math.PI * 2);
  puctx.fill();
  puctx.beginPath();
  puctx.moveTo(56, 320);
  puctx.quadraticCurveTo(128, 150, 200, 320);
  puctx.fill();
  // Pale hollow staring eyes & thin stretched grin
  puctx.fillStyle = '#dcd4c4';
  puctx.beginPath();
  puctx.ellipse(112, 116, 7, 4, -0.08, 0, Math.PI * 2);
  puctx.ellipse(144, 116, 7, 4, 0.08, 0, Math.PI * 2);
  puctx.fill();
  puctx.fillStyle = '#09090b';
  puctx.beginPath();
  puctx.arc(112, 116, 2.2, 0, Math.PI * 2);
  puctx.arc(144, 116, 2.2, 0, Math.PI * 2);
  puctx.fill();
  puctx.strokeStyle = '#cfc4b2';
  puctx.lineWidth = 2.6;
  puctx.beginPath();
  puctx.moveTo(98, 148);
  puctx.quadraticCurveTo(128, 174, 158, 146);
  puctx.stroke();
  const paintingUncanny = finalizeColorTexture(pu, aniso);

  const all = [
    steelColor,
    steelRough,
    brassColor,
    marbleColor,
    marbleRough,
    carpetColor,
    wallpaperColor,
    oakColor,
    contactShadow,
    paintingNormal,
    paintingUncanny,
  ];

  return {
    steelColor,
    steelRough,
    brassColor,
    marbleColor,
    marbleRough,
    carpetColor,
    wallpaperColor,
    oakColor,
    contactShadow,
    paintingNormal,
    paintingUncanny,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}

/**
 * Generates a crisp dynamic CanvasTexture for the elevator's digital LED floor display.
 */
export class FloorDisplayTexture {
  public readonly canvas: HTMLCanvasElement;
  public readonly ctx: CanvasRenderingContext2D;
  public readonly texture: THREE.CanvasTexture;
  private lastKey = '';

  constructor(maxAnisotropy: number) {
    [this.canvas, this.ctx] = createCanvas(512, 160);
    this.texture = finalizeColorTexture(this.canvas, Math.min(8, maxAnisotropy));
    this.update('1', 'IDLE', false);
  }

  public update(text: string, direction: 'UP' | 'DOWN' | 'IDLE', glitch: boolean): void {
    const key = `${text}|${direction}|${glitch ? 1 : 0}`;
    if (key === this.lastKey) return;
    this.lastKey = key;

    const { ctx, canvas } = this;
    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle LED matrix grid
    ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
    for (let y = 0; y < canvas.height; y += 8) {
      ctx.fillRect(0, y, canvas.width, 1);
    }
    for (let x = 0; x < canvas.width; x += 8) {
      ctx.fillRect(x, 0, 1, canvas.height);
    }

    // Brass inner bezel border
    ctx.strokeStyle = glitch ? 'rgba(201, 42, 53, 0.65)' : 'rgba(200, 162, 101, 0.45)';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

    const glowColor = glitch ? '#e0313d' : '#ffbf5e';
    ctx.save();
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = glitch ? 26 : 16;
    ctx.fillStyle = glowColor;

    // Direction arrows
    ctx.font = 'bold 54px "IBM Plex Mono", monospace';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';

    ctx.fillStyle = direction === 'UP' ? glowColor : 'rgba(120, 92, 55, 0.18)';
    ctx.fillText('▲', 92, 82);

    ctx.fillStyle = direction === 'DOWN' ? glowColor : 'rgba(120, 92, 55, 0.18)';
    ctx.fillText('▼', 420, 82);

    // Main floor indicator
    ctx.fillStyle = glowColor;
    const fontSize = text.length > 2 ? 78 : 96;
    ctx.font = `600 ${fontSize}px "IBM Plex Mono", monospace`;
    ctx.fillText(text, 256, 86);
    ctx.restore();

    this.texture.needsUpdate = true;
  }

  public dispose(): void {
    this.texture.dispose();
  }
}

/**
 * Generates a small room number plaque texture for guest room doors.
 */
export function createPlaqueTexture(roomNumber: string, aniso: number): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(128, 64);
  ctx.fillStyle = '#8b6e3f';
  ctx.fillRect(0, 0, 128, 64);
  ctx.fillStyle = '#1b1510';
  ctx.fillRect(6, 6, 116, 52);
  ctx.strokeStyle = '#c8a265';
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, 108, 44);
  ctx.fillStyle = '#e5cf9c';
  ctx.font = '600 28px "Cinzel", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(roomNumber, 64, 34);
  return finalizeColorTexture(c, aniso);
}
