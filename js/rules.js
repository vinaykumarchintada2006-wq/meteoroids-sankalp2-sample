/* =========================================================
   Owned by: T. Uday Kiran (branch: uday)
   Core EEE Rules Engine:
   - Light: 40 W, Fan: 75 W (matches 100*40W + 40*75W = 7.0 kW!)
   - Waste Flag = (kW > 0) AND (no class) AND (grace timer == 0)
   - Low PF Alert = (pf < assumptions.lowPfLimit)
   ========================================================= */

window.RulesEngine = {
  LIGHT_KW: 0.04,
  FAN_KW: 0.075,

  getPrimaryKw(room) {
    if (room.status === "off") return 0;
    return room.lights * this.LIGHT_KW + room.fans * this.FAN_KW;
  },

  getRoomKw(room) {
    if (room.status === "off") return 0;
    return this.getPrimaryKw(room) + room.secondaryKw;
  },

  getBlockTotals(block) {
    let totalKw = 0;
    let wasteKw = 0;
    let lowestPf = 1;
    let hasAlert = false;
    let hasGrace = false;
    let allOff = true;

    for (const room of block.rooms) {
      const kw = this.getRoomKw(room);
      totalKw += kw;
      if (room.status !== "off") {
        allOff = false;
        if (room.pf < lowestPf) lowestPf = room.pf;
      }
      if (room.status === "alert") {
        hasAlert = true;
        wasteKw += this.getPrimaryKw(room);
      } else if (room.status === "grace") {
        hasGrace = true;
        wasteKw += this.getPrimaryKw(room);
      }
    }

    let state = "normal";
    if (allOff) state = "off";
    else if (hasAlert) state = "alert";
    else if (hasGrace) state = "grace";

    return { totalKw, wasteKw, lowestPf, state };
  },

  getCampusTotals() {
    let totalKw = 0;
    let wasteKw = 0;
    let activeAlerts = 0;
    let lowPfCount = 0;

    for (const block of AppState.blocks) {
      for (const room of block.rooms) {
        const kw = this.getRoomKw(room);
        totalKw += kw;
        if (room.status === "alert") {
          activeAlerts++;
          wasteKw += this.getPrimaryKw(room);
        }
        if (room.status !== "off" && room.pf < AppState.assumptions.lowPfLimit) {
          lowPfCount++;
        }
      }
    }

    const wasteRsPerHr = wasteKw * AppState.assumptions.tariffPerKwh;
    const savedRs = AppState.savedKwh * AppState.assumptions.tariffPerKwh;
    const savedCo2 = AppState.savedKwh * AppState.assumptions.co2PerKwh;

    return { totalKw, wasteKw, wasteRsPerHr, activeAlerts, lowPfCount, savedRs, savedCo2 };
  },

  tickTimers(elapsedSeconds) {
    let changed = false;
    for (const block of AppState.blocks) {
      for (const room of block.rooms) {
        if (room.status === "grace" && room.graceLeft > 0) {
          room.graceLeft = Math.max(0, room.graceLeft - elapsedSeconds);
          changed = true;
          if (room.graceLeft === 0) {
            room.status = "alert";
            room.reason = "10-min grace ended — no class scheduled";
            AppState.auditLog.unshift(
              `${new Date().toLocaleTimeString()} — ALERT: <strong>${room.id} (${room.name})</strong> moved from Grace to Waste Alert.`
            );
          }
        }
      }
    }
    return changed;
  },

  formatTimer(seconds) {
    const s = Math.ceil(seconds);
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
  }
};
