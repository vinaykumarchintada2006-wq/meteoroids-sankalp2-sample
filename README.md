# MVGR Energy — Team Meteoroids (SANKALP 2.0)

Offline-ready, mobile-first **HTML + CSS + JavaScript** campus energy simulator & waste alert app. Double-click `index.html` to run (no Node.js, no install, no internet needed!).

## Screens & Features

1. **Campus Tab**
   - Interactive 3D-projected isometric campus (drag to orbit, scroll/pinch to zoom, tap blocks A–F or `TR`)
   - `Open roofs` toggle, `Overview` / `Block` / `Inside` camera presets
   - **Walk Inside** classroom view (spinning ceiling fans, glowing lights, wall ACs, desks/PCs, student detection box)
   - Live **`CAM-MAIN-1` SIM** corner camera PiP (`Person: 1 | Occupied` / `count only · no video saved`)
   - Floating **`+ Student IN`** / **`→ Student OUT`** buttons
   - 2×2 KPI cards (`Campus load`, `Waste now`, `Money lost`, `kg CO2 wasted`)
   - Live **`Campus Load Curve (kW)`** (`Actual` vs `Expected`)

2. **Blocks Tab**
   - Room cards for all 6 blocks (`A–F`, 4 rooms each: `X-101` to `X-401`) with `Walk`, `In`, `Out` actions
   - **Waste Detective · Why was it flagged?** panel with one-tap `Verify`
   - **Transformer (`11 kV / 415 V, 200 kVA`)** live loading bar & temperature

3. **Controls Tab**
   - **Guided Demo · SK-EEE-01 Flow** (5 interactive steps!)
   - Simulation Clock & Speed (`1x`, `5x`, `15x`, `60x`, `Pause`, `Reset`, `Fast grace 4x`)
   - Schedule jumps (`Mon 11:00`, `Mon 17:00`, `Mon 21:00`, `Mon 23:00`, `Tue 03:00`, `Sun 14:00`)
   - Per-block load cycling (`AUTO → FORCED ON → FORCED OFF`)
   - Live 3-phase EEE readout: `kW`, `PF`, `kVA = kW / PF`, `Line current (415 V) = kVA × 1000 / (√3 × 415)`, `kWh`
   - Incident Scenarios (`Night: ACs in Block C`, `Sunday: Lab PCs in B`, `Night: Lights in A`, `Stress test: all ON`, `Random`)
   - `Supervisor fixes everything (verify)` + collapsible `Edit assumptions`

4. **Alerts Tab**
   - Mobile Pop-Up Notifications toggle (in-app toast banners + Web Notification API)
   - Channel toggles (`WhatsApp`, `Telegram`, `Email` — simulated)
   - `Send Test Mobile Pop-Up Alert`
   - Live Blocks list + Alert & Action Log + **CSV Export**
   - Light / **Dark Mode** toggle in header

## Team File Ownership

| Member | Branch | Files |
|---|---|---|
| **Ch. Vinay Kumar** (Leader) | `vinay` | `index.html`, `js/scene.js` |
| **E. Satya Keshmini** | `satya` | `css/style.css`, `js/ui.js` |
| **T. Uday Kiran** | `uday` | `js/data.js`, `js/rules.js` |
| **K. Hemanth** | `hemanth` | `js/demo.js`, `README.md` |
