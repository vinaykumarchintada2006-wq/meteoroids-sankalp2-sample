/* =========================================================
   Owned by: K. Hemanth (branch: hemanth)
   Guided 5-step Demo, Scenarios, Pop-Up Alerts, Verification
   ========================================================= */

window.DemoController = {
  verifyTargetRoomId: null,

  guidedSteps: [
    {
      btn: "Step 1: Mon 21:00, student enters",
      desc: "Select Mon 21:00 and send a student into a block. The corner camera turns green (Person: 1 | Occupied) and lights, fans and secondary ACs/monitors switch ON.",
      run() {
        DemoController.jumpTo("Mon 21:00");
        DemoController.selectBlock("C");
        DemoController.selectRoom("C-101");
        DemoController.setRoomOcc("C-101", 1);
        DemoController.pushAlert("ok", "Guided Step 1", "Mon 21:00 · Student entered C-101. Camera sees Person: 1.");
      }
    },
    {
      btn: "Step 2: Student leaves (loads ON)",
      desc: "The student exits C-101 after hours, but lights, fans and ACs remain ON. The smart meter spots unexpected power.",
      run() {
        const { room } = DashboardUI.getCurrentRoom();
        room.occ = 0; room.autoOcc = false;
        room.lightsOn = room.lightsTot; room.fansOn = room.fansTot; room.acsOn = 3;
        room.modes.lights = "ON"; room.modes.fans = "ON"; room.modes.acs = "ON";
        room.status = "grace";
        room.graceLeft = AppState.assumptions.graceMin * 60;
        room.reason = `${room.id}: Lights, fans & ACs ON after student left (21:00).`;
        DemoController.pushAlert("grace", "Guided Step 2", `${room.id} is empty — 10-min grace period started!`);
      }
    },
    {
      btn: "Step 3: Fast-forward grace timer",
      desc: "Enable 4x fast grace & speed up the clock so judges watch the 10-minute grace window expire instantly.",
      run() {
        AppState.fastGrace = true;
        AppState.simSpeed = 60;
        const chk = document.getElementById("toggleFastGrace");
        if (chk) chk.checked = true;
        const { room } = DashboardUI.getCurrentRoom();
        room.status = "grace";
        room.graceLeft = 45;
        DemoController.pushAlert("grace", "Guided Step 3", `Fast-forwarding ${room.id} grace countdown…`);
      }
    },
    {
      btn: "Step 4: Trigger Waste Alert",
      desc: "Grace expired! The alert explains WHY the room was flagged and sends a mobile pop-up alert to the supervisor.",
      run() {
        const { room } = DashboardUI.getCurrentRoom();
        room.status = "alert";
        room.graceLeft = 0;
        room.reason = `${room.id} (${room.name}): Empty after 10-min grace — ${RulesEngine.getRoomKw(room).toFixed(1)} kW waste!`;
        DemoController.pushAlert("alert", `WASTE ALERT · ${room.id}`, `${room.name} burning ${RulesEngine.getRoomKw(room).toFixed(1)} kW while empty.`);
      }
    },
    {
      btn: "Step 5: Supervisor verifies & acts",
      desc: "Open the human verification dialog — no blind auto-cutoff! Supervisor confirms Empty and switches off safely.",
      run() {
        const { room } = DashboardUI.getCurrentRoom();
        DemoController.openVerifyModal(room.id);
      }
    }
  ],

  init() {
    // Seed load curve history so chart looks rich immediately
    const cs = RulesEngine.getCampusStats();
    for (let i = 0; i < 24; i++) {
      AppState.loadHistory.push({
        actual: cs.totalKw * (0.95 + Math.sin(i * 0.4) * 0.04),
        expected: cs.expKw * 0.96
      });
    }

    // Bottom nav
    document.querySelectorAll(".nav-item").forEach((btn) => {
      btn.addEventListener("click", () => this.switchTab(btn.getAttribute("data-tab")));
    });

    // Header
    document.getElementById("btnHeaderWalk")?.addEventListener("click", () => {
      AppState.walkMode = !AppState.walkMode;
      this.switchTab("campus");
      DashboardUI.renderAll();
    });
    document.getElementById("btnThemeToggle")?.addEventListener("click", () => this.toggleTheme());
    document.getElementById("btnHeaderBell")?.addEventListener("click", () => this.switchTab("alerts"));

    // Campus toolbar
    document.getElementById("btnWalkInside")?.addEventListener("click", () => { AppState.walkMode = true; DashboardUI.renderAll(); });
    document.getElementById("btnToggleRoofs")?.addEventListener("click", () => { AppState.openRoofs = !AppState.openRoofs; DashboardUI.renderAll(); });
    document.getElementById("btnCamOverview")?.addEventListener("click", () => { CampusScene.setCameraPreset("overview"); this.syncCamChips("btnCamOverview"); DashboardUI.renderAll(); });
    document.getElementById("btnCamBlock")?.addEventListener("click", () => { CampusScene.setCameraPreset("block"); this.syncCamChips("btnCamBlock"); DashboardUI.renderAll(); });
    document.getElementById("btnCamInside")?.addEventListener("click", () => { CampusScene.setCameraPreset("inside"); this.syncCamChips("btnCamInside"); DashboardUI.renderAll(); });
    document.getElementById("btnAutoRotate")?.addEventListener("click", () => CampusScene.toggleAutoRotate());
    document.getElementById("btnCaptionJump")?.addEventListener("click", () => { AppState.walkMode = true; DashboardUI.renderAll(); });

    // Quick Student IN/OUT
    document.getElementById("btnQuickIn")?.addEventListener("click", () => this.setRoomOcc(AppState.selectedRoomId, 1));
    document.getElementById("btnQuickOut")?.addEventListener("click", () => this.setRoomOcc(AppState.selectedRoomId, 0));

    // Guided Demo
    document.getElementById("btnRunDemoStep")?.addEventListener("click", () => this.runNextGuidedStep());
    document.getElementById("btnRestartDemo")?.addEventListener("click", () => { AppState.guidedStep = 0; DashboardUI.renderAll(); });

    // Clock & Speed
    document.querySelectorAll("[data-speed]").forEach((btn) => {
      btn.addEventListener("click", () => {
        AppState.simSpeed = parseInt(btn.getAttribute("data-speed"), 10);
        AppState.paused = false;
        document.querySelectorAll("[data-speed]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
      });
    });
    document.getElementById("btnPauseSim")?.addEventListener("click", (e) => {
      AppState.paused = !AppState.paused;
      e.target.textContent = AppState.paused ? "▶ Resume" : "⏸ Pause";
    });
    document.getElementById("btnResetSim")?.addEventListener("click", () => this.resetAll());
    document.getElementById("toggleFastGrace")?.addEventListener("change", (e) => { AppState.fastGrace = e.target.checked; });
    document.querySelectorAll("[data-jump]").forEach((btn) => {
      btn.addEventListener("click", () => this.jumpTo(btn.getAttribute("data-jump")));
    });

    // Master Controls
    document.getElementById("btnAllOn")?.addEventListener("click", () => this.setAllBlocks("ON"));
    document.getElementById("btnAllOffVerify")?.addEventListener("click", () => this.openVerifyModal(AppState.selectedRoomId));
    document.getElementById("btnAllAuto")?.addEventListener("click", () => this.setAllBlocks("AUTO"));
    document.getElementById("btnCtrlIn")?.addEventListener("click", () => this.setRoomOcc(AppState.selectedRoomId, 1));
    document.getElementById("btnCtrlOut")?.addEventListener("click", () => this.setRoomOcc(AppState.selectedRoomId, 0));
    document.getElementById("btnCtrlAutoOcc")?.addEventListener("click", () => {
      const r = this.findRoom(AppState.selectedRoomId);
      if (r) { r.autoOcc = true; r.occ = RulesEngine.isClassHours() ? 1 : 0; DashboardUI.renderAll(); }
    });

    // Scenarios
    document.querySelectorAll("[data-scenario]").forEach((btn) => {
      btn.addEventListener("click", () => this.triggerScenario(btn.getAttribute("data-scenario")));
    });
    document.getElementById("btnFixAllVerify")?.addEventListener("click", () => this.fixAllVerify());

    // Assumptions
    const bindNum = (id, key) => {
      document.getElementById(id)?.addEventListener("input", (e) => {
        const v = parseFloat(e.target.value);
        if (!Number.isNaN(v) && v > 0) { AppState.assumptions[key] = v; DashboardUI.renderAll(); }
      });
    };
    bindNum("inLightW", "lightW");
    bindNum("inFanW", "fanW");
    bindNum("inAcKw", "acKw");
    bindNum("inPcW", "pcW");
    bindNum("inTariff", "tariff");
    bindNum("inCo2", "co2PerKwh");
    bindNum("inPfLimit", "pfLimit");
    bindNum("inGraceMin", "graceMin");

    // Alerts Tab
    document.getElementById("toggleMobilePopups")?.addEventListener("change", (e) => {
      AppState.mobilePopups = e.target.checked;
      if (e.target.checked && "Notification" in window && Notification.permission === "default") {
        Notification.requestPermission().catch(() => {});
      }
    });
    document.querySelectorAll(".chip-ch").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ch = btn.getAttribute("data-channel");
        AppState.channels[ch] = !AppState.channels[ch];
        btn.classList.toggle("active", AppState.channels[ch]);
        btn.textContent = AppState.channels[ch] ? `✓ ${ch}` : ch;
      });
    });
    document.getElementById("btnTestPopup")?.addEventListener("click", () => {
      this.pushAlert("alert", "Test Alert · Block D (EEE Lab)", "100 lights + 40 fans left ON after 17:00 (7.0 kW · ₹53/hr).");
    });
    document.getElementById("btnExportCsv")?.addEventListener("click", () => DashboardUI.exportCsv());
    document.getElementById("btnClearLog")?.addEventListener("click", () => { AppState.alertsLog = []; DashboardUI.renderAll(); });

    // Modal
    document.getElementById("btnModalCancel")?.addEventListener("click", () => this.closeVerifyModal());
    document.querySelectorAll("[data-verify]").forEach((btn) => {
      btn.addEventListener("click", () => this.applyVerify(btn.getAttribute("data-verify")));
    });

    // Boot
    CampusScene.init();
    DashboardUI.renderAll();

    // Live simulation tick
    setInterval(() => {
      if (RulesEngine.stepSimulation(1)) {
        DashboardUI.renderAll();
      }
    }, 1000);
  },

  syncCamChips(activeId) {
    ["btnCamOverview", "btnCamBlock", "btnCamInside"].forEach((id) => {
      document.getElementById(id)?.classList.toggle("v-chip-active", id === activeId);
    });
  },

  switchTab(tabName) {
    AppState.activeTab = tabName;
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === `tab-${tabName}`));
    document.querySelectorAll(".nav-item").forEach((b) => b.classList.toggle("active", b.getAttribute("data-tab") === tabName));
    DashboardUI.renderAll();
  },

  toggleTheme() {
    AppState.theme = AppState.theme === "light" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", AppState.theme);
    const btn = document.getElementById("btnThemeToggle");
    if (btn) btn.textContent = AppState.theme === "light" ? "🌙" : "☀";
    DashboardUI.renderAll();
  },

  selectBlock(id) {
    AppState.selectedBlockId = id;
    const b = AppState.blocks.find((x) => x.id === id);
    if (b && b.rooms[0]) AppState.selectedRoomId = b.rooms[0].id;
    DashboardUI.renderAll();
  },

  openBlockInBlocksTab(id) {
    this.selectBlock(id);
    this.switchTab("blocks");
  },

  selectRoom(roomId) {
    AppState.selectedRoomId = roomId;
    for (const b of AppState.blocks) {
      if (b.rooms.some((r) => r.id === roomId)) AppState.selectedBlockId = b.id;
    }
    DashboardUI.renderAll();
  },

  walkToRoom(roomId) {
    this.selectRoom(roomId);
    AppState.walkMode = true;
    this.switchTab("campus");
  },

  findRoom(roomId) {
    for (const b of AppState.blocks) {
      const r = b.rooms.find((x) => x.id === roomId);
      if (r) return r;
    }
    return null;
  },

  setRoomOcc(roomId, occ) {
    const r = this.findRoom(roomId);
    if (!r) return;
    r.occ = occ;
    r.autoOcc = false;
    if (occ === 1) {
      r.lightsOn = r.lightsTot;
      r.fansOn = r.fansTot;
      r.acsOn = Math.max(r.acsOn, Math.min(2, r.acsTot));
      r.pcsOn = Math.max(r.pcsOn, Math.min(4, r.pcsTot));
      r.status = "normal";
      r.graceLeft = 0;
      r.reason = "";
    } else if (!RulesEngine.isClassHours() && RulesEngine.getRoomKw(r) > 0.2) {
      r.status = "grace";
      r.graceLeft = AppState.assumptions.graceMin * 60;
      r.reason = `${r.id}: Student exited while loads remain ON.`;
    }
    CampusScene.syncRoomUnitsFromCounts(r);
    DashboardUI.renderAll();
  },

  toggleRoomGroup(key) {
    const { room } = DashboardUI.getCurrentRoom();
    const onKey = `${key}On`;
    const totKey = `${key}Tot`;
    if (room[onKey] > 0) {
      room[onKey] = 0;
      room.modes[key] = "OFF";
    } else {
      room[onKey] = room[totKey];
      room.modes[key] = "ON";
    }
    CampusScene.syncRoomUnitsFromCounts(room);
    DashboardUI.renderAll();
  },

  cycleBlockLoad(key) {
    const block = DashboardUI.getCurrentBlock();
    const curr = block.rooms[0].modes[key];
    const next = curr === "AUTO" ? "ON" : curr === "ON" ? "OFF" : "AUTO";
    for (const r of block.rooms) {
      r.modes[key] = next;
      const onKey = `${key}On`;
      const totKey = `${key}Tot`;
      if (next === "ON") r[onKey] = r[totKey];
      else if (next === "OFF") r[onKey] = 0;
      else r[onKey] = r.occ === 1 ? Math.ceil(r[totKey] * 0.85) : 0;
      CampusScene.syncRoomUnitsFromCounts(r);
    }
    DashboardUI.renderAll();
  },

  setAllBlocks(mode) {
    for (const b of AppState.blocks) {
      for (const r of b.rooms) {
        ["lights", "fans", "acs", "pcs"].forEach((k) => {
          r.modes[k] = mode;
          if (mode === "ON") r[`${k}On`] = r[`${k}Tot`];
          else if (mode === "AUTO") r[`${k}On`] = r.occ === 1 ? Math.ceil(r[`${k}Tot`] * 0.8) : 0;
        });
        if (mode === "AUTO" && r.occ === 1) { r.status = "normal"; r.graceLeft = 0; r.reason = ""; }
        CampusScene.syncRoomUnitsFromCounts(r);
      }
    }
    DashboardUI.renderAll();
  },

  jumpTo(label) {
    const [day, hhmm] = label.split(" ");
    const [hh, mm] = hhmm.split(":").map(Number);
    AppState.simDay = day;
    AppState.simMinutes = hh * 60 + mm;
    const isClass = RulesEngine.isClassHours();
    for (const b of AppState.blocks) {
      for (const r of b.rooms) {
        if (r.autoOcc) {
          r.occ = isClass ? 1 : 0;
          r.lightsOn = isClass ? Math.ceil(r.lightsTot * 0.9) : 0;
          r.fansOn = isClass ? Math.ceil(r.fansTot * 0.9) : 0;
          r.acsOn = isClass ? Math.ceil(r.acsTot * 0.7) : 0;
          r.pcsOn = isClass ? Math.ceil(r.pcsTot * 0.8) : 0;
          r.status = isClass ? "normal" : "off";
          r.graceLeft = 0;
          r.reason = "";
          CampusScene.syncRoomUnitsFromCounts(r);
        }
      }
    }
    DashboardUI.renderAll();
  },

  triggerScenario(type) {
    if (type === "random") {
      const list = ["night-ac-c", "sunday-pc-b", "night-lights-a", "stress-all-on"];
      type = list[Math.floor(Math.random() * list.length)];
    }

    if (type === "night-ac-c") {
      this.jumpTo("Mon 21:00");
      this.selectBlock("C");
      const r = this.findRoom("C-201");
      if (r) {
        r.occ = 0; r.autoOcc = false; r.acsOn = r.acsTot; r.lightsOn = 4;
        r.modes.acs = "ON"; r.status = "alert";
        r.reason = "Night 21:00: All ACs running in empty C-201 (Seminar Hall)!";
        CampusScene.syncRoomUnitsFromCounts(r);
        this.pushAlert("alert", "Night Incident · Block C", r.reason);
      }
    } else if (type === "sunday-pc-b") {
      this.jumpTo("Sun 14:00");
      this.selectBlock("B");
      const r = this.findRoom("B-101");
      if (r) {
        r.occ = 0; r.autoOcc = false; r.pcsOn = r.pcsTot; r.lightsOn = r.lightsTot; r.acsOn = r.acsTot;
        r.modes.pcs = "ON"; r.status = "alert";
        r.reason = "Sunday 14:00: 20 lab PCs & ACs running in empty B-101!";
        CampusScene.syncRoomUnitsFromCounts(r);
        this.pushAlert("alert", "Sunday Waste · Block B", r.reason);
      }
    } else if (type === "night-lights-a") {
      this.jumpTo("Mon 23:00");
      this.selectBlock("A");
      const r = this.findRoom("A-101");
      if (r) {
        r.occ = 0; r.autoOcc = false; r.lightsOn = r.lightsTot; r.fansOn = r.fansTot;
        r.modes.lights = "ON"; r.status = "alert";
        r.reason = "Night 23:00: Lights & fans left ON in empty Lecture Hall A-101!";
        CampusScene.syncRoomUnitsFromCounts(r);
        this.pushAlert("alert", "Night Lights · Block A", r.reason);
      }
    } else if (type === "stress-all-on") {
      this.setAllBlocks("ON");
      this.pushAlert("alert", "Transformer Stress Test", "All 6 blocks forced ON — check 200 kVA transformer bar!");
    }
    DashboardUI.renderAll();
  },

  fixAllVerify() {
    let fixed = 0;
    for (const b of AppState.blocks) {
      for (const r of b.rooms) {
        if (r.status === "alert" || r.status === "grace" || r.occ === 0) {
          AppState.savedKwhTotal += RulesEngine.getRoomKw(r) * 2;
          r.lightsOn = 0; r.fansOn = 0; r.acsOn = 0; r.pcsOn = 0;
          r.modes = { lights: "AUTO", fans: "AUTO", acs: "AUTO", pcs: "AUTO" };
          r.status = r.occ === 1 ? "normal" : "off";
          r.graceLeft = 0; r.reason = "";
          CampusScene.syncRoomUnitsFromCounts(r);
          fixed++;
        }
      }
    }
    this.pushAlert("ok", "Supervisor Verified All", `Safely shut down ${fixed} unoccupied/flagged room(s) (simulated).`);
    DashboardUI.renderAll();
  },

  runNextGuidedStep() {
    if (AppState.guidedStep >= this.guidedSteps.length) {
      AppState.guidedStep = 0;
    }
    const step = this.guidedSteps[AppState.guidedStep];
    step.run();
    AppState.guidedStep = Math.min(this.guidedSteps.length, AppState.guidedStep + 1);
    DashboardUI.renderAll();
  },

  openVerifyModal(roomId) {
    const r = this.findRoom(roomId);
    if (!r) return;
    this.verifyTargetRoomId = roomId;
    document.getElementById("modalTitle").textContent = `Verify ${r.id} · ${r.name}`;
    document.getElementById("modalDesc").textContent =
      `Load: ${RulesEngine.getRoomKw(r).toFixed(1)} kW (${r.lightsOn}L, ${r.fansOn}F, ${r.acsOn}AC, ${r.pcsOn}PC). ${r.reason || "Confirm before switching off."}`;
    document.getElementById("modalCamSummary").textContent =
      `CAM-MAIN-1 · Person: ${r.occ} | ${r.occ === 1 ? "Occupied" : "Empty"} (count only — no video saved)`;
    document.getElementById("verifyModal").classList.remove("hidden");
  },

  closeVerifyModal() {
    this.verifyTargetRoomId = null;
    document.getElementById("verifyModal").classList.add("hidden");
  },

  applyVerify(decision) {
    const r = this.findRoom(this.verifyTargetRoomId);
    if (!r) return;
    if (decision === "Empty") {
      const saved = RulesEngine.getRoomKw(r) * 2;
      AppState.savedKwhTotal += saved;
      r.lightsOn = 0; r.fansOn = 0; r.acsOn = 0; r.pcsOn = 0;
      r.modes = { lights: "OFF", fans: "OFF", acs: "OFF", pcs: "OFF" };
      r.status = "off"; r.graceLeft = 0; r.reason = "";
      CampusScene.syncRoomUnitsFromCounts(r);
      this.pushAlert("ok", `Switched Off · ${r.id}`, `Verified Empty — saved est. ${saved.toFixed(1)} kWh (2 hr).`);
    } else if (decision === "Occupied") {
      r.occ = 1; r.status = "normal"; r.graceLeft = 0; r.reason = "";
      this.pushAlert("ok", `Kept ON · ${r.id}`, "Verified Occupied — no switch-off performed.");
    } else if (decision === "Authorized") {
      r.status = "normal"; r.graceLeft = 0; r.reason = "Authorized extra class";
      this.pushAlert("ok", `Authorized · ${r.id}`, "Logged as authorized extra class.");
    } else if (decision === "Faulty") {
      r.status = "alert"; r.reason = "Flagged Faulty — maintenance alerted";
      this.pushAlert("alert", `Maintenance · ${r.id}`, "Flagged faulty relay/meter for inspection.");
    }
    this.closeVerifyModal();
    DashboardUI.renderAll();
  },

  pushAlert(level, title, msg) {
    const time = RulesEngine.getClockString();
    AppState.alertsLog.unshift({ time, level, title, msg });

    if (AppState.mobilePopups) {
      const stack = document.getElementById("toastStack");
      if (stack) {
        const toast = document.createElement("div");
        toast.className = `toast toast-${level}`;
        toast.innerHTML = `<div><div class="toast-title">${title}</div><div class="toast-body">${msg}</div></div><button class="btn btn-sm btn-outline" style="background:transparent;color:#fff;border-color:#475569;">×</button>`;
        toast.querySelector("button").addEventListener("click", () => toast.remove());
        stack.prepend(toast);
        setTimeout(() => toast.remove(), 4800);
      }

      if ("Notification" in window && Notification.permission === "granted") {
        try { new Notification(`MVGR Energy · ${title}`, { body: msg }); } catch (_) {}
      }
    }
  },

  resetAll() {
    AppState.blocks = createInitialBlocks();
    AppState.simDay = "Mon";
    AppState.simMinutes = 11 * 60 + 3;
    AppState.simSpeed = 1;
    AppState.paused = false;
    AppState.fastGrace = false;
    AppState.wasteKwhTotal = 0;
    AppState.savedKwhTotal = 0;
    AppState.guidedStep = 0;
    AppState.alertsLog = [];
    AppState.loadHistory = [];
    this.pushAlert("ok", "Simulation Reset", "All 6 blocks restored to Mon 11:03 normal schedule.");
    DashboardUI.renderAll();
  }
};

document.addEventListener("DOMContentLoaded", () => DemoController.init());
