import * as THREE from 'three';

function makeCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.max(1, Math.min(8, anisotropy));
  tex.needsUpdate = true;
  return tex;
}

export interface TextureLibrary {
  makeTurfMap(colorA: string, colorB: string, repeatX?: number, repeatY?: number): THREE.CanvasTexture;
  turfBump: THREE.CanvasTexture;
  woodMap: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  boardwalkMap: THREE.CanvasTexture;
  stoneMap: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  sandMap: THREE.CanvasTexture;
  sandBump: THREE.CanvasTexture;
  boostMap: THREE.CanvasTexture;
  studioTableMap: THREE.CanvasTexture;
  ballDimpleBump: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  lighthouseStripeMap: THREE.CanvasTexture;
  dispose(): void;
}

export function createTextureLibrary(maxAnisotropy: number): TextureLibrary {
  const allTextures: THREE.Texture[] = [];
  const track = (t: THREE.CanvasTexture) => {
    allTextures.push(t);
    return t;
  };

  // 1. Turf felt micro-grain bump (shared)
  const [tbCanvas, tbCtx] = makeCanvas(256);
  tbCtx.fillStyle = '#808080';
  tbCtx.fillRect(0, 0, 256, 256);
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 6500; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const v = 90 + Math.floor(rand() * 80);
    tbCtx.fillStyle = `rgb(${v},${v},${v})`;
    tbCtx.fillRect(x, y, 2, 2);
  }
  const turfBump = track(finalizeTexture(tbCanvas, false, maxAnisotropy, 3, 6));

  // 2. Walnut wood grain albedo + bump
  const [wCanvas, wCtx] = makeCanvas(256);
  const [wbCanvas, wbCtx] = makeCanvas(256);
  wCtx.fillStyle = '#7b5233';
  wCtx.fillRect(0, 0, 256, 256);
  wbCtx.fillStyle = '#808080';
  wbCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const wave = Math.sin(y * 0.14) * 0.5 + Math.sin(y * 0.043) * 0.5;
    const shade = Math.floor(wave * 18 + (rand() - 0.5) * 10);
    const r = Math.min(255, Math.max(0, 123 + shade));
    const g = Math.min(255, Math.max(0, 82 + Math.floor(shade * 0.72)));
    const b = Math.min(255, Math.max(0, 51 + Math.floor(shade * 0.52)));
    wCtx.fillStyle = `rgb(${r},${g},${b})`;
    wCtx.fillRect(0, y, 256, 1);

    const bv = Math.min(255, Math.max(0, 128 + shade * 2));
    wbCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    wbCtx.fillRect(0, y, 256, 1);
  }
  for (let i = 0; i < 60; i++) {
    const sy = rand() * 256;
    const len = 60 + rand() * 190;
    const sx = rand() * 256;
    wCtx.fillStyle = 'rgba(42, 24, 12, 0.22)';
    wCtx.fillRect(sx, sy, len, 1.5);
  }
  const woodMap = track(finalizeTexture(wCanvas, true, maxAnisotropy, 1, 1));
  const woodBump = track(finalizeTexture(wbCanvas, false, maxAnisotropy, 1, 1));

  // 3. Planked boardwalk texture
  const [bwCanvas, bwCtx] = makeCanvas(256);
  bwCtx.fillStyle = '#a87d4f';
  bwCtx.fillRect(0, 0, 256, 256);
  const plankCount = 8;
  const plankH = 256 / plankCount;
  for (let i = 0; i < plankCount; i++) {
    const y = i * plankH;
    const tone = Math.floor((rand() - 0.5) * 24);
    bwCtx.fillStyle = `rgb(${168 + tone},${125 + Math.floor(tone * 0.75)},${79 + Math.floor(tone * 0.5)})`;
    bwCtx.fillRect(0, y + 2, 256, plankH - 3);
    bwCtx.fillStyle = '#5f4226';
    bwCtx.fillRect(0, y, 256, 2);
    // Tiny brass nail heads
    bwCtx.fillStyle = '#c8a256';
    bwCtx.beginPath();
    bwCtx.arc(18, y + plankH * 0.5, 2.5, 0, Math.PI * 2);
    bwCtx.arc(238, y + plankH * 0.5, 2.5, 0, Math.PI * 2);
    bwCtx.fill();
  }
  const boardwalkMap = track(finalizeTexture(bwCanvas, true, maxAnisotropy, 1, 2));

  // 4. Courtyard travertine stone tiles
  const [stCanvas, stCtx] = makeCanvas(256);
  const [stbCanvas, stbCtx] = makeCanvas(256);
  stCtx.fillStyle = '#b9b09f';
  stCtx.fillRect(0, 0, 256, 256);
  stbCtx.fillStyle = '#555555';
  stbCtx.fillRect(0, 0, 256, 256);
  const rows = 4;
  const cols = 4;
  const tw = 256 / cols;
  const th = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const xOffset = (r % 2) * (tw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const tx = c * tw + xOffset;
      const ty = r * th;
      const delta = Math.floor((rand() - 0.5) * 18);
      stCtx.fillStyle = `rgb(${214 + delta},${205 + delta},${189 + delta})`;
      stCtx.fillRect(tx + 2, ty + 2, tw - 4, th - 4);
      stbCtx.fillStyle = `rgb(${180 + delta},${180 + delta},${180 + delta})`;
      stbCtx.fillRect(tx + 2, ty + 2, tw - 4, th - 4);
    }
  }
  const stoneMap = track(finalizeTexture(stCanvas, true, maxAnisotropy, 2, 3));
  const stoneBump = track(finalizeTexture(stbCanvas, false, maxAnisotropy, 2, 3));

  // 5. Rippled sand bunker texture
  const [saCanvas, saCtx] = makeCanvas(256);
  const [sabCanvas, sabCtx] = makeCanvas(256);
  saCtx.fillStyle = '#e5cf9d';
  saCtx.fillRect(0, 0, 256, 256);
  sabCtx.fillStyle = '#808080';
  sabCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const ripple = Math.sin(y * 0.25) * 10;
    saCtx.fillStyle = `rgb(${Math.floor(228 + ripple)},${Math.floor(204 + ripple * 0.9)},${Math.floor(150 + ripple * 0.7)})`;
    saCtx.fillRect(0, y, 256, 1);
    const rv = Math.floor(128 + ripple * 4.5);
    sabCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    sabCtx.fillRect(0, y, 256, 1);
  }
  for (let i = 0; i < 3200; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    saCtx.fillStyle = rand() > 0.5 ? 'rgba(255,248,225,0.45)' : 'rgba(165,134,82,0.3)';
    saCtx.fillRect(x, y, 1.5, 1.5);
  }
  const sandMap = track(finalizeTexture(saCanvas, true, maxAnisotropy, 1, 1));
  const sandBump = track(finalizeTexture(sabCanvas, false, maxAnisotropy, 1, 1));

  // 6. Brass-and-teal chevron boost strip
  const [boCanvas, boCtx] = makeCanvas(256);
  boCtx.fillStyle = '#1f5c63';
  boCtx.fillRect(0, 0, 256, 256);
  boCtx.strokeStyle = '#f2c96b';
  boCtx.lineWidth = 22;
  boCtx.lineCap = 'round';
  boCtx.lineJoin = 'round';
  for (let i = 0; i < 3; i++) {
    const cy = 54 + i * 84;
    boCtx.beginPath();
    boCtx.moveTo(42, cy + 34);
    boCtx.lineTo(128, cy - 28);
    boCtx.lineTo(214, cy + 34);
    boCtx.stroke();
  }
  const boostMap = track(finalizeTexture(boCanvas, true, maxAnisotropy, 1, 1));

  // 7. Sunlit studio linen / pale oak tabletop backdrop
  const [stblCanvas, stblCtx] = makeCanvas(512);
  stblCtx.fillStyle = '#ddd0ba';
  stblCtx.fillRect(0, 0, 512, 512);
  // Subtle architectural drafting grid & warm linen weave
  stblCtx.strokeStyle = 'rgba(104, 84, 62, 0.15)';
  stblCtx.lineWidth = 1.5;
  for (let i = 0; i < 512; i += 64) {
    stblCtx.beginPath();
    stblCtx.moveTo(i, 0);
    stblCtx.lineTo(i, 512);
    stblCtx.stroke();
    stblCtx.beginPath();
    stblCtx.moveTo(0, i);
    stblCtx.lineTo(512, i);
    stblCtx.stroke();
  }
  for (let i = 0; i < 3500; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    stblCtx.fillStyle = rand() > 0.5 ? 'rgba(255,252,245,0.2)' : 'rgba(125,100,72,0.1)';
    stblCtx.fillRect(x, y, 2, 2);
  }
  const studioTableMap = track(finalizeTexture(stblCanvas, true, maxAnisotropy, 12, 12));

  // 8. Golf ball dimple bump map
  const [bdCanvas, bdCtx] = makeCanvas(256);
  bdCtx.fillStyle = '#dcdcdc';
  bdCtx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 12; row++) {
    for (let col = 0; col < 20; col++) {
      const cx = (col + (row % 2) * 0.5) * (256 / 20);
      const cy = (row + 0.5) * (256 / 12);
      const grad = bdCtx.createRadialGradient(cx, cy, 1, cx, cy, 5.2);
      grad.addColorStop(0, '#707070');
      grad.addColorStop(0.75, '#b8b8b8');
      grad.addColorStop(1, '#dcdcdc');
      bdCtx.fillStyle = grad;
      bdCtx.beginPath();
      bdCtx.arc(cx, cy, 5.4, 0, Math.PI * 2);
      bdCtx.fill();
    }
  }
  const ballDimpleBump = track(finalizeTexture(bdCanvas, false, maxAnisotropy, 1, 1));

  // 9. Soft radial contact shadow disc
  const [csCanvas, csCtx] = makeCanvas(128);
  const csGrad = csCtx.createRadialGradient(64, 64, 6, 64, 64, 58);
  csGrad.addColorStop(0, 'rgba(24, 18, 12, 0.52)');
  csGrad.addColorStop(0.55, 'rgba(24, 18, 12, 0.22)');
  csGrad.addColorStop(1, 'rgba(24, 18, 12, 0)');
  csCtx.fillStyle = csGrad;
  csCtx.fillRect(0, 0, 128, 128);
  const contactShadowMap = new THREE.CanvasTexture(csCanvas);
  contactShadowMap.colorSpace = THREE.SRGBColorSpace;
  allTextures.push(contactShadowMap);

  // 10. Lighthouse crimson & cream stripes
  const [lhCanvas, lhCtx] = makeCanvas(256);
  for (let i = 0; i < 6; i++) {
    lhCtx.fillStyle = i % 2 === 0 ? '#f4efe6' : '#b83f2e';
    lhCtx.fillRect(0, (i * 256) / 6, 256, 256 / 6 + 1);
  }
  const lighthouseStripeMap = track(finalizeTexture(lhCanvas, true, maxAnisotropy, 1, 1));

  function makeTurfMap(colorA: string, colorB: string, repeatX = 1, repeatY = 2): THREE.CanvasTexture {
    const [c, ctx] = makeCanvas(256);
    const stripes = 6;
    const stripeH = 256 / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? colorA : colorB;
      ctx.fillRect(0, i * stripeH, 256, stripeH + 1);
    }
    // Subtle felt speckles
    for (let i = 0; i < 4200; i++) {
      const x = rand() * 256;
      const y = rand() * 256;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,235,0.06)' : 'rgba(12,32,14,0.08)';
      ctx.fillRect(x, y, 2, 2);
    }
    return track(finalizeTexture(c, true, maxAnisotropy, repeatX, repeatY));
  }

  return {
    makeTurfMap,
    turfBump,
    woodMap,
    woodBump,
    boardwalkMap,
    stoneMap,
    stoneBump,
    sandMap,
    sandBump,
    boostMap,
    studioTableMap,
    ballDimpleBump,
    contactShadowMap,
    lighthouseStripeMap,
    dispose() {
      for (const tex of allTextures) tex.dispose();
    },
  };
}
