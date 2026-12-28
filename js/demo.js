/* =========================================================
   Owned by: K. Hemanth (branch: hemanth)
   Fast Demo Mode (1x / 60x), Verification Modal, Audit Log
   ========================================================= */

window.DemoController = {
  activeRoomId: null,

  init() {
    // Bind top bar buttons
    document.getElementById("btnDemoSpeed")?.addEventListener("click", () => this.toggleSpeed());
    document.getElementById("btnSimulateAfterHours")?.addEventListener("click", () => this.simulateSpike());
    document.getElementById("btnExportCsv")?.addEventListener("click", () => DashboardUI.exportCsvReport());

    // Editable assumptions
    const bindInput = (id, key) => {
      document.getElementById(id)?.addEventListener("input", (e) => {
        const val = parseFloat(e.target.value);
        if (!Number.isNaN(val) && val > 0) {
          AppState.assumptions[key] = val;
          DashboardUI.renderAll();
        }
      });
    };
    bindInput("inputTariff", "tariffPerKwh");
    bindInput("inputCo2", "co2PerKwh");
    bindInput("inputPfLimit", "lowPfLimit");

    // Modal controls
    document.getElementById("btnCloseModal")?.addEventListener("click", () => this.closeModal());
    document.querySelectorAll("[data-decision]").forEach((btn) => {
      btn.addEventListener("click", () => this.applyDecision(btn.getAttribute("data-decision")));
    });

    // Init views
    CampusScene.init();
    DashboardUI.renderAll();

    // Live timer loop (1 tick/sec * demoSpeed)
    setInterval(() => {
      const changed = RulesEngine.tickTimers(AppState.demoSpeed);
      if (changed) DashboardUI.renderAll();
    }, 1000);
  },

  toggleSpeed() {
    AppState.demoSpeed = AppState.demoSpeed === 1 ? 60 : 1;
    const btn = document.getElementById("btnDemoSpeed");
    if (btn) {
      btn.innerHTML = `Speed: <strong>${AppState.demoSpeed}×</strong>`;
    }
    AppState.auditLog.unshift(
      `${new Date().toLocaleTimeString()} — Demo speed set to <strong>${AppState.demoSpeed}×</strong> (${AppState.demoSpeed === 60 ? "10 sec = 10 min grace" : "real-time"}).`
    );
    DashboardUI.renderAuditLog();
  },

  simulateSpike() {
    const room = this.findRoom("C-101");
    if (!room) return;
    room.status = "grace";
    room.classScheduled = false;
    room.personPresent = 0;
    room.graceLeft = AppState.assumptions.graceSeconds;
    room.reason = "Class ended at 17:00 — lights & fans still ON";
    AppState.selectedBlockId = "C";

    AppState.auditLog.unshift(
      `${new Date().toLocaleTimeString()} — Simulated 17:00 spike in <strong>${room.id} (${room.name})</strong>. 10-min grace started!`
    );
    DashboardUI.renderAll();
  },

  findRoom(roomId) {
    for (const block of AppState.blocks) {
      const found = block.rooms.find((r) => r.id === roomId);
      if (found) return found;
    }
    return null;
  },

  openVerifyModal(roomId) {
    const room = this.findRoom(roomId);
    if (!room) return;
    this.activeRoomId = roomId;

    const kw = RulesEngine.getRoomKw(room);
    document.getElementById("modalTitle").textContent = `Verify ${room.id} — ${room.name}`;
    document.getElementById("modalDesc").textContent =
      `Current load: ${kw.toFixed(1)} kW (${room.lights} lights, ${room.fans} fans). Reason: ${room.reason}`;
    document.getElementById("modalPresence").textContent =
      room.personPresent === 1 ? "Person: 1 (Detected)" : "Person: 0 (Empty)";

    document.getElementById("verifyModal").classList.remove("hidden");
  },

  closeModal() {
    this.activeRoomId = null;
    document.getElementById("verifyModal").classList.add("hidden");
  },

  applyDecision(decision) {
    const room = this.findRoom(this.activeRoomId);
    if (!room) return;

    const time = new Date().toLocaleTimeString();
    if (decision === "Empty") {
      // Credit 2 hrs of prevented after-hours waste (illustrative)
      const preventedKwh = RulesEngine.getPrimaryKw(room) * 2;
      AppState.savedKwh += preventedKwh;
      room.status = "off";
      room.graceLeft = 0;
      room.reason = "Verified Empty & Switched Off (sim)";
      AppState.auditLog.unshift(
        `${time} — <strong>${room.id}</strong> marked <strong>Empty → Switched Off (sim)</strong>. Est. saved ${preventedKwh.toFixed(1)} kWh (2 hr).`
      );
    } else if (decision === "Occupied") {
      room.status = "normal";
      room.graceLeft = 0;
      room.personPresent = 1;
      room.reason = "Verified Occupied — kept ON";
      AppState.auditLog.unshift(`${time} — <strong>${room.id}</strong> marked <strong>Occupied</strong>. No switch-off.`);
    } else if (decision === "Authorized") {
      room.status = "normal";
      room.graceLeft = 0;
      room.reason = "Authorized extra class";
      AppState.auditLog.unshift(`${time} — <strong>${room.id}</strong> marked <strong>Authorized</strong>.`);
    } else if (decision === "Faulty") {
      room.status = "alert";
      room.graceLeft = 0;
      room.reason = "Flagged Faulty — maintenance needed";
      AppState.auditLog.unshift(`${time} — <strong>${room.id}</strong> flagged <strong>Faulty</strong> for maintenance.`);
    }

    this.closeModal();
    DashboardUI.renderAll();
  }
};

// Boot when page loads
document.addEventListener("DOMContentLoaded", () => DemoController.init());
