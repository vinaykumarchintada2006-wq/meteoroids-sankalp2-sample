/* =========================================================
   Owned by: T. Uday Kiran (branch: uday)
   Data & Editable Assumptions (Simulated campus meters)
   11 kV incoming HT supply -> 415V/230V LT room-level meters
   ========================================================= */

window.AppState = {
  assumptions: {
    tariffPerKwh: 7.5,   // Rs per unit (kWh)
    co2PerKwh: 0.82,     // kg CO2 per kWh
    lowPfLimit: 0.90,    // Flag PF below this value
    graceSeconds: 600    // 10-minute grace period
  },
  demoSpeed: 1,          // 1x real-time or 60x fast demo
  selectedBlockId: "D",
  savedKwh: 0,
  auditLog: [
    "System ready — monitoring 6 blocks (A to F) on simulated 415V/230V LT meters."
  ],
  blocks: [
    {
      id: "A", name: "Block A — Admin", x: 55, y: 70, w: 150, h: 90,
      rooms: [
        { id: "A-101", name: "Principal Office", lights: 12, fans: 4, secondaryKw: 2.2, pf: 0.95, classScheduled: true,  personPresent: 1, status: "normal", graceLeft: 0, reason: "" },
        { id: "A-102", name: "Seminar Hall",     lights: 32, fans: 12, secondaryKw: 1.5, pf: 0.92, classScheduled: false, personPresent: 0, status: "grace",  graceLeft: 420, reason: "No class scheduled (after-hours)" }
      ]
    },
    {
      id: "B", name: "Block B — CSE", x: 245, y: 55, w: 150, h: 90,
      rooms: [
        { id: "B-201", name: "CSE Classroom 1", lights: 16, fans: 8,  secondaryKw: 0.2, pf: 0.94, classScheduled: true,  personPresent: 1, status: "normal", graceLeft: 0, reason: "" },
        { id: "B-202", name: "AI Computer Lab", lights: 24, fans: 10, secondaryKw: 4.5, pf: 0.88, classScheduled: true,  personPresent: 1, status: "normal", graceLeft: 0, reason: "Low Power Factor (< 0.90)" }
      ]
    },
    {
      id: "C", name: "Block C — ECE", x: 435, y: 70, w: 150, h: 90,
      rooms: [
        { id: "C-101", name: "ECE Classroom 2", lights: 16, fans: 8, secondaryKw: 0.0, pf: 0.93, classScheduled: true,  personPresent: 1, status: "normal", graceLeft: 0, reason: "" },
        { id: "C-102", name: "DSP Lab",         lights: 20, fans: 8, secondaryKw: 1.8, pf: 0.91, classScheduled: false, personPresent: 0, status: "off",    graceLeft: 0, reason: "Verified Empty & Switched Off" }
      ]
    },
    {
      id: "D", name: "Block D — EEE", x: 55, y: 195, w: 150, h: 90,
      rooms: [
        { id: "D-101", name: "EEE Lab (Main)",  lights: 100, fans: 40, secondaryKw: 0.0, pf: 0.89, classScheduled: false, personPresent: 0, status: "alert",  graceLeft: 0, reason: "After 17:00: 100 lights + 40 fans ON" },
        { id: "D-102", name: "Machines Lab",    lights: 28,  fans: 12, secondaryKw: 3.1, pf: 0.86, classScheduled: true,  personPresent: 1, status: "normal", graceLeft: 0, reason: "Low Power Factor (< 0.90)" }
      ]
    },
    {
      id: "E", name: "Block E — Mech", x: 245, y: 205, w: 150, h: 90,
      rooms: [
        { id: "E-101", name: "CAD Lab",         lights: 24, fans: 10, secondaryKw: 2.6, pf: 0.92, classScheduled: false, personPresent: 0, status: "alert",  graceLeft: 0, reason: "Empty room running lights & fans" },
        { id: "E-102", name: "Workshop",        lights: 30, fans: 8,  secondaryKw: 1.2, pf: 0.90, classScheduled: true,  personPresent: 1, status: "normal", graceLeft: 0, reason: "" }
      ]
    },
    {
      id: "F", name: "Block F — Civil", x: 435, y: 195, w: 150, h: 90,
      rooms: [
        { id: "F-101", name: "Drawing Hall",    lights: 24, fans: 12, secondaryKw: 0.0, pf: 0.95, classScheduled: true,  personPresent: 1, status: "normal", graceLeft: 0, reason: "" },
        { id: "F-102", name: "Library Reading", lights: 20, fans: 10, secondaryKw: 0.8, pf: 0.94, classScheduled: true,  personPresent: 1, status: "normal", graceLeft: 0, reason: "" }
      ]
    }
  ]
};
