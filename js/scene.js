/* =========================================================
   Owned by: Ch. Vinay Kumar (branch: vinay)
   Interactive Canvas Campus Block Map (Blocks A - F)
   Offline-safe! Later can be swapped with Three.js 3D view.
   ========================================================= */

window.CampusScene = {
  colors: {
    normal: { fill: "#163529", stroke: "#22c55e" },
    grace:  { fill: "#3c2e13", stroke: "#f59e0b" },
    alert:  { fill: "#411b20", stroke: "#ef4444" },
    off:    { fill: "#132c44", stroke: "#38bdf8" }
  },

  init() {
    const canvas = document.getElementById("campusCanvas");
    if (!canvas) return;
    canvas.addEventListener("click", (e) => this.handleClick(e, canvas));
    this.render();
  },

  handleClick(event, canvas) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const mx = (event.clientX - rect.left) * scaleX;
    const my = (event.clientY - rect.top) * scaleY;

    for (const block of AppState.blocks) {
      if (mx >= block.x && mx <= block.x + block.w && my >= block.y && my <= block.y + block.h) {
        AppState.selectedBlockId = block.id;
        DashboardUI.renderAll();
        return;
      }
    }
  },

  render() {
    const canvas = document.getElementById("campusCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;

    // Background grid
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#0d1628";
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = "rgba(59, 130, 246, 0.08)";
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 32) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y < h; y += 32) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    // Main pathway & 11kV substation label
    ctx.fillStyle = "rgba(148, 163, 184, 0.1)";
    ctx.fillRect(30, 162, w - 60, 26);
    ctx.fillStyle = "#64748b";
    ctx.font = "600 11px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("CAMPUS CENTRAL PATHWAY · 11 kV HT → 415V/230V LT DISTRIBUTION", w / 2, 179);

    // Draw Blocks A - F
    for (const block of AppState.blocks) {
      const stats = RulesEngine.getBlockTotals(block);
      const pal = this.colors[stats.state];
      const isSelected = block.id === AppState.selectedBlockId;

      // Shadow / 2.5D depth
      ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
      ctx.beginPath();
      ctx.roundRect(block.x + 6, block.y + 8, block.w, block.h, 12);
      ctx.fill();

      // Main block box
      ctx.fillStyle = pal.fill;
      ctx.strokeStyle = isSelected ? "#ffffff" : pal.stroke;
      ctx.lineWidth = isSelected ? 3 : 2;
      ctx.beginPath();
      ctx.roundRect(block.x, block.y, block.w, block.h, 12);
      ctx.fill();
      ctx.stroke();

      // Text inside block
      ctx.textAlign = "left";
      ctx.fillStyle = "#f8fafc";
      ctx.font = "700 15px Segoe UI, sans-serif";
      ctx.fillText(`Block ${block.id}`, block.x + 12, block.y + 24);

      ctx.fillStyle = "#cbd5e1";
      ctx.font = "500 11.5px Segoe UI, sans-serif";
      ctx.fillText(block.name.split("—")[1]?.trim() || "", block.x + 12, block.y + 42);

      ctx.fillStyle = pal.stroke;
      ctx.font = "700 13px Segoe UI, sans-serif";
      ctx.fillText(`${stats.totalKw.toFixed(1)} kW`, block.x + 12, block.y + 66);

      ctx.textAlign = "right";
      ctx.fillStyle = stats.lowestPf < AppState.assumptions.lowPfLimit ? "#f87171" : "#94a3b8";
      ctx.font = "600 11px Segoe UI, sans-serif";
      ctx.fillText(`PF ${stats.lowestPf.toFixed(2)}`, block.x + block.w - 12, block.y + 66);

      // Selected indicator
      if (isSelected) {
        ctx.fillStyle = "#3b82f6";
        ctx.font = "700 10px Segoe UI, sans-serif";
        ctx.fillText("SELECTED", block.x + block.w - 12, block.y + 22);
      }
    }
  }
};
