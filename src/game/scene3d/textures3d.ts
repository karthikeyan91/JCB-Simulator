import * as THREE from 'three';

export interface ProceduralTextureSet {
  soilBump: THREE.CanvasTexture;
  soilAlbedo: THREE.CanvasTexture;
  rockBump: THREE.CanvasTexture;
  hazardStripe: THREE.CanvasTexture;
  jcbBadge: THREE.CanvasTexture;
  haulerBadge: THREE.CanvasTexture;
  cabDashboard: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const aniso = Math.max(1, Math.min(8, maxAnisotropy));

  // 1. Tileable grayscale soil bump/roughness map (Linear NoColorSpace)
  const [bumpC, bumpCtx] = makeCanvas(256, 256);
  bumpCtx.fillStyle = '#808080';
  bumpCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 520; i++) {
    const x = (i * 73 + (i % 5) * 19) % 256;
    const y = (i * 137 + (i % 7) * 11) % 256;
    const r = 1.8 + (i % 6);
    const lum = 88 + ((i * 41) % 94);
    bumpCtx.fillStyle = `rgb(${lum},${lum},${lum})`;
    bumpCtx.beginPath();
    bumpCtx.arc(x, y, r, 0, Math.PI * 2);
    bumpCtx.fill();
  }
  const soilBump = new THREE.CanvasTexture(bumpC);
  soilBump.wrapS = THREE.RepeatWrapping;
  soilBump.wrapT = THREE.RepeatWrapping;
  soilBump.repeat.set(14, 10);
  soilBump.anisotropy = aniso;

  // 2. Organic earthen gravel albedo grain (SRGB, no straight stripe artifacts)
  const [albedoC, albedoCtx] = makeCanvas(256, 256);
  albedoCtx.fillStyle = '#dfd5c9';
  albedoCtx.fillRect(0, 0, 256, 256);
  // Soft irregular mineral patches
  for (let i = 0; i < 65; i++) {
    const x = (i * 83 + 17) % 256;
    const y = (i * 149 + 31) % 256;
    const rx = 14 + (i % 22);
    const ry = 10 + ((i * 3) % 16);
    albedoCtx.fillStyle =
      i % 2 === 0 ? 'rgba(92, 64, 40, 0.08)' : 'rgba(255, 248, 236, 0.07)';
    albedoCtx.beginPath();
    albedoCtx.ellipse(x, y, rx, ry, (i % 6) * 0.5, 0, Math.PI * 2);
    albedoCtx.fill();
  }
  // Fine gravel & pebble flecks
  for (let i = 0; i < 420; i++) {
    const x = (i * 97 + (i % 13) * 7) % 256;
    const y = (i * 53 + (i % 11) * 13) % 256;
    const r = 1.5 + (i % 4) * 0.9;
    albedoCtx.fillStyle =
      i % 3 === 0
        ? 'rgba(58, 40, 24, 0.16)'
        : i % 3 === 1
          ? 'rgba(130, 102, 76, 0.14)'
          : 'rgba(255, 250, 242, 0.14)';
    albedoCtx.beginPath();
    albedoCtx.arc(x, y, r, 0, Math.PI * 2);
    albedoCtx.fill();
  }
  const soilAlbedo = new THREE.CanvasTexture(albedoC);
  soilAlbedo.colorSpace = THREE.SRGBColorSpace;
  soilAlbedo.wrapS = THREE.RepeatWrapping;
  soilAlbedo.wrapT = THREE.RepeatWrapping;
  soilAlbedo.repeat.set(12, 9);
  soilAlbedo.anisotropy = aniso;

  // 3. Rock / concrete micro-relief bump map
  const [rockC, rockCtx] = makeCanvas(128, 128);
  rockCtx.fillStyle = '#7c7c7c';
  rockCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 180; i++) {
    const x = (i * 47) % 128;
    const y = (i * 89) % 128;
    const v = 70 + ((i * 29) % 115);
    rockCtx.fillStyle = `rgb(${v},${v},${v})`;
    rockCtx.fillRect(x, y, 6 + (i % 9), 5 + (i % 7));
  }
  const rockBump = new THREE.CanvasTexture(rockC);
  rockBump.wrapS = THREE.RepeatWrapping;
  rockBump.wrapT = THREE.RepeatWrapping;
  rockBump.repeat.set(2, 2);
  rockBump.anisotropy = aniso;

  // 4. Industrial JCB Hazard Stripe Decal (SRGB)
  const [hazC, hazCtx] = makeCanvas(256, 64);
  hazCtx.fillStyle = '#E89B00';
  hazCtx.fillRect(0, 0, 256, 64);
  hazCtx.fillStyle = '#181B20';
  for (let x = -64; x < 320; x += 36) {
    hazCtx.beginPath();
    hazCtx.moveTo(x, 64);
    hazCtx.lineTo(x + 18, 64);
    hazCtx.lineTo(x + 42, 0);
    hazCtx.lineTo(x + 24, 0);
    hazCtx.closePath();
    hazCtx.fill();
  }
  const hazardStripe = new THREE.CanvasTexture(hazC);
  hazardStripe.colorSpace = THREE.SRGBColorSpace;
  hazardStripe.wrapS = THREE.RepeatWrapping;
  hazardStripe.wrapT = THREE.ClampToEdgeWrapping;
  hazardStripe.anisotropy = aniso;

  // 5. Crisp JCB Side Hood Emblem Decal (SRGB)
  const [jcbC, jcbCtx] = makeCanvas(256, 96);
  jcbCtx.fillStyle = '#171A1F';
  jcbCtx.fillRect(0, 0, 256, 96);
  jcbCtx.strokeStyle = '#F0A800';
  jcbCtx.lineWidth = 5;
  jcbCtx.strokeRect(5, 5, 246, 86);
  jcbCtx.fillStyle = '#F0A800';
  jcbCtx.font = '800 66px "Barlow Condensed", Impact, sans-serif';
  jcbCtx.textAlign = 'center';
  jcbCtx.textBaseline = 'middle';
  jcbCtx.fillText('JCB', 128, 52);
  const jcbBadge = new THREE.CanvasTexture(jcbC);
  jcbBadge.colorSpace = THREE.SRGBColorSpace;
  jcbBadge.anisotropy = aniso;

  // 6. JCB HAULER Dump Bed Side Stencil (SRGB)
  const [haulC, haulCtx] = makeCanvas(512, 160);
  haulCtx.fillStyle = '#DA9100';
  haulCtx.fillRect(0, 0, 512, 160);
  haulCtx.fillStyle = '#B87700';
  for (let x = 80; x < 460; x += 110) {
    haulCtx.fillRect(x, 12, 14, 136);
  }
  haulCtx.strokeStyle = '#1A1E24';
  haulCtx.lineWidth = 8;
  haulCtx.strokeRect(4, 4, 504, 152);
  haulCtx.fillStyle = '#14171B';
  haulCtx.font = '800 66px "Barlow Condensed", Impact, sans-serif';
  haulCtx.textAlign = 'center';
  haulCtx.textBaseline = 'middle';
  haulCtx.fillText('JCB HAULER', 256, 84);
  const haulerBadge = new THREE.CanvasTexture(haulC);
  haulerBadge.colorSpace = THREE.SRGBColorSpace;
  haulerBadge.anisotropy = aniso;

  // 7. First-Person Cab Instrument Console LCD Display (SRGB)
  const [dashC, dashCtx] = makeCanvas(256, 128);
  dashCtx.fillStyle = '#0D1218';
  dashCtx.fillRect(0, 0, 256, 128);
  dashCtx.strokeStyle = '#334155';
  dashCtx.lineWidth = 4;
  dashCtx.strokeRect(4, 4, 248, 120);
  // Top amber header
  dashCtx.fillStyle = '#E89B00';
  dashCtx.fillRect(10, 10, 236, 20);
  dashCtx.fillStyle = '#111418';
  dashCtx.font = '700 13px "JetBrains Mono", monospace';
  dashCtx.textAlign = 'left';
  dashCtx.textBaseline = 'middle';
  dashCtx.fillText('JCB JS220 HYD-SYS', 16, 20);
  // Left tachometer dial
  dashCtx.strokeStyle = '#475569';
  dashCtx.lineWidth = 5;
  dashCtx.beginPath();
  dashCtx.arc(58, 78, 30, Math.PI * 0.8, Math.PI * 2.2);
  dashCtx.stroke();
  dashCtx.strokeStyle = '#F5B800';
  dashCtx.beginPath();
  dashCtx.arc(58, 78, 30, Math.PI * 0.8, Math.PI * 1.75);
  dashCtx.stroke();
  dashCtx.fillStyle = '#F8FAFC';
  dashCtx.font = '700 14px "JetBrains Mono", monospace';
  dashCtx.textAlign = 'center';
  dashCtx.fillText('1850', 58, 80);
  dashCtx.fillStyle = '#94A3B8';
  dashCtx.font = '600 9px "JetBrains Mono", monospace';
  dashCtx.fillText('RPM', 58, 96);
  // Right hydraulic pressure bars
  const labels = ['HYD PSI', 'BOOM', 'TEMP'];
  const fills = [0.84, 0.68, 0.45];
  const colors = ['#34D399', '#F5B800', '#38BDF8'];
  for (let i = 0; i < 3; i++) {
    const by = 46 + i * 24;
    dashCtx.fillStyle = '#94A3B8';
    dashCtx.font = '600 10px "JetBrains Mono", monospace';
    dashCtx.textAlign = 'left';
    dashCtx.fillText(labels[i], 108, by + 6);
    dashCtx.fillStyle = '#1E293B';
    dashCtx.fillRect(158, by, 80, 12);
    dashCtx.fillStyle = colors[i];
    dashCtx.fillRect(158, by, Math.round(80 * fills[i]), 12);
  }
  const cabDashboard = new THREE.CanvasTexture(dashC);
  cabDashboard.colorSpace = THREE.SRGBColorSpace;
  cabDashboard.anisotropy = aniso;

  // 8. Soft Radial Contact Shadow Disc (for grounded vehicles & props)
  const [shC, shCtx] = makeCanvas(128, 128);
  const grad = shCtx.createRadialGradient(64, 64, 10, 64, 64, 62);
  grad.addColorStop(0, 'rgba(8, 10, 14, 0.72)');
  grad.addColorStop(0.55, 'rgba(8, 10, 14, 0.35)');
  grad.addColorStop(1, 'rgba(8, 10, 14, 0)');
  shCtx.fillStyle = grad;
  shCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(shC);

  return {
    soilBump,
    soilAlbedo,
    rockBump,
    hazardStripe,
    jcbBadge,
    haulerBadge,
    cabDashboard,
    contactShadow,
    dispose: () => {
      soilBump.dispose();
      soilAlbedo.dispose();
      rockBump.dispose();
      hazardStripe.dispose();
      jcbBadge.dispose();
      haulerBadge.dispose();
      cabDashboard.dispose();
      contactShadow.dispose();
    },
  };
}
