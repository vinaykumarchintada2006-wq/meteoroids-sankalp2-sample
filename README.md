# Team Meteoroids — SANKALP 2.0 Sample Starter Kit

Offline-ready, zero-install **HTML + CSS + JavaScript** starter project for practicing GitHub collaboration before **8–9 January 2027** (MVGR × HackerRank 24-Hour Hackathon).

> Just double-click `index.html` to run! No `npm install`, no internet required.

## Team File Ownership (Zero Merge Conflict Rule)

Each member edits **only their own files** on their own branch:

| Member | Branch | Files Owned | Responsibility |
|---|---|---|---|
| **Ch. Vinay Kumar** (Leader) | `vinay` | `index.html`, `js/scene.js` | Layout shell, interactive Block A–F campus map, Git merges |
| **E. Satya Keshmini** | `satya` | `css/style.css`, `js/ui.js` | Dashboard UI, KPI cards, charts, CSV export |
| **T. Uday Kiran** | `uday` | `js/data.js`, `js/rules.js` | Block/room data, tariff/CO₂ assumptions, grace-period & PF rules |
| **K. Hemanth** | `hemanth` | `js/demo.js`, `README.md` | Fast Demo Mode (1×/60×), verification modal, audit log, testing & pitch |

## GitHub Desktop Workflow (Repeat Every 1–2 Hours)

1. Switch to `main` → **Fetch origin** → **Pull origin**
2. Create/switch to your branch (`vinay`, `satya`, `uday`, `hemanth`)
3. Edit your file → Save (`Ctrl + S`)
4. In GitHub Desktop: write short **Summary** → **Commit** → **Push origin**
5. Open **Pull Request** → **Merge pull request** into `main`
6. Everyone pulls latest `main`!

## Features Included (Sample: Campus Energy Monitor)

- **KPI Summary Cards:** Total Load (kW), Estimated Waste (₹/hr & monthly), Power Factor alert (< 0.90), Active Alerts, Saved CO₂
- **Interactive Campus Block Map (Blocks A–F):** Click any block to inspect rooms and status
- **Block-wise Load vs Waste Chart:** Pure Canvas chart (works offline)
- **Rules Engine + 10-Min Grace Period:** Uses a **Fast Demo Mode** (`10 sec = 10 min` at 60× speed)
- **Human-in-the-Loop Verification:** Never cuts power blindly — supervisor marks `Empty`, `Occupied`, `Authorized`, or `Faulty`
- **Editable Assumptions:** Change ₹/unit tariff, CO₂ factor, and PF limit live
- **Audit Log & CSV Report Export:** One-click download for management/judges
