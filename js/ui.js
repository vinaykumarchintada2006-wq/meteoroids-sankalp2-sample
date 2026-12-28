/* =========================================================
   Owned by: E. Satya Keshmini (branch: satya)
   Dashboard UI: KPI cards, charts, tables, CSV report export
   ========================================================= */

window.DashboardUI = {
  renderAll() {
    this.renderKpis();
    this.renderChart();
    this.renderAlertsTable();
    this.renderSelectedBlock();
    this.renderAuditLog();
    CampusScene.render();
  },

  renderKpis() {
    const t = RulesEngine.getCampusTotals();
    const monthlyWasteEst = t.wasteRsPerHr * 3 * 25; // Illustrative: 3 hrs/day * 25 days
    const kpiGrid = document.getElementById("kpiGrid");
    if (!kpiGrid) return;

    kpiGrid.innerHTML = `
      <div class="kpi-card">
        <div class="kpi-label">Total Campus Load</div>
        <div class="kpi-value">${t.totalKw.toFixed(1)} kW</div>
        <div class="kpi-sub">Blocks A–F (LT meters)</div>
      </div>
      <div class="kpi-card ${t.wasteRsPerHr > 0 ? "kpi-danger" : "kpi-good"}">
        <div class="kpi-label">Live Waste Cost</div>
        <div class="kpi-value">₹${t.wasteRsPerHr.toFixed(0)}/hr</div>
        <div class="kpi-sub">~₹${monthlyWasteEst.toFixed(0)}/mo (3 hr/day × 25 d)</div>
      </div>
      <div class="kpi-card ${t.activeAlerts > 0 ? "kpi-danger" : "kpi-good"}">
        <div class="kpi-label">Active Waste Alerts</div>
        <div class="kpi-value">${t.activeAlerts}</div>
        <div class="kpi-sub">Waiting for human verification</div>
      </div>
      <div class="kpi-card ${t.lowPfCount > 0 ? "kpi-warn" : "kpi-good"}">
        <div class="kpi-label">Low PF Warnings</div>
        <div class="kpi-value">${t.lowPfCount}</div>
        <div class="kpi-sub">Below ${AppState.assumptions.lowPfLimit.toFixed(2)} limit</div>
      </div>
      <div class="kpi-card kpi-good">
        <div class="kpi-label">Verified Savings</div>
        <div class="kpi-value">₹${t.savedRs.toFixed(0)}</div>
        <div class="kpi-sub">${t.savedCo2.toFixed(1)} kg CO₂ avoided (est.)</div>
      </div>
    `;
  },

  renderChart() {
    const canvas = document.getElementById("loadChartCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#0d1628";
    ctx.fillRect(0, 0, w, h);

    const padLeft = 40;
    const padBottom = 34;
    const padTop = 24;
    const chartW = w - padLeft - 20;
    const chartH = h - padTop - padBottom;

    const totals = AppState.blocks.map((b) => ({
      id: b.id,
      ...RulesEngine.getBlockTotals(b)
    }));
    const maxVal = Math.max(10, ...totals.map((d) => d.totalKw));

    // Grid lines
    ctx.strokeStyle = "rgba(148,163,184,0.12)";
    ctx.fillStyle = "#64748b";
    ctx.font = "10px Segoe UI, sans-serif";
    ctx.textAlign = "right";
    for (let i = 0; i <= 4; i++) {
      const val = (maxVal / 4) * i;
      const y = padTop + chartH - (val / maxVal) * chartH;
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(w - 16, y);
      ctx.stroke();
      ctx.fillText(val.toFixed(0), padLeft - 6, y + 3);
    }

    // Bars
    const slotW = chartW / totals.length;
    totals.forEach((d, idx) => {
      const xCenter = padLeft + slotW * idx + slotW / 2;
      const barW = 18;
      const totalH = (d.totalKw / maxVal) * chartH;
      const wasteH = (d.wasteKw / maxVal) * chartH;

      // Total load bar (blue)
      ctx.fillStyle = "#3b82f6";
      ctx.fillRect(xCenter - barW - 2, padTop + chartH - totalH, barW, totalH);

      // Waste load bar (red)
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(xCenter + 2, padTop + chartH - wasteH, barW, wasteH);

      // Block label
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "600 11px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`Blk ${d.id}`, xCenter, h - 12);
    });

    // Legend
    ctx.textAlign = "left";
    ctx.font = "11px Segoe UI, sans-serif";
    ctx.fillStyle = "#3b82f6"; ctx.fillRect(padLeft, 8, 10, 8);
    ctx.fillStyle = "#94a3b8"; ctx.fillText("Total kW", padLeft + 14, 16);
    ctx.fillStyle = "#ef4444"; ctx.fillRect(padLeft + 74, 8, 10, 8);
    ctx.fillStyle = "#94a3b8"; ctx.fillText("Waste kW", padLeft + 88, 16);
  },

  renderAlertsTable() {
    const tbody = document.getElementById("alertsTableBody");
    const countLabel = document.getElementById("alertCountLabel");
    if (!tbody) return;

    const flagged = [];
    for (const block of AppState.blocks) {
      for (const room of block.rooms) {
        if (room.status === "alert" || room.status === "grace" || (room.status !== "off" && room.pf < AppState.assumptions.lowPfLimit)) {
          flagged.push(room);
        }
      }
    }

    if (countLabel) countLabel.textContent = `${flagged.length} item(s)`;

    if (flagged.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" style="color:#94a3b8;text-align:center;">All clear — no waste or PF alerts!</td></tr>`;
      return;
    }

    tbody.innerHTML = flagged.map((room) => {
      const kw = RulesEngine.getRoomKw(room);
      const pillClass = room.status === "alert" ? "pill-alert" : room.status === "grace" ? "pill-grace" : "pill-normal";
      const statusText = room.status === "grace"
        ? `Grace ${RulesEngine.formatTimer(room.graceLeft)}`
        : room.status === "alert" ? "Waste Alert" : "Low PF";

      const actionBtn = room.status === "alert" || room.status === "grace"
        ? `<button class="btn btn-primary btn-sm" onclick="DemoController.openVerifyModal('${room.id}')">Verify</button>`
        : `<span class="hint">Check capacitor</span>`;

      return `
        <tr>
          <td><strong>${room.id}</strong><br><span class="hint">${room.name}</span></td>
          <td>${kw.toFixed(1)} kW</td>
          <td style="color:${room.pf < AppState.assumptions.lowPfLimit ? "#f87171" : "#4ade80"}">${room.pf.toFixed(2)}</td>
          <td>${room.reason || "Check load"}</td>
          <td><span class="pill ${pillClass}">${statusText}</span></td>
          <td>${actionBtn}</td>
        </tr>
      `;
    }).join("");
  },

  renderSelectedBlock() {
    const block = AppState.blocks.find((b) => b.id === AppState.selectedBlockId) || AppState.blocks[0];
    const titleEl = document.getElementById("selectedBlockTitle");
    const metaEl = document.getElementById("selectedBlockMeta");
    const tbody = document.getElementById("roomsTableBody");
    if (!tbody || !block) return;

    const stats = RulesEngine.getBlockTotals(block);
    if (titleEl) titleEl.textContent = `${block.name}`;
    if (metaEl) metaEl.textContent = `Total: ${stats.totalKw.toFixed(1)} kW · Waste: ${stats.wasteKw.toFixed(1)} kW`;

    tbody.innerHTML = block.rooms.map((r) => {
      const kw = RulesEngine.getRoomKw(r);
      const labelMap = { normal: "Normal", grace: "Grace", alert: "Alert", off: "Off (Sim)" };
      return `
        <tr>
          <td><strong>${r.id}</strong><br><span class="hint">${r.name}</span></td>
          <td>${r.lights}L / ${r.fans}F</td>
          <td>${r.secondaryKw.toFixed(1)} kW</td>
          <td>${kw.toFixed(1)} kW</td>
          <td>${r.pf.toFixed(2)}</td>
          <td><span class="pill pill-${r.status}">${labelMap[r.status]}</span></td>
        </tr>
      `;
    }).join("");
  },

  renderAuditLog() {
    const ul = document.getElementById("auditLogList");
    if (!ul) return;
    ul.innerHTML = AppState.auditLog.slice(0, 12).map((entry) => `<li>${entry}</li>`).join("");
  },

  exportCsvReport() {
    const rows = [
      ["Block", "Room ID", "Room Name", "Lights", "Fans", "Load (kW)", "Power Factor", "Status", "Est. Cost/hr (Rs)"]
    ];

    for (const block of AppState.blocks) {
      for (const r of block.rooms) {
        const kw = RulesEngine.getRoomKw(r);
        rows.push([
          block.id,
          r.id,
          `"${r.name}"`,
          r.lights,
          r.fans,
          kw.toFixed(2),
          r.pf.toFixed(2),
          r.status,
          (kw * AppState.assumptions.tariffPerKwh).toFixed(2)
        ]);
      }
    }

    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "meteoroids-campus-energy-report.csv";
    link.click();
    URL.revokeObjectURL(url);

    AppState.auditLog.unshift(`${new Date().toLocaleTimeString()} — Exported <strong>CSV summary report</strong>.`);
    this.renderAuditLog();
  }
};
