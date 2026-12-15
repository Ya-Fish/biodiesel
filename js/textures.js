import * as THREE from 'three';

/**
 * Procedural High-Resolution Canvas Textures for Photorealistic PBR Lab Surfaces
 */

export function createEpoxyFloorTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');

  // Comfortable mid-tone cool slate satin epoxy (easy on the eyes, zero glare)
  const grad = ctx.createLinearGradient(0, 0, 1024, 1024);
  grad.addColorStop(0, '#c6d0dc');
  grad.addColorStop(0.5, '#bcc8d6');
  grad.addColorStop(1, '#c3cedb');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);

  // Micro mineral speckles
  for (let i = 0; i < 2200; i++) {
    const x = Math.random() * 1024;
    const y = Math.random() * 1024;
    const r = Math.random() * 1.5 + 0.4;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.28)' : 'rgba(51,65,85,0.14)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Precision tile grid
  ctx.strokeStyle = 'rgba(51, 65, 85, 0.22)';
  ctx.lineWidth = 2;
  const step = 128;
  for (let i = 0; i <= 1024; i += step) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 1024); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(1024, i); ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createWallPanelTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Upper warm architectural gray-cream acoustic panels
  ctx.fillStyle = '#d8e0ea';
  ctx.fillRect(0, 0, 512, 340);

  // Lower dark slate lab wainscoting
  ctx.fillStyle = '#3b4a5e';
  ctx.fillRect(0, 340, 512, 172);

  // Brushed aluminum horizontal divider rail
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(0, 332, 512, 12);

  // Subtle vertical panel seams
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.16)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= 512; x += 128) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 512); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.12)';
  for (let y = 0; y <= 332; y += 85) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(7, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWindowBackdropTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Atmospheric soft daylight gradient (calm, realistic)
  const sky = ctx.createLinearGradient(0, 0, 0, 512);
  sky.addColorStop(0, '#38bdf8');
  sky.addColorStop(0.42, '#7dd3fc');
  sky.addColorStop(0.75, '#cbd5e1');
  sky.addColorStop(1, '#94a3b8');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1024, 512);

  // Soft wispy clouds
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  [
    [160, 110, 140, 26],
    [470, 82, 190, 30],
    [820, 130, 150, 24]
  ].forEach(([cx, cy, rx, ry]) => {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // Distant atmospheric research campus skyline with glass curtain walls
  const buildings = [
    { x: 20, w: 120, h: 195, col: '#64748b' },
    { x: 155, w: 145, h: 235, col: '#475569' },
    { x: 320, w: 110, h: 175, col: '#64748b' },
    { x: 455, w: 170, h: 260, col: '#334155' },
    { x: 645, w: 135, h: 205, col: '#475569' },
    { x: 800, w: 195, h: 220, col: '#64748b' }
  ];
  buildings.forEach((b) => {
    const topY = 405 - b.h;
    ctx.fillStyle = b.col;
    ctx.fillRect(b.x, topY, b.w, b.h + 107);
    // Subtle reflective window rows
    ctx.fillStyle = 'rgba(186, 230, 253, 0.25)';
    for (let wy = topY + 14; wy < 395; wy += 22) {
      ctx.fillRect(b.x + 8, wy, b.w - 16, 10);
    }
  });

  // Horizon lawn & realistic dark-olive/emerald layered trees
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 405, 1024, 107);

  for (let i = 0; i < 28; i++) {
    const tx = i * 38 + (i % 3) * 7;
    const ty = 408 + (i % 2) * 8;
    const rad = 24 + (i % 4) * 9;
    const grad = ctx.createRadialGradient(tx - 6, ty - 10, 4, tx, ty, rad);
    grad.addColorStop(0, '#10b981');
    grad.addColorStop(0.6, '#065f46');
    grad.addColorStop(1, '#064e3b');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(tx, ty, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createHazardStripeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#1e293b';
  for (let x = -64; x < 320; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 64);
    ctx.lineTo(x + 24, 64);
    ctx.lineTo(x + 56, 0);
    ctx.lineTo(x + 32, 0);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSignageTexture(title, subtitle, accentColor = '#0ea5e9', badge = 'K3 LAB') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = accentColor;
  ctx.fillRect(0, 0, 512, 52);

  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 504, 248);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 24px "Segoe UI", Arial, sans-serif';
  ctx.fillText(badge, 24, 36);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 32px "Segoe UI", Arial, sans-serif';
  ctx.fillText(title, 24, 114);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '20px "Segoe UI", Arial, sans-serif';
  subtitle.split('\n').forEach((line, idx) => {
    ctx.fillText(line, 24, 160 + idx * 32);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSNIPosterTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 640);
  ctx.fillStyle = '#10b981';
  ctx.fillRect(0, 0, 512, 76);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 26px "Segoe UI", sans-serif';
  ctx.fillText('STANDAR MUTU SNI 7182:2015', 26, 48);

  const rows = [
    ['Kadar Ester Metil (FAME)', 'min. 96.5 %-massa'],
    ['Angka Asam / FFA', 'maks. 0.5 mg-KOH/g'],
    ['Viskositas Kinematik (40°C)', '2.3 – 6.0 cSt'],
    ['Densitas (40°C)', '850 – 890 kg/m³'],
    ['Kadar Air & Sedimen', 'maks. 0.05 %-vol'],
    ['Angka Setana', 'min. 51'],
    ['Gliserol Total', 'maks. 0.24 %-massa'],
    ['pH Netral Pencucian', '6.8 – 7.4']
  ];

  rows.forEach((r, idx) => {
    const y = 120 + idx * 60;
    ctx.fillStyle = idx % 2 === 0 ? '#1e293b' : '#162032';
    ctx.fillRect(22, y - 34, 468, 48);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '19px "Segoe UI", sans-serif';
    ctx.fillText(r[0], 34, y - 4);
    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 19px "Consolas", monospace';
    ctx.fillText(r[1], 290, y - 4);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBottleLabelTexture(name, formula, accent, hazard) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 512, 46);
  ctx.fillRect(0, 224, 512, 32);

  ctx.save();
  ctx.translate(438, 134);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-34, -34, 68, 68);
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 8;
  ctx.strokeRect(-34, -34, 68, 68);
  ctx.restore();
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 28px "Segoe UI", sans-serif';
  ctx.fillText('!', 432, 144);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px "Segoe UI", Arial, sans-serif';
  ctx.fillText(hazard, 20, 31);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 32px "Segoe UI", Arial, sans-serif';
  ctx.fillText(name, 20, 112);

  ctx.fillStyle = '#334155';
  ctx.font = 'bold 26px "Consolas", monospace';
  ctx.fillText(formula, 20, 162);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px "Segoe UI", Arial, sans-serif';
  ctx.fillText('BOROSILICATE GL45 · ANALYTICAL REAGENT', 20, 246);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createMirrorInspectionTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 768;
  const ctx = canvas.getContext('2d');
  return { canvas, ctx, texture: new THREE.CanvasTexture(canvas) };
}

export function updateMirrorInspectionCanvas(mirrorObj, state) {
  const { ctx, texture } = mirrorObj;
  const items = [
    { key: 'labCoat', label: 'Jas Lab Putih' },
    { key: 'goggles', label: 'Kacamata Safety' },
    { key: 'respirator', label: 'Respirator Kimia' },
    { key: 'gloves', label: 'Sarung Tangan Nitril' },
    { key: 'earmuffs', label: 'Pelindung Telinga' }
  ];
  const count = items.filter((i) => state.ppe[i.key]).length;
  const allDone = count === items.length;

  const grad = ctx.createLinearGradient(0, 0, 512, 768);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(0.45, '#1e293b');
  grad.addColorStop(1, '#0b1324');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 768);

  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  ctx.beginPath();
  ctx.moveTo(0, 120); ctx.lineTo(512, 0); ctx.lineTo(512, 160); ctx.lineTo(0, 280);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = allDone ? '#10b981' : '#38bdf8';
  ctx.font = 'bold 26px "Segoe UI", sans-serif';
  ctx.fillText('SMART MIRROR · INSPEKSI APD', 40, 68);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '19px "Segoe UI", sans-serif';
  ctx.fillText(`Praktikan: ${state.student.name || 'Mahasiswa'}`, 40, 102);

  ctx.strokeStyle = allDone ? 'rgba(16,185,129,0.55)' : 'rgba(56,189,248,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(256, 210, 44, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(184, 268, 144, 150, 28);
  ctx.stroke();

  if (state.ppe.goggles) {
    ctx.fillStyle = 'rgba(56,189,248,0.65)';
    ctx.fillRect(222, 194, 68, 18);
  }
  if (state.ppe.respirator) {
    ctx.fillStyle = 'rgba(250,204,21,0.75)';
    ctx.beginPath();
    ctx.arc(256, 232, 16, 0, Math.PI * 2);
    ctx.fill();
  }
  if (state.ppe.earmuffs) {
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(202, 190, 12, 34);
    ctx.fillRect(298, 190, 12, 34);
  }
  if (state.ppe.labCoat) {
    ctx.fillStyle = 'rgba(248,250,252,0.8)';
    ctx.beginPath();
    ctx.roundRect(190, 274, 132, 138, 22);
    ctx.fill();
  }
  if (state.ppe.gloves) {
    ctx.fillStyle = '#0ea5e9';
    ctx.beginPath();
    ctx.arc(166, 390, 18, 0, Math.PI * 2);
    ctx.arc(346, 390, 18, 0, Math.PI * 2);
    ctx.fill();
  }

  items.forEach((item, idx) => {
    const y = 472 + idx * 46;
    const ok = state.ppe[item.key];
    ctx.fillStyle = ok ? 'rgba(16,185,129,0.18)' : 'rgba(255,255,255,0.05)';
    ctx.beginPath();
    ctx.roundRect(40, y - 28, 432, 38, 10);
    ctx.fill();

    ctx.fillStyle = ok ? '#34d399' : '#64748b';
    ctx.font = 'bold 22px "Segoe UI", sans-serif';
    ctx.fillText(ok ? '✓' : '○', 58, y);

    ctx.fillStyle = ok ? '#f8fafc' : '#94a3b8';
    ctx.font = '20px "Segoe UI", sans-serif';
    ctx.fillText(item.label, 96, y);
  });

  ctx.fillStyle = allDone ? '#059669' : '#0284c7';
  ctx.beginPath();
  ctx.roundRect(40, 700, 432, 46, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px "Segoe UI", sans-serif';
  ctx.fillText(
    allDone ? 'K3 VERIFIED · AKSES MEJA REAKSI TERBUKA' : `STATUS APD: ${count} / 5 TERPASANG`,
    58,
    730
  );

  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
}

export function createHotplateDisplayCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return { canvas, ctx, texture };
}

export function updateHotplateDisplay(disp, tempC, targetTempC, rpm) {
  const { ctx, texture } = disp;
  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, 256, 96);

  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, 252, 92);

  ctx.fillStyle = '#f97316';
  ctx.font = 'bold 30px "Consolas", monospace';
  ctx.fillText(`${tempC.toFixed(1)}°C`, 16, 44);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '16px "Consolas", monospace';
  ctx.fillText(`SET:${Math.round(targetTempC)}°C`, 16, 76);

  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 28px "Consolas", monospace';
  ctx.fillText(`${Math.round(rpm)}`, 156, 44);

  ctx.fillStyle = '#7dd3fc';
  ctx.font = '15px "Consolas", monospace';
  ctx.fillText('RPM', 156, 76);

  texture.needsUpdate = true;
}

export function createDigitalLcdCanvas(bg = '#07141f') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 128);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return { canvas, ctx, texture };
}

export function createSoftSmokeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(255,255,255,0.9)');
  grad.addColorStop(0.4, 'rgba(255,255,255,0.45)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}
