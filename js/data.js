/* =========================================================
   Owned by: T. Uday Kiran (branch: uday)
   MVGR Energy — 6 Campus Blocks (A to F), 4 rooms each
   Exact names & realistic loads matching design reference
   ========================================================= */

window.makeRoom = function (id, name, lightsTot, fansTot, acsTot, pcsTot, lightsOn, fansOn, acsOn, pcsOn, occ, pf) {
  return {
    id,
    name,
    lightsTot, fansTot, acsTot, pcsTot,
    lightsOn,  fansOn,  acsOn,  pcsOn,
    occ,                  // 1 = Occupied, 0 = Empty
    autoOcc: true,        // follows schedule unless overridden
    pf: pf || 0.92,
    modes: { lights: "AUTO", fans: "AUTO", acs: "AUTO", pcs: "AUTO" },
    status: "normal",     // normal | grace | alert | off
    graceLeft: 0,         // seconds remaining
    reason: "",
    kwhMeter: 3 + Math.random() * 6
  };
};

window.createInitialBlocks = function () {
  return [
    {
      id: "A", label: "Lecture Hall", gx: -1.35, gz: -0.95, h: 1.0, pf: 0.93,
      rooms: [
        makeRoom("A-101", "Lecture Hall 101", 10, 6, 2, 2,  9, 6, 2, 2, 1, 0.94),
        makeRoom("A-201", "Lecture Hall 201", 10, 6, 2, 2, 10, 5, 2, 1, 1, 0.93),
        makeRoom("A-301", "Tutorial Room 301", 8, 6, 2, 2,  7, 6, 1, 2, 1, 0.92),
        makeRoom("A-401", "Lecture Hall 401",  8, 6, 2, 2,  8, 5, 1, 1, 1, 0.93)
      ]
    },
    {
      id: "B", label: "CSE Lab", gx: 0.0, gz: -0.95, h: 1.15, pf: 0.91,
      rooms: [
        makeRoom("B-101", "AI & ML Lab 101",   8, 6, 4, 20, 8, 6, 3, 18, 1, 0.91),
        makeRoom("B-201", "Cloud Lab 201",     8, 6, 3, 18, 7, 5, 3, 16, 1, 0.90),
        makeRoom("B-301", "Coding Lab 301",    8, 6, 3, 16, 8, 6, 2, 14, 1, 0.92),
        makeRoom("B-401", "Systems Lab 401",   8, 6, 3, 16, 7, 6, 2, 12, 1, 0.91)
      ]
    },
    {
      id: "C", label: "Main Block", gx: 1.35, gz: -0.85, h: 1.35, pf: 0.92,
      rooms: [
        makeRoom("C-101", "Class Room 101",   8, 6, 4, 6, 7, 6, 3, 6, 1, 0.92),
        makeRoom("C-201", "Seminar Hall 201", 8, 6, 4, 6, 8, 6, 2, 4, 1, 0.92),
        makeRoom("C-301", "Class Room 301",   8, 6, 4, 6, 8, 4, 4, 5, 1, 0.91),
        makeRoom("C-401", "Class Room 401",   8, 6, 4, 6, 8, 6, 3, 6, 1, 0.93)
      ]
    },
    {
      id: "D", label: "EEE Lab", gx: -1.35, gz: 0.75, h: 0.95, pf: 0.89,
      rooms: [
        makeRoom("D-101", "Machines Lab 101", 10, 6, 2, 6, 9, 6, 2, 5, 1, 0.89),
        makeRoom("D-201", "Power Elec 201",   10, 6, 2, 6, 8, 5, 2, 4, 1, 0.90),
        makeRoom("D-301", "Circuits Lab 301",  8, 6, 2, 6, 8, 6, 1, 5, 1, 0.91),
        makeRoom("D-401", "Control Lab 401",   8, 6, 2, 4, 7, 5, 1, 4, 1, 0.92)
      ]
    },
    {
      id: "E", label: "Admin", gx: 0.0, gz: 0.8, h: 1.0, pf: 0.94,
      rooms: [
        makeRoom("E-101", "Principal Suite",  8, 4, 3, 6, 7, 4, 3, 5, 1, 0.95),
        makeRoom("E-201", "Exam Cell 201",    8, 4, 2, 8, 8, 4, 2, 6, 1, 0.94),
        makeRoom("E-301", "Accounts 301",     8, 4, 2, 6, 7, 4, 1, 5, 1, 0.94),
        makeRoom("E-401", "Board Room 401",   8, 4, 3, 4, 6, 4, 2, 3, 1, 0.93)
      ]
    },
    {
      id: "F", label: "Hostel", gx: 1.35, gz: 0.9, h: 1.1, pf: 0.95,
      rooms: [
        makeRoom("F-101", "Study Hall 101",  10, 6, 0, 2, 6, 5, 0, 2, 1, 0.95),
        makeRoom("F-201", "Common Room 201",  8, 6, 0, 2, 6, 4, 0, 1, 1, 0.95),
        makeRoom("F-301", "Dorm Wing 301",    8, 6, 0, 0, 5, 5, 0, 0, 1, 0.96),
        makeRoom("F-401", "Dorm Wing 401",    8, 6, 0, 0, 4, 4, 0, 0, 1, 0.96)
      ]
    }
  ];
};

window.AppState = {
  theme: "light",
  activeTab: "campus",
  walkMode: false,
  openRoofs: false,
  camView: "overview",   // overview | block | inside
  selectedBlockId: "C",
  selectedRoomId: "C-101",
  simDay: "Mon",
  simMinutes: 11 * 60 + 3, // Mon 11:03
  simSpeed: 1,             // 1, 5, 15, 60
  paused: false,
  fastGrace: false,        // 4x faster grace countdown
  guidedStep: 0,           // 0..4
  mobilePopups: true,
  channels: { WhatsApp: true, Telegram: false, Email: true },
  assumptions: {
    lightW: 40,
    fanW: 75,
    acKw: 1.5,
    pcW: 180,
    tariff: 7.5,
    co2PerKwh: 0.82,
    pfLimit: 0.90,
    graceMin: 10,
    trRatingKva: 200
  },
  wasteKwhTotal: 0,
  savedKwhTotal: 0,
  loadHistory: [],         // [{ actual, expected }]
  alertsLog: [],           // [{ time, level, title, msg }]
  blocks: createInitialBlocks()
};
