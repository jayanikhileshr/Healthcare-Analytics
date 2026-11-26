# 🏥 Healthcare Analytics Decision Brief

> **Privacy-aware analytical briefing and interactive executive dashboard combining patient, pharmacy, and safety datasets for healthcare leadership.**

---

## 🔗 Quick Submission Links
* **📊 Live Supporting Dashboard:** `[Insert Live App URL here (e.g., Vercel / Netlify / GitHub Pages)]`
* **📄 Executive Decision Brief (PDF):** [`./deliverables/Healthcare_Analytics_Decision_Brief.pdf`](./deliverables/Healthcare_Analytics_Decision_Brief.pdf)
* **🎥 3-Minute Presentation Walkthrough:** `[Insert Loom / YouTube Unlisted / Drive Video Link here]`

---

## 🎯 Operational Question & Objective
* **Objective:** Communicate cross-domain healthcare data findings ethically, clearly, and with appropriate clinical and statistical limitations.
* **Operational Question:** *How do medication adherence patterns and discharge workflows impact 30-day hospital readmissions and adverse safety events across clinical departments?*
* **Success Measures (KPIs):**
  * **30-Day Readmission Rate (%)** segmented by risk tier and care unit
  * **Pharmacy Fill & Adherence Rate (%)** across high-priority medication classes
  * **Adverse Safety Event Rate (per 1,000 patient-days)**
  * **High-Risk Cohort Identification** for targeted post-discharge follow-up

---

## 📂 Repository Structure

```text
├── deliverables/
│   ├── Healthcare_Analytics_Decision_Brief.pdf   # Final exported Executive PDF report
│   └── Governance_Checklist.md                   # Completed task & privacy verification checklist
├── data/
│   └── synthetic_healthcare_records.csv          # De-identified synthetic input dataset
├── src/
│   ├── components/                               # KPI cards, cross-domain charts, governance panel
│   ├── utils/                                    # CSV parser, aggregation & small-cell suppression logic
│   └── App.jsx                                   # Main dashboard, Presenter Mode & PDF print layout
├── index.html
├── package.json
└── README.md
