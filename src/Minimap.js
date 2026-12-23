/**
 * North-up scrolling minimap. The whole colony is pre-rendered once to an
 * offscreen canvas and each frame shows a 180 px window around the player.
 */
export class Minimap {
  constructor(canvas, mapData) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.size = canvas.width;
    this.bounds = { minX: -135, maxX: 200, minZ: -252, maxZ: 252 };
    this.scale = 2;
    this.radius = 80; // metres shown on each side
    this.off = document.createElement('canvas');
    this.off.width = Math.round((this.bounds.maxX - this.bounds.minX) * this.scale);
    this.off.height = Math.round((this.bounds.maxZ - this.bounds.minZ) * this.scale);
    this._renderStatic(mapData);
  }

  _wx(x) {
    return (x - this.bounds.minX) * this.scale;
  }

  _wz(z) {
    return (z - this.bounds.minZ) * this.scale;
  }

  _renderStatic(mapData) {
    const ctx = this.off.getContext('2d');
    const W = this.off.width;
    const H = this.off.height;
    ctx.fillStyle = '#c7ae85';
    ctx.fillRect(0, 0, W, H);

    // Large sandy variation patches
    ctx.fillStyle = 'rgba(160,130,88,0.22)';
    for (let i = 0; i < 26; i++) {
      const x = (i * 197) % W;
      const y = (i * 331) % H;
      ctx.beginPath();
      ctx.ellipse(x, y, 40 + (i % 5) * 16, 26 + (i % 4) * 14, i, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sea View beach and the sea on the east side
    const sea = mapData.water || { x1: 176, x2: 200 };
    ctx.fillStyle = '#e3cd9d';
    ctx.fillRect(this._wx(150), 0, (sea.x1 - 150) * this.scale, H);
    ctx.fillStyle = '#2f7fa8';
    ctx.fillRect(this._wx(sea.x1), 0, W - this._wx(sea.x1), H);
    ctx.strokeStyle = 'rgba(244, 252, 252, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(this._wx(sea.x1), 0);
    ctx.lineTo(this._wx(sea.x1), H);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 1;
    for (let wx = sea.x1 + 6; wx < this.bounds.maxX; wx += 6) {
      ctx.beginPath();
      ctx.moveTo(this._wx(wx), 0);
      ctx.lineTo(this._wx(wx), H);
      ctx.stroke();
    }

    // Fields / open plots
    for (const f of mapData.fields) {
      ctx.save();
      ctx.translate(this._wx(f.x), this._wz(f.z));
      if (f.rot) ctx.rotate(-f.rot);
      ctx.fillStyle = f.tint || '#98a06d';
      ctx.globalAlpha = 0.85;
      ctx.fillRect((-f.w / 2) * this.scale, (-f.d / 2) * this.scale, f.w * this.scale, f.d * this.scale);
      ctx.globalAlpha = 0.3;
      ctx.strokeStyle = '#6f7a4c';
      ctx.lineWidth = 1;
      const step = 7 * this.scale;
      for (let y = (-f.d / 2) * this.scale + step; y < (f.d / 2) * this.scale; y += step) {
        ctx.beginPath();
        ctx.moveTo((-f.w / 2) * this.scale, y);
        ctx.lineTo((f.w / 2) * this.scale, y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Roads: colony streets first, main road on top
    const drawRoad = (r, width, color) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(this._wx(r.x1), this._wz(r.z1));
      ctx.lineTo(this._wx(r.x2), this._wz(r.z2));
      ctx.stroke();
    };
    for (const r of mapData.roads) if (!r.main) drawRoad(r, Math.max(2, r.width * 0.22 * this.scale), '#efe6d4');
    for (const r of mapData.roads) if (!r.main) drawRoad(r, Math.max(1.4, r.width * 0.14 * this.scale), '#8b8984');
    for (const r of mapData.roads) if (r.main) drawRoad(r, 4.0 * this.scale, '#f3dfaf');
    for (const r of mapData.roads) if (r.main) drawRoad(r, 3.4 * this.scale, '#8f8d88');
    for (const r of mapData.roads) if (r.main) {
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = 'rgba(255,224,130,0.85)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(this._wx(r.x1), this._wz(r.z1));
      ctx.lineTo(this._wx(r.x2), this._wz(r.z2));
      ctx.stroke();
      ctx.restore();
    }

    // Trees
    for (const t of mapData.trees) {
      ctx.fillStyle = t.small ? 'rgba(72,98,54,0.62)' : 'rgba(58,88,47,0.8)';
      ctx.beginPath();
      ctx.arc(this._wx(t.x), this._wz(t.z), t.small ? 1.5 : 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Buildings
    for (const b of mapData.buildings) {
      ctx.save();
      ctx.translate(this._wx(b.x), this._wz(b.z));
      ctx.rotate(-b.rot);
      const pad = 0.6 * this.scale;
      const w = b.w * this.scale - pad;
      const d = b.d * this.scale - pad;
      let fill = '#e6d6b8';
      let stroke = '#9d8968';
      if (b.type === 'shop') { fill = '#e9b56d'; stroke = '#9a5d25'; }
      if (b.type === 'factory') { fill = '#c98d6e'; stroke = '#7a4a33'; }
      if (b.type === 'mosque') { fill = '#f5f1e6'; stroke = '#4d8c6b'; }
      if (b.type === 'construction') { fill = '#cfc4b2'; stroke = '#8a8172'; }
      if (b.type === 'market') { fill = '#c06a4a'; stroke = '#6f2f1c'; }
      if (b.type === 'mazar') { fill = '#fbf9f2'; stroke = '#8a9a8c'; }
      if (b.type === 'tower') { fill = '#6f93b4'; stroke = '#2f4f6b'; }
      if (b.type === 'monument') { fill = '#b9bfc5'; stroke = '#5f666c'; }
      ctx.fillStyle = fill;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.2;
      ctx.fillRect(-w / 2, -d / 2, w, d);
      ctx.strokeRect(-w / 2, -d / 2, w, d);
      ctx.restore();
    }

    // Landmark labels
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label = (text, x, z, color, size = 11) => {
      ctx.font = `800 ${size}px Arial, sans-serif`;
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(30,24,16,0.85)';
      ctx.strokeText(text, this._wx(x), this._wz(z));
      ctx.fillStyle = color;
      ctx.fillText(text, this._wx(x), this._wz(z));
    };
    label('BURNS ROAD', 27, -62, '#fff3dc', 10);
    label('BURNS ROAD', -60, -152, '#fff3dc', 9);
    label('KORANGI IND.', 58, -90, '#fff3dc', 10);
    label('JAMIA MASJID', -85, 6, '#fff8e8', 10);
    label('SHAHRAH-E-FAISAL', 98, -22, '#fff3dc', 10);
    for (const lm of mapData.landmarks || []) {
      const size = lm.kind === 'tower' ? 9 : 10;
      const ly = lm.kind === 'mazar' ? lm.z : lm.z - 1.5;
      label(lm.name, lm.x, ly, '#fff8e8', size);
    }

    // Home pin
    const hx = this._wx(mapData.home.x);
    const hz = this._wz(mapData.home.z);
    ctx.fillStyle = '#1f6ff2';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(hx, hz, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(hx, hz - 4.5);
    ctx.lineTo(hx + 4.2, hz - 0.5);
    ctx.lineTo(hx + 2.6, hz - 0.5);
    ctx.lineTo(hx + 2.6, hz + 3.6);
    ctx.lineTo(hx - 2.6, hz + 3.6);
    ctx.lineTo(hx - 2.6, hz - 0.5);
    ctx.lineTo(hx - 4.2, hz - 0.5);
    ctx.closePath();
    ctx.fill();
    label('HOME', mapData.home.x, mapData.home.z + 8.5, '#d8e8ff', 10);
  }

  draw(playerX, playerZ, facing, npcDots = null) {
    const ctx = this.ctx;
    const S = this.size;
    const half = S / 2;
    const px = this._wx(playerX);
    const pz = this._wz(playerZ);

    ctx.clearRect(0, 0, S, S);
    ctx.save();
    ctx.beginPath();
    ctx.arc(half, half, half - 1, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = '#bfa77f';
    ctx.fillRect(0, 0, S, S);

    const sx0 = Math.max(0, px - half);
    const sy0 = Math.max(0, pz - half);
    const sx1 = Math.min(this.off.width, px + half);
    const sy1 = Math.min(this.off.height, pz + half);
    const dx = sx0 - (px - half);
    const dy = sy0 - (pz - half);
    if (sx1 > sx0 && sy1 > sy0) {
      ctx.drawImage(this.off, sx0, sy0, sx1 - sx0, sy1 - sy0, dx, dy, sx1 - sx0, sy1 - sy0);
    }

    // local people near the player
    if (npcDots && npcDots.length) {
      ctx.fillStyle = '#ffb347';
      ctx.strokeStyle = 'rgba(30, 20, 10, 0.8)';
      ctx.lineWidth = 1;
      for (let i = 0; i < npcDots.length; i += 2) {
        const dx = this._wx(npcDots[i]) - (px - half);
        const dy = this._wz(npcDots[i + 1]) - (pz - half);
        if (dx < 3 || dx > S - 3 || dy < 3 || dy > S - 3) continue;
        ctx.beginPath();
        ctx.arc(dx, dy, 2.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // subtle vignette
    const vg = ctx.createRadialGradient(half, half, half * 0.55, half, half, half);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(20,14,8,0.35)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, S, S);

    // player arrow (north-up)
    ctx.translate(half, half);
    ctx.rotate(Math.PI - facing);
    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = 4;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(7, 8);
    ctx.lineTo(0, 4.5);
    ctx.lineTo(-7, 8);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#2f7df6';
    ctx.beginPath();
    ctx.moveTo(0, -6.5);
    ctx.lineTo(4.4, 5.2);
    ctx.lineTo(0, 3);
    ctx.lineTo(-4.4, 5.2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
