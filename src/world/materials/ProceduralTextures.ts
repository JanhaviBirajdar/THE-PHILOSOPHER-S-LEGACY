import * as THREE from 'three';

export interface PBRTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

const cache = new Map<string, PBRTextureSet>();

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeTexture(canvas: HTMLCanvasElement, repeatX: number, repeatY: number, isColor: boolean): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

function seededRand(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function getStoneTexture(repeatX = 4, repeatY = 4, tint = '#484a4f'): PBRTextureSet {
  const key = `stone_${repeatX}_${repeatY}_${tint}`;
  if (cache.has(key)) return cache.get(key)!;

  const size = 256;
  const [cCol, ctxCol] = makeCanvas(size);
  const [cBump, ctxBump] = makeCanvas(size);
  const rand = seededRand(101);

  ctxCol.fillStyle = '#252629';
  ctxCol.fillRect(0, 0, size, size);
  ctxBump.fillStyle = '#202020';
  ctxBump.fillRect(0, 0, size, size);

  const rows = 6;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 4;
    const colW = size / cols;
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset;
      const y = r * rowH;
      const v = Math.floor((rand() - 0.5) * 26);
      const base = new THREE.Color(tint);
      base.offsetHSL(0, 0, v / 255);
      ctxCol.fillStyle = `#${base.getHexString()}`;
      ctxCol.fillRect(x + 2, y + 2, colW - 4, rowH - 4);

      const bv = 140 + Math.floor(rand() * 70);
      ctxBump.fillStyle = `rgb(${bv},${bv},${bv})`;
      ctxBump.fillRect(x + 2, y + 2, colW - 4, rowH - 4);
    }
  }

  // Weathering grain & subtle moss/soot speckles
  for (let i = 0; i < 1600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const alpha = rand() * 0.14;
    ctxCol.fillStyle = rand() > 0.5 ? `rgba(12,14,16,${alpha})` : `rgba(210,205,190,${alpha * 0.6})`;
    ctxCol.fillRect(x, y, 2, 2);
    ctxBump.fillStyle = rand() > 0.5 ? 'rgba(60,60,60,0.22)' : 'rgba(235,235,235,0.2)';
    ctxBump.fillRect(x, y, 2, 2);
  }

  const set: PBRTextureSet = {
    map: finalizeTexture(cCol, repeatX, repeatY, true),
    bumpMap: finalizeTexture(cBump, repeatX, repeatY, false),
  };
  cache.set(key, set);
  return set;
}

export function getWoodTexture(repeatX = 2, repeatY = 2, tint = '#4a3121'): PBRTextureSet {
  const key = `wood_${repeatX}_${repeatY}_${tint}`;
  if (cache.has(key)) return cache.get(key)!;

  const size = 256;
  const [cCol, ctxCol] = makeCanvas(size);
  const [cBump, ctxBump] = makeCanvas(size);
  const rand = seededRand(202);

  const base = new THREE.Color(tint);
  ctxCol.fillStyle = `#${base.getHexString()}`;
  ctxCol.fillRect(0, 0, size, size);
  ctxBump.fillStyle = '#909090';
  ctxBump.fillRect(0, 0, size, size);

  const planks = 6;
  const plankW = size / planks;
  for (let p = 0; p < planks; p++) {
    const x = p * plankW;
    const shade = (rand() - 0.5) * 0.08;
    const pc = base.clone().offsetHSL(0, 0, shade);
    ctxCol.fillStyle = `#${pc.getHexString()}`;
    ctxCol.fillRect(x + 1, 0, plankW - 2, size);

    ctxCol.fillStyle = 'rgba(15,10,6,0.65)';
    ctxCol.fillRect(x, 0, 2, size);
    ctxBump.fillStyle = '#252525';
    ctxBump.fillRect(x, 0, 2, size);

    // Wood grain streaks
    for (let g = 0; g < 35; g++) {
      const gx = x + 3 + rand() * (plankW - 6);
      ctxCol.fillStyle = rand() > 0.5 ? 'rgba(20,12,8,0.16)' : 'rgba(140,95,60,0.1)';
      ctxCol.fillRect(gx, 0, 1.5, size);
      ctxBump.fillStyle = rand() > 0.5 ? 'rgba(110,110,110,0.25)' : 'rgba(175,175,175,0.22)';
      ctxBump.fillRect(gx, 0, 1.5, size);
    }
  }

  const set: PBRTextureSet = {
    map: finalizeTexture(cCol, repeatX, repeatY, true),
    bumpMap: finalizeTexture(cBump, repeatX, repeatY, false),
  };
  cache.set(key, set);
  return set;
}

export function getCobbleTexture(repeatX = 6, repeatY = 6): PBRTextureSet {
  const key = `cobble_${repeatX}_${repeatY}`;
  if (cache.has(key)) return cache.get(key)!;

  const size = 256;
  const [cCol, ctxCol] = makeCanvas(size);
  const [cBump, ctxBump] = makeCanvas(size);
  const rand = seededRand(303);

  ctxCol.fillStyle = '#1b1d22';
  ctxCol.fillRect(0, 0, size, size);
  ctxBump.fillStyle = '#181818';
  ctxBump.fillRect(0, 0, size, size);

  const grid = 8;
  const step = size / grid;
  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      const cx = (c + 0.5 + ((r % 2) * 0.3 - 0.15)) * step;
      const cy = (r + 0.5) * step;
      const rx = step * (0.36 + rand() * 0.08);
      const ry = step * (0.32 + rand() * 0.08);

      const lum = 46 + Math.floor(rand() * 28);
      ctxCol.fillStyle = `rgb(${lum},${lum + 2},${lum + 7})`;
      ctxCol.beginPath();
      ctxCol.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctxCol.fill();

      const bLum = 155 + Math.floor(rand() * 80);
      ctxBump.fillStyle = `rgb(${bLum},${bLum},${bLum})`;
      ctxBump.beginPath();
      ctxBump.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctxBump.fill();
    }
  }

  const set: PBRTextureSet = {
    map: finalizeTexture(cCol, repeatX, repeatY, true),
    bumpMap: finalizeTexture(cBump, repeatX, repeatY, false),
  };
  cache.set(key, set);
  return set;
}

export function getForestGroundTexture(repeatX = 8, repeatY = 8): PBRTextureSet {
  const key = `forest_${repeatX}_${repeatY}`;
  if (cache.has(key)) return cache.get(key)!;

  const size = 256;
  const [cCol, ctxCol] = makeCanvas(size);
  const [cBump, ctxBump] = makeCanvas(size);
  const rand = seededRand(404);

  ctxCol.fillStyle = '#182118';
  ctxCol.fillRect(0, 0, size, size);
  ctxBump.fillStyle = '#707070';
  ctxBump.fillRect(0, 0, size, size);

  for (let i = 0; i < 2400; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 1 + rand() * 3.5;
    const tone = rand();
    ctxCol.fillStyle =
      tone < 0.35
        ? 'rgba(28, 40, 26, 0.45)'
        : tone < 0.7
          ? 'rgba(38, 30, 22, 0.4)'
          : 'rgba(18, 28, 20, 0.5)';
    ctxCol.beginPath();
    ctxCol.arc(x, y, rad, 0, Math.PI * 2);
    ctxCol.fill();

    const bv = Math.floor(80 + rand() * 140);
    ctxBump.fillStyle = `rgba(${bv},${bv},${bv},0.35)`;
    ctxBump.fillRect(x, y, rad, rad);
  }

  const set: PBRTextureSet = {
    map: finalizeTexture(cCol, repeatX, repeatY, true),
    bumpMap: finalizeTexture(cBump, repeatX, repeatY, false),
  };
  cache.set(key, set);
  return set;
}

export function getClothTexture(tint = '#1b2638'): PBRTextureSet {
  const key = `cloth_${tint}`;
  if (cache.has(key)) return cache.get(key)!;

  const size = 128;
  const [cCol, ctxCol] = makeCanvas(size);
  const [cBump, ctxBump] = makeCanvas(size);

  ctxCol.fillStyle = tint;
  ctxCol.fillRect(0, 0, size, size);
  ctxBump.fillStyle = '#808080';
  ctxBump.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 2) {
    ctxCol.fillStyle = 'rgba(0,0,0,0.08)';
    ctxCol.fillRect(0, y, size, 1);
    ctxBump.fillStyle = y % 4 === 0 ? '#9c9c9c' : '#646464';
    ctxBump.fillRect(0, y, size, 1);
  }
  for (let x = 0; x < size; x += 2) {
    ctxCol.fillStyle = 'rgba(255,255,255,0.03)';
    ctxCol.fillRect(x, 0, 1, size);
  }

  const set: PBRTextureSet = {
    map: finalizeTexture(cCol, 2, 2, true),
    bumpMap: finalizeTexture(cBump, 2, 2, false),
  };
  cache.set(key, set);
  return set;
}
