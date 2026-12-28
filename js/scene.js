/* =========================================================
   Owned by: Ch. Vinay Kumar (branch: vinay)
   Interactive 3D-Projected Campus + Walk-Inside Classroom
   + Corner Camera PiP (100% offline pure Canvas!)
   ========================================================= */

window.CampusScene = {
  yaw: 0.62,
  pitch: 0.56,
  zoom: 1.0,
  dragging: false,
  moved: false,
  lastX: 0,
  lastY: 0,
  blockHits: [],
  trHit: null,
  animPhase: 0,

  init() {
    const canvas = document.getElementById("sceneCanvas");
    if (!canvas) return;

    const startDrag = (x, y) => {
      this.dragging = true;
      this.moved = false;
      this.lastX = x;
      this.lastY = y;
    };
    const moveDrag = (x, y) => {
      if (!this.dragging || AppState.walkMode) return;
      const dx = x - this.lastX;
      const dy = y - this.lastY;
      if (Math.abs(dx) + Math.abs(dy) > 4) this.moved = true;
      this.yaw += dx * 0.008;
      this.pitch = Math.max(0.28, Math.min(1.05, this.pitch + dy * 0.006));
      this.lastX = x;
      this.lastY = y;
    };
    const endDrag = (x, y) => {
      if (!this.moved) this.handleTap(x, y, canvas);
      this.dragging = false;
    };

    canvas.addEventListener("pointerdown", (e) => {
      canvas.setPointerCapture(e.pointerId);
      startDrag(e.clientX, e.clientY);
    });
    canvas.addEventListener("pointermove", (e) => moveDrag(e.clientX, e.clientY));
    canvas.addEventListener("pointerup", (e) => endDrag(e.clientX, e.clientY));
    canvas.addEventListener("wheel", (e) => {
      if (AppState.walkMode) return;
      e.preventDefault();
      this.zoom = Math.max(0.72, Math.min(1.55, this.zoom - e.deltaY * 0.001));
    }, { passive: false });

    const loop = () => {
      this.animPhase += 0.09;
      this.render();
      this.renderCamPip();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  },

  setCameraPreset(mode) {
    AppState.camView = mode;
    if (mode === "overview") { this.yaw = 0.62; this.pitch = 0.56; this.zoom = 1.0; AppState.walkMode = false; }
    else if (mode === "block") { this.yaw = 0.42; this.pitch = 0.48; this.zoom = 1.28; AppState.walkMode = false; }
    else if (mode === "inside") { AppState.walkMode = true; }
  },

  handleTap(clientX, clientY, canvas) {
    if (AppState.walkMode) return;
    const rect = canvas.getBoundingClientRect();
    const mx = (clientX - rect.left) * (canvas.width / rect.width);
    const my = (clientY - rect.top) * (canvas.height / rect.height);

    // Check Transformer tap
    if (this.trHit && Math.hypot(mx - this.trHit.x, my - this.trHit.y) < 38) {
      DemoController.switchTab("blocks");
      return;
    }

    // Check block hits (topmost first)
    for (let i = this.blockHits.length - 1; i >= 0; i--) {
      const h = this.blockHits[i];
      if (mx >= h.x1 && mx <= h.x2 && my >= h.y1 && my <= h.y2) {
        AppState.selectedBlockId = h.id;
        const blk = AppState.blocks.find((b) => b.id === h.id);
        if (blk && blk.rooms[0]) AppState.selectedRoomId = blk.rooms[0].id;
        DashboardUI.renderAll();
        return;
      }
    }
  },

  project(x, y, z, w, h) {
    const cy = Math.cos(this.yaw);
    const sy = Math.sin(this.yaw);
    const rx = x * cy - z * sy;
    const rz = x * sy + z * cy;
    const cp = Math.cos(this.pitch);
    const sp = Math.sin(this.pitch);
    const ry = y * cp - rz * sp;
    const scale = 128 * this.zoom * (w / 760);
    return {
      x: w * 0.5 + rx * scale,
      y: h * 0.56 - ry * scale,
      depth: rz
    };
  },

  render() {
    const canvas = document.getElementById("sceneCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (AppState.walkMode) {
      this.renderWalkRoom(ctx, canvas.width, canvas.height);
    } else {
      this.renderIsometricCampus(ctx, canvas.width, canvas.height);
    }
  },

  renderIsometricCampus(ctx, w, h) {
    // Sky background
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, AppState.theme === "dark" ? "#0b2442" : "#2589c7");
    sky.addColorStop(1, AppState.theme === "dark" ? "#133a5e" : "#56b1df");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Helper for quad
    const drawQuad = (pts, fill, stroke) => {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.2; ctx.stroke(); }
    };

    // Campus Lawn Slab
    const gPts = [
      this.project(-2.35, 0, -1.8, w, h),
      this.project(2.35, 0, -1.8, w, h),
      this.project(2.35, 0, 1.85, w, h),
      this.project(-2.35, 0, 1.85, w, h)
    ];
    drawQuad(gPts, "#2e7d3c", "rgba(255,255,255,0.22)");

    // Roads
    drawQuad([
      this.project(-2.35, 0.01, -0.22, w, h),
      this.project(2.35, 0.01, -0.22, w, h),
      this.project(2.35, 0.01, 0.14, w, h),
      this.project(-2.35, 0.01, 0.14, w, h)
    ], "#2f3842");

    drawQuad([
      this.project(-0.82, 0.01, -1.8, w, h),
      this.project(-0.56, 0.01, -1.8, w, h),
      this.project(-0.56, 0.01, 1.85, w, h),
      this.project(-0.82, 0.01, 1.85, w, h)
    ], "#2f3842");

    // Simple trees
    const trees = [[-2.0, -1.3], [-1.95, 1.4], [2.05, -1.4], [2.0, 1.45], [-0.45, -1.55], [0.72, 1.55]];
    for (const [tx, tz] of trees) {
      const p = this.project(tx, 0, tz, w, h);
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      ctx.beginPath(); ctx.ellipse(p.x, p.y + 2, 12 * this.zoom, 6 * this.zoom, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#5c4033";
      ctx.fillRect(p.x - 2, p.y - 12 * this.zoom, 4, 12 * this.zoom);
      ctx.fillStyle = "#1b8a46";
      ctx.beginPath(); ctx.arc(p.x, p.y - 18 * this.zoom, 11 * this.zoom, 0, Math.PI * 2); ctx.fill();
    }

    // Transformer pad (left side)
    const cs = RulesEngine.getCampusStats();
    const trP = this.project(-1.95, 0.35, -0.45, w, h);
    this.trHit = trP;
    const trColor = cs.trPct >= 90 ? "#dc2626" : cs.trPct >= 75 ? "#d97706" : "#1f2937";
    ctx.fillStyle = "#475569";
    ctx.beginPath(); ctx.roundRect(trP.x - 16, trP.y - 10, 32, 22, 4); ctx.fill();
    ctx.fillStyle = trColor;
    this.drawPillLabel(ctx, `TR ${cs.trPct}% · ${cs.trTemp}°C`, trP.x, trP.y - 26, cs.trPct >= 90 ? "#991b1b" : cs.trPct >= 75 ? "#92400e" : "#0f172a");

    // Sort blocks back-to-front by projected depth
    const sorted = AppState.blocks.map((b) => ({
      b,
      stats: RulesEngine.getBlockStats(b),
      center: this.project(b.gx, b.h * 0.5, b.gz, w, h)
    })).sort((a, b) => a.center.depth - b.center.depth);

    this.blockHits = [];

    for (const { b, stats } of sorted) {
      const bw = 0.48;
      const bd = 0.36;
      const bh = b.h * 0.72;

      const p000 = this.project(b.gx - bw, 0, b.gz - bd, w, h);
      const p100 = this.project(b.gx + bw, 0, b.gz - bd, w, h);
      const p101 = this.project(b.gx + bw, 0, b.gz + bd, w, h);
      const p001 = this.project(b.gx - bw, 0, b.gz + bd, w, h);

      const p010 = this.project(b.gx - bw, bh, b.gz - bd, w, h);
      const p110 = this.project(b.gx + bw, bh, b.gz - bd, w, h);
      const p111 = this.project(b.gx + bw, bh, b.gz + bd, w, h);
      const p011 = this.project(b.gx - bw, bh, b.gz + bd, w, h);

      const isSel = b.id === AppState.selectedBlockId;
      const wallAlpha = AppState.openRoofs ? 0.45 : 0.76;

      let wallTint = `rgba(186, 230, 235, ${wallAlpha})`;
      let roofTint = `rgba(94, 179, 174, ${AppState.openRoofs ? 0.12 : 0.85})`;
      let edgeColor = isSel ? "#ffffff" : "rgba(15, 76, 92, 0.7)";
      if (stats.state === "alert") {
        wallTint = `rgba(254, 202, 202, ${wallAlpha + 0.08})`;
        roofTint = `rgba(220, 38, 38, ${AppState.openRoofs ? 0.18 : 0.78})`;
        edgeColor = "#ef4444";
      } else if (stats.state === "grace") {
        wallTint = `rgba(254, 243, 199, ${wallAlpha + 0.05})`;
        roofTint = `rgba(217, 119, 6, ${AppState.openRoofs ? 0.15 : 0.78})`;
        edgeColor = "#f59e0b";
      }

      // Draw translucent building faces
      drawQuad([p000, p100, p110, p010], wallTint, edgeColor);
      drawQuad([p000, p001, p011, p010], wallTint, edgeColor);
      drawQuad([p100, p101, p111, p110], wallTint, edgeColor);
      drawQuad([p001, p101, p111, p011], wallTint, edgeColor);

      // Glowing yellow windows / lights inside block
      const litFloors = b.rooms.filter((r) => r.lightsOn > 0).length;
      for (let i = 0; i < 4; i++) {
        const wy = bh * (0.2 + i * 0.2);
        const lit = i < litFloors;
        for (let col = -0.28; col <= 0.29; col += 0.28) {
          const wp = this.project(b.gx + col, wy, b.gz + bd, w, h);
          ctx.fillStyle = lit ? "rgba(253, 224, 71, 0.85)" : "rgba(51, 65, 85, 0.4)";
          ctx.fillRect(wp.x - 4, wp.y - 3, 8, 6);
        }
      }

      // Tiny blue student inside if any room occupied
      if (b.rooms.some((r) => r.occ === 1)) {
        const sp = this.project(b.gx, 0.16 + Math.sin(this.animPhase + b.gx) * 0.02, b.gz + bd * 0.55, w, h);
        ctx.fillStyle = "#0284c7";
        ctx.fillRect(sp.x - 2.5, sp.y - 9, 5, 11);
        ctx.beginPath(); ctx.arc(sp.x, sp.y - 12, 3, 0, Math.PI * 2); ctx.fill();
      }

      // Roof
      if (!AppState.openRoofs) {
        drawQuad([p010, p110, p111, p011], roofTint, edgeColor);
      } else {
        drawQuad([p010, p110, p111, p011], "rgba(255,255,255,0.06)", isSel ? "#fff" : edgeColor);
      }

      // Floating block label pill
      const top = this.project(b.gx, bh + 0.16, b.gz, w, h);
      const pillBg = stats.state === "alert" ? "#991b1b" : stats.state === "grace" ? "#92400e" : "#0f172a";
      this.drawPillLabel(ctx, `${b.id}  ${stats.totalKw.toFixed(1)} kW`, top.x, top.y, pillBg, isSel ? "#38bdf8" : null);

      // Save hit box
      const xs = [p000, p100, p101, p001, p010, p110, p111, p011].map((p) => p.x);
      const ys = [p000, p100, p101, p001, p010, p110, p111, p011].map((p) => p.y);
      this.blockHits.push({ id: b.id, x1: Math.min(...xs), x2: Math.max(...xs), y1: Math.min(...ys) - 24, y2: Math.max(...ys) });
    }
  },

  renderWalkRoom(ctx, w, h) {
    const { block, room } = DashboardUI.getCurrentRoom();

    // Ceiling & Back Wall perspective
    ctx.fillStyle = "#f1f5f9";
    ctx.fillRect(0, 0, w, h);

    // Ceiling trapezoid
    ctx.fillStyle = "#e2e8f0";
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(w, 0);
    ctx.lineTo(w * 0.84, h * 0.28); ctx.lineTo(w * 0.16, h * 0.28);
    ctx.closePath(); ctx.fill();

    // Back Wall
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(w * 0.16, h * 0.28, w * 0.68, h * 0.44);
    ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = 2;
    ctx.strokeRect(w * 0.16, h * 0.28, w * 0.68, h * 0.44);

    // Floor
    ctx.fillStyle = "#cbd5e1";
    ctx.beginPath();
    ctx.moveTo(w * 0.16, h * 0.72); ctx.lineTo(w * 0.84, h * 0.72);
    ctx.lineTo(w, h); ctx.lineTo(0, h);
    ctx.closePath(); ctx.fill();

    // Right window
    ctx.fillStyle = "#7dd3fc";
    ctx.beginPath();
    ctx.moveTo(w * 0.87, h * 0.30); ctx.lineTo(w * 0.99, h * 0.22);
    ctx.lineTo(w * 0.99, h * 0.62); ctx.lineTo(w * 0.87, h * 0.58);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#0284c7"; ctx.stroke();

    // Blackboard / Greenboard
    ctx.fillStyle = "#163b2b";
    ctx.fillRect(w * 0.33, h * 0.33, w * 0.34, h * 0.18);
    ctx.strokeStyle = "#92400e"; ctx.lineWidth = 4;
    ctx.strokeRect(w * 0.33, h * 0.33, w * 0.34, h * 0.18);

    // Desks + Lab PCs
    for (let i = 0; i < 3; i++) {
      const dx = w * (0.24 + i * 0.2);
      ctx.fillStyle = "#a16207";
      ctx.fillRect(dx, h * 0.64, w * 0.13, 14);
      ctx.fillStyle = "#475569";
      ctx.fillRect(dx + 8, h * 0.64 + 14, 5, 42);
      ctx.fillRect(dx + w * 0.13 - 13, h * 0.64 + 14, 5, 42);

      // PC monitor if room has PCs
      if (i * 2 < room.pcsTot) {
        const pcOn = i < room.pcsOn;
        ctx.fillStyle = pcOn ? "#38bdf8" : "#334155";
        ctx.fillRect(dx + w * 0.035, h * 0.56, 36, 24);
        ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 2;
        ctx.strokeRect(dx + w * 0.035, h * 0.56, 36, 24);
      }
    }

    // Ceiling Lights with warm glow
    const lightPositions = [[0.24, 0.18], [0.42, 0.18], [0.60, 0.18], [0.76, 0.18]];
    lightPositions.forEach(([lx, ly], idx) => {
      const isOn = idx < room.lightsOn;
      const px = w * lx; const py = h * ly;
      if (isOn) {
        const g = ctx.createRadialGradient(px, py, 5, px, py, 58);
        g.addColorStop(0, "rgba(253, 224, 71, 0.62)");
        g.addColorStop(1, "rgba(253, 224, 71, 0)");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(px, py, 58, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = isOn ? "#fef08a" : "#94a3b8";
      ctx.fillRect(px - 28, py - 4, 56, 8);
      this.drawMiniTag(ctx, `L${idx + 1} ${isOn ? "ON" : "OFF"}`, px, py + 26, isOn ? "#f59e0b" : "#64748b");
    });

    // Spinning Ceiling Fans
    const fanPositions = [[0.24, 0.09], [0.50, 0.09], [0.76, 0.09]];
    fanPositions.forEach(([fx, fy], idx) => {
      const isOn = idx < room.fansOn;
      const px = w * fx; const py = h * fy;
      ctx.strokeStyle = "#0f766e"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, py); ctx.stroke();

      const angle = isOn ? this.animPhase * 2.2 + idx : idx * 0.6;
      for (let b = 0; b < 3; b++) {
        const a = angle + (b * Math.PI * 2) / 3;
        ctx.strokeStyle = "#0f4c5c"; ctx.lineWidth = 6; ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + Math.cos(a) * 38, py + Math.sin(a) * 11);
        ctx.stroke();
      }
      this.drawMiniTag(ctx, `F${idx + 1} ${isOn ? "ON" : "OFF"}`, px, py + 48, isOn ? "#0284c7" : "#64748b");
    });

    // Left Wall AC Tags
    for (let i = 0; i < Math.min(3, room.acsTot); i++) {
      const acOn = i < room.acsOn;
      const ay = h * (0.24 + i * 0.10);
      this.drawMiniTag(ctx, `AC${i + 1} ${acOn ? "ON" : "OFF"}`, w * 0.11, ay, acOn ? "#059669" : "#64748b");
    }

    // Student Figure with green detection box (if occupied)
    if (room.occ === 1) {
      const sx = w * 0.56;
      const sy = h * 0.56;
      ctx.strokeStyle = "#22c55e";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(sx - 22, sy - 66, 44, 118);

      ctx.fillStyle = "#f59e0b";
      ctx.beginPath(); ctx.arc(sx, sy - 48, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#0284c7";
      ctx.fillRect(sx - 10, sy - 34, 20, 44);
      ctx.fillStyle = "#1e3a5f";
      ctx.fillRect(sx - 8, sy + 10, 7, 36);
      ctx.fillRect(sx + 1, sy + 10, 7, 36);
    }

    // Update top HUD text
    const hud = document.getElementById("walkTopHud");
    if (hud) {
      hud.textContent = `Block ${block.id} · ${room.id}  |  L:${room.lightsOn}/${room.lightsTot} · F:${room.fansOn}/${room.fansTot} · AC:${room.acsOn}/${room.acsTot}`;
    }
  },

  renderCamPip() {
    const canvas = document.getElementById("camPipCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const { room } = DashboardUI.getCurrentRoom();
    const w = canvas.width;
    const h = canvas.height;

    ctx.fillStyle = "#04120c";
    ctx.fillRect(0, 0, w, h);

    // Subtle green scanlines
    ctx.strokeStyle = "rgba(74, 222, 128, 0.14)";
    ctx.lineWidth = 1;
    for (let y = 0; y < h; y += 8) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    // Perspective floor grid
    ctx.strokeStyle = "rgba(134, 239, 172, 0.25)";
    ctx.strokeRect(12, 8, w - 24, h - 18);

    // Little fan icons inside camera view
    for (let i = 0; i < 3; i++) {
      const fx = 42 + i * 48;
      const fy = 28;
      ctx.strokeStyle = room.fansOn > i ? "#4ade80" : "#1f5f3a";
      ctx.beginPath();
      for (let b = 0; b < 3; b++) {
        const a = (room.fansOn > i ? this.animPhase * 2 : 0) + b * 2.1;
        ctx.moveTo(fx, fy);
        ctx.lineTo(fx + Math.cos(a) * 8, fy + Math.sin(a) * 4);
      }
      ctx.stroke();
    }

    // Person detection box
    if (room.occ === 1) {
      ctx.strokeStyle = "#4ade80";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(w * 0.44, 34, 22, 34);
      ctx.fillStyle = "rgba(74, 222, 128, 0.7)";
      ctx.fillRect(w * 0.44 + 6, 40, 10, 22);
    }

    const lbl = document.getElementById("camPipStatus");
    if (lbl) {
      if (room.occ === 1) {
        lbl.textContent = "Person: 1 | Occupied";
        lbl.className = "cam-pip-status status-occ";
      } else {
        lbl.textContent = "Person: 0 | Empty";
        lbl.className = "cam-pip-status status-empty";
      }
    }
  },

  drawPillLabel(ctx, text, x, y, bg, border) {
    ctx.font = "700 11px Segoe UI, sans-serif";
    const tw = ctx.measureText(text).width + 16;
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(x - tw / 2, y - 10, tw, 20, 10);
    ctx.fill();
    if (border) {
      ctx.strokeStyle = border;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, x, y);
  },

  drawMiniTag(ctx, text, x, y, bg) {
    ctx.font = "700 11px Segoe UI, sans-serif";
    const tw = ctx.measureText(text).width + 14;
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(x - tw / 2, y - 10, tw, 20, 6);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, x, y);
  }
};
