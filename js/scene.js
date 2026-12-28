/* =========================================================
   Owned by: Ch. Vinay Kumar (branch: vinay)
   Interactive 3D-Projected Campus + Walk-Inside Classroom
   with REAL CLICKABLE device tags (L1..L4, F1..F3, AC1..AC3, PC1..PC3)
   + Corner Camera PiP (100% offline pure Canvas!)
   ========================================================= */

window.CampusScene = {
  yaw: 0.62,
  pitch: 0.52,
  zoom: 1.0,
  autoRotate: false,
  walkPan: 0,
  dragging: false,
  moved: false,
  lastX: 0,
  lastY: 0,
  pointers: new Map(),
  lastPinchDist: null,
  blockHits: [],
  deviceHits: [],
  trHit: null,
  hoverKey: null,
  animPhase: 0,

  init() {
    const canvas = document.getElementById("sceneCanvas");
    if (!canvas) return;
    canvas.style.touchAction = "none";

    const getCanvasXY = (clientX, clientY) => {
      const rect = canvas.getBoundingClientRect();
      return {
        mx: (clientX - rect.left) * (canvas.width / rect.width),
        my: (clientY - rect.top) * (canvas.height / rect.height)
      };
    };

    const getPinchDist = () => {
      const pts = Array.from(this.pointers.values());
      if (pts.length < 2) return null;
      return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    };

    canvas.addEventListener("pointerdown", (e) => {
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pointers.size === 1) {
        this.dragging = true;
        this.moved = false;
        this.lastX = e.clientX;
        this.lastY = e.clientY;
      } else if (this.pointers.size === 2) {
        this.moved = true;
        this.lastPinchDist = getPinchDist();
      }
    });

    canvas.addEventListener("pointermove", (e) => {
      if (this.pointers.has(e.pointerId)) {
        this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }

      // Two-finger pinch zoom on mobile
      if (this.pointers.size === 2 && !AppState.walkMode) {
        const d = getPinchDist();
        if (d && this.lastPinchDist) {
          this.zoom = Math.max(0.68, Math.min(1.8, this.zoom * (d / this.lastPinchDist)));
        }
        this.lastPinchDist = d;
        return;
      }

      const { mx, my } = getCanvasXY(e.clientX, e.clientY);

      if (AppState.walkMode) {
        if (this.dragging) {
          const dx = e.clientX - this.lastX;
          if (Math.abs(dx) > 3) this.moved = true;
          this.walkPan = Math.max(-70, Math.min(70, this.walkPan + dx * 0.6));
          this.lastX = e.clientX;
          return;
        }
        let hit = null;
        for (const h of this.deviceHits) {
          if (mx >= h.x1 && mx <= h.x2 && my >= h.y1 && my <= h.y2) {
            hit = h.key;
            break;
          }
        }
        this.hoverKey = hit;
        canvas.style.cursor = hit ? "pointer" : "grab";
        return;
      }

      if (!this.dragging) {
        canvas.style.cursor = "grab";
        return;
      }
      const dx = e.clientX - this.lastX;
      const dy = e.clientY - this.lastY;
      if (Math.abs(dx) + Math.abs(dy) > 3) {
        this.moved = true;
        if (this.autoRotate) this.toggleAutoRotate(false);
      }
      // Full unrestricted 360-degree horizontal orbit!
      this.yaw = (this.yaw + dx * 0.011) % (Math.PI * 2);
      this.pitch = Math.max(0.14, Math.min(1.42, this.pitch + dy * 0.008));
      this.lastX = e.clientX;
      this.lastY = e.clientY;
    });

    const releasePointer = (e, allowTap) => {
      this.pointers.delete(e.pointerId);
      if (this.pointers.size < 2) this.lastPinchDist = null;
      if (this.pointers.size === 0) {
        if (allowTap && this.dragging && !this.moved) this.handleTap(e.clientX, e.clientY, canvas);
        this.dragging = false;
      }
    };

    canvas.addEventListener("pointerup", (e) => releasePointer(e, true));
    canvas.addEventListener("pointercancel", (e) => releasePointer(e, false));
    canvas.addEventListener("wheel", (e) => {
      if (AppState.walkMode) return;
      e.preventDefault();
      this.zoom = Math.max(0.68, Math.min(1.8, this.zoom - e.deltaY * 0.0012));
    }, { passive: false });

    const loop = () => {
      this.animPhase += 0.1;
      if (this.autoRotate && !AppState.walkMode && !this.dragging) {
        this.yaw = (this.yaw + 0.012) % (Math.PI * 2);
      }
      this.render();
      this.renderCamPip();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  },

  toggleAutoRotate(forceState) {
    this.autoRotate = forceState !== undefined ? forceState : !this.autoRotate;
    const btn = document.getElementById("btnAutoRotate");
    if (btn) {
      btn.classList.toggle("v-chip-active", this.autoRotate);
      btn.textContent = this.autoRotate ? "⏸ Stop 360°" : "⟳ 360°";
    }
  },

  setCameraPreset(mode) {
    AppState.camView = mode;
    if (mode === "overview") { this.yaw = 0.62; this.pitch = 0.54; this.zoom = 1.0; AppState.walkMode = false; }
    else if (mode === "block") { this.yaw = 0.42; this.pitch = 0.46; this.zoom = 1.28; AppState.walkMode = false; }
    else if (mode === "inside") { AppState.walkMode = true; }
  },

  handleTap(clientX, clientY, canvas) {
    const rect = canvas.getBoundingClientRect();
    const mx = (clientX - rect.left) * (canvas.width / rect.width);
    const my = (clientY - rect.top) * (canvas.height / rect.height);

    // WALK MODE: REAL CLICKABLE DEVICE PILLS!
    if (AppState.walkMode) {
      for (const h of this.deviceHits) {
        if (mx >= h.x1 && mx <= h.x2 && my >= h.y1 && my <= h.y2) {
          this.toggleSingleDevice(h.group, h.index, h.label);
          return;
        }
      }
      return;
    }

    // CAMPUS MODE: Transformer tap
    if (this.trHit && Math.hypot(mx - this.trHit.x, my - this.trHit.y) < 38) {
      DemoController.switchTab("blocks");
      return;
    }

    // CAMPUS MODE: Block tap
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

  ensureUnitArrays(room) {
    if (!room._units) {
      const mk = (tot, on) => Array.from({ length: tot }, (_, i) => i < on);
      room._units = {
        lights: mk(Math.max(4, room.lightsTot), room.lightsOn),
        fans: mk(Math.max(3, room.fansTot), room.fansOn),
        acs: mk(Math.max(0, room.acsTot), room.acsOn),
        pcs: mk(Math.max(0, room.pcsTot), room.pcsOn)
      };
    }
    return room._units;
  },

  syncRoomUnitsFromCounts(room) {
    const u = this.ensureUnitArrays(room);
    const apply = (arr, on) => {
      for (let i = 0; i < arr.length; i++) arr[i] = i < on;
    };
    apply(u.lights, room.lightsOn);
    apply(u.fans, room.fansOn);
    apply(u.acs, room.acsOn);
    apply(u.pcs, room.pcsOn);
  },

  toggleSingleDevice(group, index, label) {
    const { room } = DashboardUI.getCurrentRoom();
    const u = this.ensureUnitArrays(room);
    const arr = u[group];
    if (!arr || index >= arr.length) return;

    const currentlyOn = arr[index];
    // Toggle the clicked unit (plus pair it nicely with total count)
    arr[index] = !currentlyOn;
    const onKey = `${group}On`;
    const totKey = `${group}Tot`;
    if (currentlyOn) {
      room[onKey] = Math.max(0, room[onKey] - 1);
    } else {
      room[onKey] = Math.min(room[totKey], room[onKey] + 1);
    }
    room.modes[group] = room[onKey] === 0 ? "OFF" : room[onKey] === room[totKey] ? "ON" : "AUTO";

    DemoController.pushAlert(
      currentlyOn ? "ok" : "grace",
      `${room.id} · ${label} ${currentlyOn ? "OFF" : "ON"}`,
      `Load updated to ${RulesEngine.getRoomKw(room).toFixed(1)} kW (${room.occ === 1 ? "Occupied" : "Empty"}).`
    );
    DashboardUI.renderAll();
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
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, AppState.theme === "dark" ? "#0b2442" : "#2589c7");
    sky.addColorStop(1, AppState.theme === "dark" ? "#133a5e" : "#56b1df");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    const drawQuad = (pts, fill, stroke) => {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.2; ctx.stroke(); }
    };

    // Ground slab with subtle 3D rim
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

    // Trees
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

    // Transformer pad
    const cs = RulesEngine.getCampusStats();
    const trP = this.project(-1.95, 0.35, -0.45, w, h);
    this.trHit = trP;
    ctx.fillStyle = "#475569";
    ctx.beginPath(); ctx.roundRect(trP.x - 16, trP.y - 10, 32, 22, 4); ctx.fill();
    this.drawPillLabel(ctx, `TR ${cs.trPct}% · ${cs.trTemp}°C`, trP.x, trP.y - 26, cs.trPct >= 90 ? "#991b1b" : cs.trPct >= 75 ? "#92400e" : "#0f172a");

    // Small compass badge (top-right inside canvas) showing live angle in degrees!
    const deg = Math.round((((this.yaw * 180) / Math.PI) % 360 + 360) % 360);
    this.drawPillLabel(ctx, `🧭 ${deg}°`, w - 48, 22, "rgba(15,23,42,0.72)", null);

    // Blocks sorted back-to-front using true face-level painter's algorithm!
    const sorted = AppState.blocks.map((b) => ({
      b,
      stats: RulesEngine.getBlockStats(b),
      center: this.project(b.gx, b.h * 0.35, b.gz, w, h)
    })).sort((a, b) => a.center.depth - b.center.depth);

    this.blockHits = [];

    const drawFaceWindows = (c1, c2, floors, litFloors) => {
      // c1..c2 = bottom corners in 3D {x, z}
      for (let f = 0; f < floors; f++) {
        const lit = f < litFloors;
        const wy = f * 0.16 + 0.10;
        for (const t of [0.24, 0.5, 0.76]) {
          const wx = c1.x + (c2.x - c1.x) * t;
          const wz = c1.z + (c2.z - c1.z) * t;
          const pA = this.project(wx - (c2.x - c1.x) * 0.08, wy, wz - (c2.z - c1.z) * 0.08, w, h);
          const pB = this.project(wx + (c2.x - c1.x) * 0.08, wy, wz + (c2.z - c1.z) * 0.08, w, h);
          const pC = this.project(wx + (c2.x - c1.x) * 0.08, wy + 0.085, wz + (c2.z - c1.z) * 0.08, w, h);
          const pD = this.project(wx - (c2.x - c1.x) * 0.08, wy + 0.085, wz - (c2.z - c1.z) * 0.08, w, h);
          drawQuad([pA, pB, pC, pD], lit ? "rgba(253, 224, 71, 0.9)" : "rgba(30, 41, 59, 0.48)", null);
        }
      }
    };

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
      const wallAlpha = AppState.openRoofs ? 0.50 : 0.88;
      let baseRgb = "165, 220, 226";
      let shadeRgb = "128, 192, 200";
      let roofTint = `rgba(94, 179, 174, ${AppState.openRoofs ? 0.14 : 0.92})`;
      let edgeColor = isSel ? "#ffffff" : "rgba(15, 76, 92, 0.7)";
      if (stats.state === "alert") {
        baseRgb = "252, 165, 165"; shadeRgb = "239, 120, 120";
        roofTint = `rgba(220, 38, 38, ${AppState.openRoofs ? 0.18 : 0.88})`;
        edgeColor = "#ef4444";
      } else if (stats.state === "grace") {
        baseRgb = "253, 230, 138"; shadeRgb = "245, 200, 90";
        roofTint = `rgba(217, 119, 6, ${AppState.openRoofs ? 0.15 : 0.86})`;
        edgeColor = "#f59e0b";
      }

      const litFloors = b.rooms.filter((r) => r.lightsOn > 0).length;

      // Sort ALL 4 walls by depth so rotating 360° ALWAYS renders cleanly!
      const faces = [
        { pts: [p000, p100, p110, p010], fill: `rgba(${shadeRgb}, ${wallAlpha})`, c1: { x: b.gx - bw, z: b.gz - bd }, c2: { x: b.gx + bw, z: b.gz - bd } }, // Back (-z)
        { pts: [p001, p101, p111, p011], fill: `rgba(${baseRgb}, ${wallAlpha})`,  c1: { x: b.gx - bw, z: b.gz + bd }, c2: { x: b.gx + bw, z: b.gz + bd } }, // Front (+z)
        { pts: [p000, p001, p011, p010], fill: `rgba(${shadeRgb}, ${wallAlpha})`, c1: { x: b.gx - bw, z: b.gz - bd }, c2: { x: b.gx - bw, z: b.gz + bd } }, // Left (-x)
        { pts: [p100, p101, p111, p110], fill: `rgba(${baseRgb}, ${wallAlpha})`,  c1: { x: b.gx + bw, z: b.gz - bd }, c2: { x: b.gx + bw, z: b.gz + bd } }  // Right (+x)
      ].map((f) => ({
        ...f,
        avgDepth: (f.pts[0].depth + f.pts[1].depth + f.pts[2].depth + f.pts[3].depth) / 4
      })).sort((a, b) => a.avgDepth - b.avgDepth);

      // Draw back 2 walls, student inside, then front 2 walls!
      faces.slice(0, 2).forEach((f) => {
        drawQuad(f.pts, f.fill, edgeColor);
        drawFaceWindows(f.c1, f.c2, 4, litFloors);
      });

      if (b.rooms.some((r) => r.occ === 1)) {
        const sp = this.project(b.gx, 0.16 + Math.sin(this.animPhase + b.gx) * 0.02, b.gz, w, h);
        ctx.fillStyle = "#0284c7";
        ctx.fillRect(sp.x - 3, sp.y - 10, 6, 12);
        ctx.beginPath(); ctx.arc(sp.x, sp.y - 13, 3.2, 0, Math.PI * 2); ctx.fill();
      }

      faces.slice(2, 4).forEach((f) => {
        drawQuad(f.pts, f.fill, edgeColor);
        drawFaceWindows(f.c1, f.c2, 4, litFloors);
      });

      // Roof on top
      if (!AppState.openRoofs) {
        drawQuad([p010, p110, p111, p011], roofTint, edgeColor);
      } else {
        drawQuad([p010, p110, p111, p011], "rgba(255,255,255,0.08)", isSel ? "#fff" : edgeColor);
      }

      const top = this.project(b.gx, bh + 0.16, b.gz, w, h);
      const pillBg = stats.state === "alert" ? "#991b1b" : stats.state === "grace" ? "#92400e" : "#0f172a";
      this.drawPillLabel(ctx, `${b.id}  ${stats.totalKw.toFixed(1)} kW`, top.x, top.y, pillBg, isSel ? "#38bdf8" : null);

      const xs = [p000, p100, p101, p001, p010, p110, p111, p011].map((p) => p.x);
      const ys = [p000, p100, p101, p001, p010, p110, p111, p011].map((p) => p.y);
      this.blockHits.push({ id: b.id, x1: Math.min(...xs), x2: Math.max(...xs), y1: Math.min(...ys) - 24, y2: Math.max(...ys) });
    }
  },

  renderWalkRoom(ctx, w, h) {
    const { block, room } = DashboardUI.getCurrentRoom();
    const u = this.ensureUnitArrays(room);
    this.deviceHits = [];
    const ox = this.walkPan * 0.4;

    ctx.fillStyle = "#f1f5f9";
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(ox, 0);

    // 1. Walls & Ceiling (crisp architectural gradients)
    const ceilGrad = ctx.createLinearGradient(0, 0, 0, h * 0.28);
    ceilGrad.addColorStop(0, "#dbe4ef");
    ceilGrad.addColorStop(1, "#eef3f8");

    // Ceiling
    ctx.fillStyle = ceilGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(w, 0);
    ctx.lineTo(w * 0.84, h * 0.27); ctx.lineTo(w * 0.16, h * 0.27);
    ctx.closePath(); ctx.fill();

    // Left wall
    ctx.fillStyle = "#e8eff6";
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(w * 0.16, h * 0.27);
    ctx.lineTo(w * 0.16, h * 0.72); ctx.lineTo(0, h);
    ctx.closePath(); ctx.fill();

    // Right wall
    ctx.fillStyle = "#e2eaf3";
    ctx.beginPath();
    ctx.moveTo(w, 0); ctx.lineTo(w * 0.84, h * 0.27);
    ctx.lineTo(w * 0.84, h * 0.72); ctx.lineTo(w, h);
    ctx.closePath(); ctx.fill();

    // Back wall
    const backGrad = ctx.createLinearGradient(0, h * 0.27, 0, h * 0.72);
    backGrad.addColorStop(0, "#ffffff");
    backGrad.addColorStop(1, "#f1f5f9");
    ctx.fillStyle = backGrad;
    ctx.fillRect(w * 0.16, h * 0.27, w * 0.68, h * 0.45);
    ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = 1.5;
    ctx.strokeRect(w * 0.16, h * 0.27, w * 0.68, h * 0.45);

    // Floor with perspective tiles
    const flrGrad = ctx.createLinearGradient(0, h * 0.72, 0, h);
    flrGrad.addColorStop(0, "#d1dae5");
    flrGrad.addColorStop(1, "#b8c4d4");
    ctx.fillStyle = flrGrad;
    ctx.beginPath();
    ctx.moveTo(w * 0.16, h * 0.72); ctx.lineTo(w * 0.84, h * 0.72);
    ctx.lineTo(w, h); ctx.lineTo(0, h);
    ctx.closePath(); ctx.fill();

    // subtle floor grid lines
    ctx.strokeStyle = "rgba(100,116,139,0.16)";
    ctx.lineWidth = 1;
    for (let i = 1; i <= 5; i++) {
      const topX = w * (0.16 + (0.68 * i) / 6);
      const botX = w * (i / 6);
      ctx.beginPath(); ctx.moveTo(topX, h * 0.72); ctx.lineTo(botX, h); ctx.stroke();
    }

    // Window on right wall with sky + mullions
    ctx.fillStyle = "#bae6fd";
    ctx.beginPath();
    ctx.moveTo(w * 0.87, h * 0.29); ctx.lineTo(w * 0.985, h * 0.20);
    ctx.lineTo(w * 0.985, h * 0.62); ctx.lineTo(w * 0.87, h * 0.58);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#0284c7"; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(w * 0.928, h * 0.245); ctx.lineTo(w * 0.928, h * 0.60);
    ctx.moveTo(w * 0.87, h * 0.435); ctx.lineTo(w * 0.985, h * 0.41);
    ctx.stroke();

    // Greenboard / Chalkboard
    ctx.fillStyle = "#163b2b";
    ctx.beginPath(); ctx.roundRect(w * 0.30, h * 0.33, w * 0.40, h * 0.19, 4); ctx.fill();
    ctx.strokeStyle = "#854d0e"; ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.font = "600 11px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`MVGR · ${room.id} (${room.name})`, w * 0.50, h * 0.41);
    ctx.fillStyle = "rgba(253,224,71,0.75)";
    ctx.font = "500 10px Segoe UI, sans-serif";
    ctx.fillText("Tap any L / F / AC / PC pill to switch ON/OFF!", w * 0.50, h * 0.46);

    // Wall clock above board
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#475569"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(w * 0.50, h * 0.295, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(w * 0.50, h * 0.295); ctx.lineTo(w * 0.50, h * 0.285);
    ctx.moveTo(w * 0.50, h * 0.295); ctx.lineTo(w * 0.50 + 6, h * 0.295);
    ctx.stroke();

    // Helper for CLICKABLE device pills
    const drawDeviceBtn = (label, cx, cy, isOn, onColor, group, index) => {
      const key = `${group}-${index}`;
      const isHover = this.hoverKey === key;
      ctx.font = "700 11px Segoe UI, sans-serif";
      const pw = Math.max(58, ctx.measureText(label).width + 18);
      const ph = 22;
      const x1 = cx - pw / 2;
      const y1 = cy - ph / 2;

      ctx.fillStyle = isOn ? onColor : "#64748b";
      ctx.beginPath();
      ctx.roundRect(x1, y1, pw, ph, 11);
      ctx.fill();
      if (isHover) {
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.5;
        ctx.stroke();
      } else {
        ctx.strokeStyle = "rgba(15,23,42,0.22)";
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, cx, cy + 0.5);

      this.deviceHits.push({ key, group, index, label: `${group.toUpperCase().slice(0, 2)}${index + 1}`, x1: x1 + ox, x2: x1 + pw + ox, y1, y2: y1 + ph });
    };

    // 2. Ceiling Fans — Row 1 (ZERO OVERLAP!)
    const fanXs = [0.24, 0.50, 0.76];
    fanXs.forEach((fx, i) => {
      const isOn = u.fans[i] !== undefined ? u.fans[i] : i < room.fansOn;
      const px = w * fx;
      const py = h * 0.085;
      // downrod
      ctx.strokeStyle = "#0f4c5c"; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, py); ctx.stroke();
      // blades
      const angle = isOn ? this.animPhase * 2.4 + i : i * 0.7;
      for (let b = 0; b < 3; b++) {
        const a = angle + (b * Math.PI * 2) / 3;
        ctx.strokeStyle = isOn ? "#0e7490" : "#475569";
        ctx.lineWidth = 6; ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + Math.cos(a) * 38, py + Math.sin(a) * 9);
        ctx.stroke();
      }
      ctx.fillStyle = "#0f172a";
      ctx.beginPath(); ctx.ellipse(px, py, 9, 4, 0, 0, Math.PI * 2); ctx.fill();
      // Fan pill neatly at y = 0.145
      drawDeviceBtn(`F${i + 1} ${isOn ? "ON" : "OFF"}`, px, h * 0.145, isOn, "#0284c7", "fans", i);
    });

    // 3. Ceiling Tube Lights — Row 2 (Cleanly spaced at y = 0.225!)
    const lightXs = [0.22, 0.41, 0.59, 0.78];
    lightXs.forEach((lx, i) => {
      const isOn = u.lights[i] !== undefined ? u.lights[i] : i < room.lightsOn;
      const px = w * lx;
      const py = h * 0.195;
      if (isOn) {
        const g = ctx.createRadialGradient(px, py, 4, px, py, 52);
        g.addColorStop(0, "rgba(253, 224, 71, 0.65)");
        g.addColorStop(1, "rgba(253, 224, 71, 0)");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(px, py, 52, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = isOn ? "#fef08a" : "#94a3b8";
      ctx.strokeStyle = isOn ? "#f59e0b" : "#64748b";
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(px - 28, py - 4, 56, 8, 4); ctx.fill(); ctx.stroke();
      drawDeviceBtn(`L${i + 1} ${isOn ? "ON" : "OFF"}`, px, h * 0.245, isOn, "#d97706", "lights", i);
    });

    // 4. Wall-Mounted Split AC Units on Left Wall (real units + cool air waves!)
    const acCount = Math.min(3, room.acsTot);
    for (let i = 0; i < acCount; i++) {
      const isOn = u.acs[i] !== undefined ? u.acs[i] : i < room.acsOn;
      const ay = h * (0.29 + i * 0.115);
      // AC plastic body
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = isOn ? "#059669" : "#94a3b8";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(w * 0.025, ay - 14, 74, 24, 5); ctx.fill(); ctx.stroke();
      // vent line
      ctx.fillStyle = isOn ? "#10b981" : "#64748b";
      ctx.fillRect(w * 0.032, ay + 2, 60, 4);
      if (isOn) {
        ctx.strokeStyle = "rgba(56,189,248,0.65)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        const wave = Math.sin(this.animPhase * 1.5 + i) * 3;
        ctx.moveTo(w * 0.055, ay + 12); ctx.lineTo(w * 0.055 + wave, ay + 19);
        ctx.moveTo(w * 0.085, ay + 12); ctx.lineTo(w * 0.085 + wave, ay + 19);
        ctx.stroke();
      }
      drawDeviceBtn(`AC${i + 1} ${isOn ? "ON" : "OFF"}`, w * 0.073, ay + 26, isOn, "#059669", "acs", i);
    }

    // 5. Desks + Lab PCs (clickable PC pills neatly underneath desks!)
    const deskXs = [0.27, 0.50, 0.73];
    deskXs.forEach((dxC, i) => {
      const dw = w * 0.16;
      const dx = w * dxC - dw / 2;
      const dy = h * 0.635;

      // Desk top + legs
      ctx.fillStyle = "#b45309";
      ctx.beginPath(); ctx.roundRect(dx, dy, dw, 12, 3); ctx.fill();
      ctx.fillStyle = "#475569";
      ctx.fillRect(dx + 10, dy + 12, 6, 48);
      ctx.fillRect(dx + dw - 16, dy + 12, 6, 48);

      // Monitor
      if (i < room.pcsTot) {
        const isOn = u.pcs[i] !== undefined ? u.pcs[i] : i < room.pcsOn;
        ctx.fillStyle = "#1e293b";
        ctx.beginPath(); ctx.roundRect(w * dxC - 22, dy - 34, 44, 30, 4); ctx.fill();
        ctx.fillStyle = isOn ? "#38bdf8" : "#334155";
        ctx.fillRect(w * dxC - 18, dy - 30, 36, 22);
        // stand
        ctx.fillStyle = "#475569";
        ctx.fillRect(w * dxC - 5, dy - 4, 10, 4);
        drawDeviceBtn(`PC${i + 1} ${isOn ? "ON" : "OFF"}`, w * dxC, dy + 32, isOn, "#0284c7", "pcs", i);
      }
    });

    // 6. Student figure with soft shadow & green AI box
    if (room.occ === 1) {
      const sx = w * 0.62;
      const sy = h * 0.55;
      ctx.fillStyle = "rgba(0,0,0,0.18)";
      ctx.beginPath(); ctx.ellipse(sx, sy + 50, 18, 5, 0, 0, Math.PI * 2); ctx.fill();

      ctx.strokeStyle = "#16a34a";
      ctx.lineWidth = 2.2;
      ctx.strokeRect(sx - 22, sy - 64, 44, 114);
      ctx.fillStyle = "#16a34a";
      ctx.fillRect(sx - 22, sy - 80, 54, 16);
      ctx.fillStyle = "#fff";
      ctx.font = "700 9.5px Segoe UI, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("Person: 1", sx - 18, sy - 72);

      ctx.fillStyle = "#f59e0b";
      ctx.beginPath(); ctx.arc(sx, sy - 46, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#0284c7";
      ctx.beginPath(); ctx.roundRect(sx - 10, sy - 33, 20, 44, 6); ctx.fill();
      ctx.fillStyle = "#1e3a5f";
      ctx.fillRect(sx - 8, sy + 11, 6.5, 36);
      ctx.fillRect(sx + 1.5, sy + 11, 6.5, 36);
    }

    // Update HUD text
    ctx.restore();
    const hud = document.getElementById("walkTopHud");
    if (hud) {
      hud.textContent = `Block ${block.id} · ${room.id}  |  L:${room.lightsOn}/${room.lightsTot} · F:${room.fansOn}/${room.fansTot} · AC:${room.acsOn}/${room.acsTot} · PC:${room.pcsOn}/${room.pcsTot}`;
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

    ctx.strokeStyle = "rgba(74, 222, 128, 0.14)";
    ctx.lineWidth = 1;
    for (let y = 0; y < h; y += 8) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    ctx.strokeStyle = "rgba(134, 239, 172, 0.25)";
    ctx.strokeRect(12, 8, w - 24, h - 18);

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
  }
};
