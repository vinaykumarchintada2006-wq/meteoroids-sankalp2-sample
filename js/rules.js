/* =========================================================
   Owned by: T. Uday Kiran (branch: uday)
   Real 3-Phase EEE Calculations & Waste Rules Engine:
   - P (kW) = Lights + Fans + ACs + PCs
   - S (kVA) = P / PF
   - I_line (415 V, 3-ph) = S * 1000 / (sqrt(3) * 415)
   - Transformer (11 kV / 415 V, 200 kVA): % load & temp
   ========================================================= */

window.RulesEngine = {
  isClassHours() {
    const day = AppState.simDay;
    const mins = AppState.simMinutes;
    if (day === "Sun") return false;
    // Mon–Sat class hours: 09:00 to 17:00
    return mins >= 9 * 60 && mins < 17 * 60;
  },

  getRoomKw(room) {
    const a = AppState.assumptions;
    const lightKw = (room.lightsOn * a.lightW) / 1000;
    const fanKw = (room.fansOn * a.fanW) / 1000;
    const acKw = room.acsOn * a.acKw;
    const pcKw = (room.pcsOn * a.pcW) / 1000;
    return lightKw + fanKw + acKw + pcKw;
  },

  getRoomExpectedKw(room) {
    if (!this.isClassHours() && room.occ === 0) return 0;
    const a = AppState.assumptions;
    if (room.occ === 0) return 0;
    return (room.lightsTot * a.lightW + room.fansTot * a.fanW) / 1000 + room.acsTot * a.acKw * 0.65 + (room.pcsTot * a.pcW * 0.75) / 1000;
  },

  getBlockStats(block) {
    let totalKw = 0;
    let expKw = 0;
    let wasteKw = 0;
    let kwhTotal = 0;
    let lowestPf = 1;
    let hasAlert = false;
    let hasGrace = false;
    let counts = { lightsOn: 0, lightsTot: 0, fansOn: 0, fansTot: 0, acsOn: 0, acsTot: 0, pcsOn: 0, pcsTot: 0 };

    for (const r of block.rooms) {
      const kw = this.getRoomKw(r);
      totalKw += kw;
      expKw += this.getRoomExpectedKw(r);
      kwhTotal += r.kwhMeter;
      if (kw > 0.1 && r.pf < lowestPf) lowestPf = r.pf;
      if (r.status === "alert") { hasAlert = true; wasteKw += kw; }
      else if (r.status === "grace") { hasGrace = true; wasteKw += kw; }

      counts.lightsOn += r.lightsOn; counts.lightsTot += r.lightsTot;
      counts.fansOn += r.fansOn;     counts.fansTot += r.fansTot;
      counts.acsOn += r.acsOn;       counts.acsTot += r.acsTot;
      counts.pcsOn += r.pcsOn;       counts.pcsTot += r.pcsTot;
    }

    const pf = totalKw > 0.1 ? Math.min(0.97, lowestPf) : 1.0;
    const kva = pf > 0 ? totalKw / pf : 0;
    const lineCurrent = (kva * 1000) / (Math.sqrt(3) * 415);

    let state = "normal";
    if (totalKw < 0.05) state = "off";
    else if (hasAlert) state = "alert";
    else if (hasGrace) state = "grace";

    return { totalKw, expKw, wasteKw, kwhTotal, pf, kva, lineCurrent, state, counts };
  },

  getCampusStats() {
    let totalKw = 0;
    let expKw = 0;
    let wasteKw = 0;
    let activeAlerts = 0;
    let graceCount = 0;
    let totalKva = 0;

    for (const block of AppState.blocks) {
      const bs = this.getBlockStats(block);
      totalKw += bs.totalKw;
      expKw += bs.expKw;
      wasteKw += bs.wasteKw;
      totalKva += bs.kva;
      for (const r of block.rooms) {
        if (r.status === "alert") activeAlerts++;
        else if (r.status === "grace") graceCount++;
      }
    }

    const trPct = Math.min(130, Math.round((totalKva / AppState.assumptions.trRatingKva) * 100));
    const trTemp = Math.round(32 + trPct * 0.42);
    const moneyLost = AppState.wasteKwhTotal * AppState.assumptions.tariff;
    const co2Wasted = AppState.wasteKwhTotal * AppState.assumptions.co2PerKwh;

    return { totalKw, expKw, wasteKw, activeAlerts, graceCount, totalKva, trPct, trTemp, moneyLost, co2Wasted };
  },

  getClockString() {
    const h = Math.floor(AppState.simMinutes / 60) % 24;
    const m = Math.floor(AppState.simMinutes % 60);
    return `${AppState.simDay} ${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  },

  formatSec(sec) {
    const s = Math.max(0, Math.ceil(sec));
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  },

  stepSimulation(dtRealSec) {
    if (AppState.paused) return false;
    const simSec = dtRealSec * AppState.simSpeed;
    AppState.simMinutes += simSec / 60;
    if (AppState.simMinutes >= 24 * 60) {
      AppState.simMinutes -= 24 * 60;
      const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
      AppState.simDay = days[(days.indexOf(AppState.simDay) + 1) % 7];
    }

    const graceMultiplier = AppState.fastGrace ? 4 : 1;
    const graceStep = Math.max(dtRealSec * graceMultiplier * (AppState.simSpeed >= 15 ? 4 : 1), simSec * 0.5);
    const hrs = simSec / 3600;
    let newlyAlerted = [];

    for (const block of AppState.blocks) {
      for (const r of block.rooms) {
        const kw = this.getRoomKw(r);
        r.kwhMeter += kw * hrs;

        const isUnoccupiedWaste = kw > 0.25 && r.occ === 0 && !this.isClassHours();
        const isForcedWaste = kw > 0.25 && r.occ === 0 && (r.modes.lights === "ON" || r.modes.fans === "ON" || r.modes.acs === "ON" || r.modes.pcs === "ON");

        if (isUnoccupiedWaste || isForcedWaste) {
          if (r.status === "normal" || r.status === "off") {
            r.status = "grace";
            r.graceLeft = AppState.assumptions.graceMin * 60;
            r.reason = `${r.id}: Lights/fans/AC running while empty (${kw.toFixed(1)} kW). Waiting ${AppState.assumptions.graceMin}-min grace.`;
          } else if (r.status === "grace") {
            r.graceLeft -= graceStep;
            AppState.wasteKwhTotal += kw * Math.max(hrs, 0.002);
            if (r.graceLeft <= 0) {
              r.graceLeft = 0;
              r.status = "alert";
              r.reason = `${r.id} (${r.name}): Empty after grace period — ${kw.toFixed(1)} kW unexplained load!`;
              newlyAlerted.push(r);
            }
          } else if (r.status === "alert") {
            AppState.wasteKwhTotal += kw * Math.max(hrs, 0.004);
          }
        } else if (r.occ === 1 && (r.status === "grace" || r.status === "alert")) {
          r.status = "normal";
          r.graceLeft = 0;
          r.reason = "";
        } else if (kw < 0.05) {
          r.status = "off";
          r.graceLeft = 0;
          r.reason = "";
        }
      }
    }

    // Track load curve
    const cs = this.getCampusStats();
    AppState.loadHistory.push({ actual: cs.totalKw, expected: cs.expKw || cs.totalKw * 0.92 });
    if (AppState.loadHistory.length > 50) AppState.loadHistory.shift();

    for (const r of newlyAlerted) {
      DemoController.pushAlert("alert", `Waste Alert · ${r.id}`, `${r.name} empty & burning ${this.getRoomKw(r).toFixed(1)} kW. Tap to verify.`);
    }

    return true;
  }
};
