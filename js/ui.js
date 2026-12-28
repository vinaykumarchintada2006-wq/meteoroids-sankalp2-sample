/* =========================================================
   Owned by: E. Satya Keshmini (branch: satya)
   Renders all 4 Tabs (Campus, Blocks, Controls, Alerts),
   Load Curve Chart, Waste Detective, Transformer bar & CSV
   ========================================================= */

window.DashboardUI = {
  getCurrentBlock() {
    return AppState.blocks.find((b) => b.id === AppState.selectedBlockId) || AppState.blocks[0];
  },

  getCurrentRoom() {
    const block = this.getCurrentBlock();
    const room = block.rooms.find((r) => r.id === AppState.selectedRoomId) || block.rooms[0];
    return { block, room };
  },

  renderAll() {
    const cs = RulesEngine.getCampusStats();
    const { block, room } = this.getCurrentRoom();

    // Header
    const clk = document.getElementById("headerClock");
    if (clk) clk.textContent = `${RulesEngine.getClockString()} · Supervisor`;

    const hWalk = document.getElementById("btnHeaderWalk");
    if (hWalk) {
      hWalk.textContent = AppState.walkMode ? "🚶 Exit" : "🚶 Walk";
      hWalk.classList.toggle("active", AppState.walkMode);
    }

    const badge = document.getElementById("bellBadge");
    if (badge) {
      const totalFlags = cs.activeAlerts + cs.graceCount;
      badge.textContent = totalFlags;
      badge.classList.toggle("hidden", totalFlags === 0);
    }

    // Status Banner
    const banner = document.getElementById("statusBanner");
    const bIcon = document.getElementById("statusBannerIcon");
    const bText = document.getElementById("statusBannerText");
    if (banner && bIcon && bText) {
      banner.className = "status-banner";
      if (cs.activeAlerts > 0) {
        banner.classList.add("banner-alert");
        bIcon.textContent = "!";
        bText.textContent = `${cs.activeAlerts} waste alert(s) active! Human verification required before switch-off.`;
      } else if (cs.graceCount > 0) {
        banner.classList.add("banner-warn");
        bIcon.textContent = "⏱";
        bText.textContent = `${cs.graceCount} room(s) in 10-min grace period after schedule/occupancy change.`;
      } else {
        banner.classList.add("banner-ok");
        bIcon.textContent = "✓";
        bText.textContent = "All six campus blocks are operating normally on schedule.";
      }
    }

    // Campus vs Walk Mode toolbars
    document.getElementById("campusToolbar")?.classList.toggle("hidden", AppState.walkMode);
    document.getElementById("walkTopHud")?.classList.toggle("hidden", !AppState.walkMode);
    document.getElementById("campusCaption")?.classList.toggle("hidden", AppState.walkMode);
    document.getElementById("walkControls")?.classList.toggle("hidden", !AppState.walkMode);

    const camBlockBtn = document.getElementById("btnCamBlock");
    if (camBlockBtn) camBlockBtn.textContent = `Block ${block.id}`;
    const capJump = document.getElementById("btnCaptionJump");
    if (capJump) capJump.textContent = `Block ${block.id} · Room ${room.id} (${room.name})`;

    const roofsBtn = document.getElementById("btnToggleRoofs");
    if (roofsBtn) roofsBtn.textContent = AppState.openRoofs ? "Close roofs" : "Open roofs";

    // Walk Controls
    if (AppState.walkMode) {
      const wb = document.getElementById("walkBlockChips");
      if (wb) wb.innerHTML = AppState.blocks.map((b) => `<button class="blk-pill ${b.id === block.id ? "active" : ""}" onclick="DemoController.selectBlock('${b.id}')">${b.id}</button>`).join("");
      const wr = document.getElementById("walkRoomChips");
      if (wr) wr.innerHTML = block.rooms.map((r) => `<button class="chip-btn ${r.id === room.id ? "active" : ""}" onclick="DemoController.selectRoom('${r.id}')">${r.id}</button>`).join("");
      const wt = document.getElementById("walkLoadToggles");
      if (wt) {
        wt.innerHTML = `
          <button class="lt-btn lt-amber" onclick="DemoController.toggleRoomGroup('lights')">💡 Lights ${room.lightsOn > 0 ? "OFF" : "ON"} (${room.lightsOn})</button>
          <button class="lt-btn lt-on" onclick="DemoController.toggleRoomGroup('fans')">🌀 Fans ${room.fansOn > 0 ? "OFF" : "ON"} (${room.fansOn})</button>
          <button class="lt-btn lt-on" onclick="DemoController.toggleRoomGroup('acs')">❄ ACs ${room.acsOn > 0 ? "OFF" : "ON"} (${room.acsOn})</button>
          <button class="lt-btn lt-on" onclick="DemoController.toggleRoomGroup('pcs')">💻 PCs ${room.pcsOn > 0 ? "OFF" : "ON"} (${room.pcsOn})</button>
        `;
      }
    }

    // KPI Cards
    this.setText("kpiCampusLoad", cs.totalKw.toFixed(1));
    this.setText("kpiWasteNow", cs.wasteKw.toFixed(1));
    this.setText("kpiMoneyLost", `₹${Math.round(cs.moneyLost)}`);
    this.setText("kpiCo2Wasted", cs.co2Wasted.toFixed(1));

    // Load Curve
    this.renderLoadCurve(cs);

    // Blocks Tab
    this.renderBlocksTab(cs, block);

    // Controls Tab
    this.renderControlsTab(block, room);

    // Alerts Tab
    this.renderAlertsTab();
  },

  renderLoadCurve(cs) {
    const canvas = document.getElementById("loadCurveCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    const dark = AppState.theme === "dark";

    ctx.fillStyle = dark ? "#1a2742" : "#f8fafc";
    ctx.fillRect(0, 0, w, h);

    // Grid lines
    ctx.strokeStyle = dark ? "rgba(148,163,184,0.12)" : "rgba(15,23,42,0.06)";
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      const y = (h / 4) * i;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    const hist = AppState.loadHistory;
    if (hist.length < 2) return;
    const maxVal = Math.max(142, ...hist.map((p) => Math.max(p.actual, p.expected))) * 1.1;
    this.setText("peakLoadLabel", `Peak ${Math.round(maxVal)} kW`);

    const stepX = w / (Math.max(hist.length - 1, 1));

    // Expected dashed line
    ctx.strokeStyle = "#0284c7";
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    hist.forEach((p, i) => {
      const x = i * stepX;
      const y = h - 10 - (p.expected / maxVal) * (h - 24);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.setLineDash([]);

    // Actual fill + line
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "rgba(239, 68, 68, 0.25)");
    grad.addColorStop(1, "rgba(239, 68, 68, 0.02)");

    ctx.beginPath();
    hist.forEach((p, i) => {
      const x = i * stepX;
      const y = h - 10 - (p.actual / maxVal) * (h - 24);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
  },

  renderBlocksTab(cs, activeBlock) {
    const pills = document.getElementById("blocksTabPills");
    if (pills) {
      pills.innerHTML = AppState.blocks.map((b) => {
        const bs = RulesEngine.getBlockStats(b);
        return `<button class="blk-pill ${b.id === activeBlock.id ? "active" : ""}" onclick="DemoController.selectBlock('${b.id}')"><i class="dot-sm ${bs.state}"></i>${b.id}</button>`;
      }).join("");
    }

    const bs = RulesEngine.getBlockStats(activeBlock);
    this.setText("blocksTabSummary", `Block ${activeBlock.id} ${activeBlock.label} · ${bs.totalKw.toFixed(1)} kW · PF ${bs.pf.toFixed(2)} · ${bs.state}`);

    const list = document.getElementById("roomCardsList");
    if (list) {
      list.innerHTML = activeBlock.rooms.map((r) => {
        const stateLabel = r.status === "grace"
          ? `Grace ${RulesEngine.formatSec(r.graceLeft)}`
          : r.status === "alert" ? "WASTE ALERT" : r.status === "off" ? "Switched Off" : (r.occ === 1 ? "Occupied" : "Empty");

        return `
          <div class="room-card state-${r.status}">
            <div>
              <div class="room-code">${r.id}</div>
              <div class="room-sub">${r.name} · ${stateLabel}</div>
              <div class="room-icons">
                <span>💡 ${r.lightsOn}/${r.lightsTot}</span>
                <span>🌀 ${r.fansOn}/${r.fansTot}</span>
                <span>❄ ${r.acsOn}/${r.acsTot}</span>
                <span>💻 ${r.pcsOn}/${r.pcsTot}</span>
                <span>👤 ${r.occ}</span>
              </div>
            </div>
            <div class="room-btns">
              <button class="mini-btn" onclick="DemoController.walkToRoom('${r.id}')">Walk</button>
              <button class="mini-btn in" onclick="DemoController.setRoomOcc('${r.id}', 1)">In</button>
              <button class="mini-btn out" onclick="DemoController.setRoomOcc('${r.id}', 0)">Out</button>
            </div>
          </div>
        `;
      }).join("");
    }

    // Waste Detective
    const det = document.getElementById("wasteDetectiveBox");
    if (det) {
      const flagged = [];
      for (const b of AppState.blocks) {
        for (const r of b.rooms) {
          if (r.status === "alert" || r.status === "grace") flagged.push(r);
        }
      }
      if (flagged.length === 0) {
        det.className = "detective-box detective-ok";
        det.innerHTML = "No unexplained load. Timetable, camera count, and smart meters agree across all six blocks.";
      } else {
        const top = flagged[0];
        det.className = `detective-box ${top.status === "alert" ? "detective-alert" : "detective-grace"}`;
        det.innerHTML = `<strong>${top.reason}</strong><br><button class="btn btn-danger-solid btn-sm" style="margin-top:8px;" onclick="DemoController.openVerifyModal('${top.id}')">Verify ${top.id} Now</button>`;
      }
    }

    // Transformer Bar
    const pct = document.getElementById("trPctLabel");
    const bar = document.getElementById("trProgressBar");
    const cls = cs.trPct >= 90 ? "crit" : cs.trPct >= 75 ? "warn" : "";
    if (pct) { pct.textContent = `${cs.trPct}%`; pct.className = `tr-pct ${cls}`; }
    if (bar) { bar.style.width = `${Math.min(100, cs.trPct)}%`; bar.className = `progress-fill ${cls}`; }
    this.setText("trLoadLabel", `${cs.totalKva.toFixed(1)} kVA of ${AppState.assumptions.trRatingKva} kVA · ${cs.trTemp}°C`);
  },

  renderControlsTab(block, room) {
    // Guided Demo
    const step = DemoController.guidedSteps[AppState.guidedStep];
    const dots = document.getElementById("demoDots");
    if (dots) {
      dots.innerHTML = DemoController.guidedSteps.map((_, i) =>
        `<span class="demo-dot ${i < AppState.guidedStep ? "done" : i === AppState.guidedStep ? "active" : ""}"></span>`
      ).join("");
    }
    this.setText("guidedDemoText", step ? step.desc : "Guided demo complete! Tap Restart to run again.");
    const runBtn = document.getElementById("btnRunDemoStep");
    if (runBtn) {
      runBtn.textContent = step ? `Run: ${step.btn}` : "Done! Replay Step 1";
    }

    // Per-block controls
    this.setText("ctrlBlockTitle", `Controls · Block ${block.id} ${block.label}`);
    const cp = document.getElementById("ctrlBlockPills");
    if (cp) {
      cp.innerHTML = AppState.blocks.map((b) =>
        `<button class="blk-pill ${b.id === block.id ? "active-soft" : ""}" onclick="DemoController.selectBlock('${b.id}')">${b.id}</button>`
      ).join("");
    }

    const bs = RulesEngine.getBlockStats(block);
    const firstMode = (k) => block.rooms[0].modes[k];
    const grid = document.getElementById("ctrlLoadCycleGrid");
    if (grid) {
      const items = [
        { key: "lights", name: "Lights", on: bs.counts.lightsOn, tot: bs.counts.lightsTot },
        { key: "fans",   name: "Fans",   on: bs.counts.fansOn,   tot: bs.counts.fansTot },
        { key: "acs",    name: "ACs",    on: bs.counts.acsOn,    tot: bs.counts.acsTot },
        { key: "pcs",    name: "PCs",    on: bs.counts.pcsOn,    tot: bs.counts.pcsTot }
      ];
      grid.innerHTML = items.map((it) => {
        const m = firstMode(it.key);
        const modeCls = m === "ON" ? "mode-on" : m === "OFF" ? "mode-off" : "";
        return `
          <button class="cycle-card ${modeCls}" onclick="DemoController.cycleBlockLoad('${it.key}')">
            <div class="cycle-name">${it.name}</div>
            <div class="cycle-mode">${m === "ON" ? "FORCED ON" : m === "OFF" ? "FORCED OFF" : "AUTO"}</div>
            <div class="cycle-count">${it.on} / ${it.tot} on</div>
          </button>
        `;
      }).join("");
    }

    // Camera room chips
    const rc = document.getElementById("ctrlRoomChips");
    if (rc) {
      rc.innerHTML = block.rooms.map((r) =>
        `<button class="chip-btn ${r.id === room.id ? "active" : ""}" onclick="DemoController.selectRoom('${r.id}')">${r.id}</button>`
      ).join("");
    }

    // True 3-Phase Electrical Readout
    const list = document.getElementById("eeeReadoutList");
    if (list) {
      list.innerHTML = `
        <div class="readout-row"><span>Camera count</span><span>Person: ${room.occ} (${room.autoOcc ? "auto" : "manual"})</span></div>
        <div class="readout-row"><span>Meter M-${block.id}</span><span>${bs.totalKw.toFixed(1)} kW (exp ${bs.expKw.toFixed(1)})</span></div>
        <div class="readout-row"><span>Power factor</span><span>${bs.pf.toFixed(2)}</span></div>
        <div class="readout-row"><span>Apparent power</span><span>${bs.kva.toFixed(1)} kVA</span></div>
        <div class="readout-row"><span>Line current (415 V)</span><span>${bs.lineCurrent.toFixed(1)} A</span></div>
        <div class="readout-row"><span>Meter reading</span><span>${Math.round(bs.kwhTotal)} kWh</span></div>
        <div class="readout-row"><span>Waste so far</span><span>${AppState.wasteKwhTotal.toFixed(1)} kWh · ₹${Math.round(AppState.wasteKwhTotal * AppState.assumptions.tariff)}</span></div>
      `;
    }
  },

  renderAlertsTab() {
    const live = document.getElementById("liveBlocksList");
    if (live) {
      live.innerHTML = AppState.blocks.map((b) => {
        const bs = RulesEngine.getBlockStats(b);
        return `
          <button class="live-block-row ${b.id === AppState.selectedBlockId ? "selected" : ""}" onclick="DemoController.openBlockInBlocksTab('${b.id}')">
            <span><i class="dot-sm ${bs.state}" style="margin-right:8px;"></i>Block ${b.id} · ${b.label}</span>
            <span class="live-block-kw ${bs.state}">${bs.totalKw.toFixed(1)} kW</span>
          </button>
        `;
      }).join("");
    }

    this.setText("alertLogTitle", `Alert & Action Log (${AppState.alertsLog.length})`);
    const box = document.getElementById("alertLogContainer");
    if (box) {
      if (AppState.alertsLog.length === 0) {
        box.innerHTML = `<p class="muted-text">No alerts yet. Trigger an incident or run the Guided Demo to see pop-ups and verification logs here.</p>`;
      } else {
        box.innerHTML = AppState.alertsLog.slice(0, 30).map((item) => `
          <div class="log-entry ${item.level}">
            <strong>${item.time} · ${item.title}</strong><br>${item.msg}
          </div>
        `).join("");
      }
    }
  },

  exportCsv() {
    const rows = [["Block", "Room ID", "Name", "Lights ON", "Fans ON", "ACs ON", "PCs ON", "Load (kW)", "PF", "Status"]];
    for (const b of AppState.blocks) {
      for (const r of b.rooms) {
        rows.push([b.id, r.id, `"${r.name}"`, r.lightsOn, r.fansOn, r.acsOn, r.pcsOn, RulesEngine.getRoomKw(r).toFixed(2), r.pf.toFixed(2), r.status]);
      }
    }
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "mvgr-energy-report.csv";
    a.click();
    URL.revokeObjectURL(url);
    DemoController.pushAlert("ok", "CSV Exported", "Downloaded mvgr-energy-report.csv successfully.");
  },

  setText(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }
};
