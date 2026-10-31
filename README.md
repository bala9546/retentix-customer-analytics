# RETENTIX AI
### Customer Retention, LTV Forecasting & Retail Store Analytics Dashboard
**Project Lead:** **M Bala Siva Sai**  
**Specialization:** Business Analytics (AI-Assisted Build)

---

## 🌟 Executive Overview
**RETENTIX AI** is an interactive Decision Intelligence and analytics platform designed to solve customer churn, 90-day cash-flow forecasting, and multi-dimensional retail store complexity using an illustrative 12,000-subscriber dataset.

By unifying **Supervised Dual-Objective Predictive ML (Classification & Gradient Boosted Regression)**, **Unsupervised Dimensionality Reduction (Jacobi Eigensolver PCA)**, and a **Rule-Based Decision Copilot & Call Script Synthesizer**, the platform bridges the gap between raw statistical metrics and P&L EBITDA impact.

---

## 🏗️ Architecture Blueprint

```mermaid
flowchart TD
    subgraph DataLayer["1. Data Ingestion & Hygiene"]
        Raw["Raw Telecom (12k Subs) & Retail Logs"] --> Audit["Data Hygiene Auditor: Median Imputation + Bias Shield"]
        Audit --> Split["Stratified Split (70% Train / 30% Sealed Test)"]
    end

    subgraph AnalyticsEngines["2. Dual-Engine Intelligence Core"]
        Split --> ClassEngine["Supervised Churn Classifier<br>(Cost-Matrix Optimization at t=0.16)"]
        Split --> RegEngine["Supervised 90D LTV Regressor<br>(GBDT vs Linear Regression)"]
        Raw --> PCAEngine["Unsupervised Jacobi PCA<br>(8 Dimensions → 2 Orthogonal Axes: Scale vs Affluence)"]
    end

    subgraph AgenticLayer["3. Decision Support Tools"]
        ClassEngine --> Agent["Retention Desk Queue<br>(Priority Queue by Net Expected Margin)"]
        RegEngine --> Agent
        PCAEngine --> Anomaly["Spatial Anomaly Spotlight (Store S29)"]
        Agent --> GenAI["Template-Based Call Script & Offer Generator"]
        Agent --> Copilot["Decision Copilot<br>(Keyword-Matched Project Q&A)"]
    end

    subgraph Observability["4. MLOps Drift Sentinel"]
        Observ["Month 0 vs Month 3 Shock"] --> Trap["AUC Green Trap Detection (0.904 AUC vs -29% Margin)"]
        Trap --> Recalibrate["Dynamic Threshold Recalibration"]
    end
```

---

## 🚀 Key Technical Highlights & Business Impact

### 1. P&L-Calibrated Decision Thresholding
- **The Core Business Problem:** In prepaid telecommunications, 9.2% of subscribers quietly churn monthly without lodging tickets, risking **₹15.4 Lakh in annual customer margin** across 12,000 subscribers.
- **The Solution:** Rather than relying on standard 0.50 software defaults, RETENTIX AI solves the exact economic inflection point:
  $$\text{Breakeven Cut-off: } P(\text{churn}) = \frac{\text{Call Cost}}{\text{Save Rate} \times \text{Salvage Margin}} = \frac{₹90}{0.35 \times ₹1,400} = 0.184$$
- **Outcome:** Operating at **$t = 0.16$ delivers ₹17,878 in net margin per 1,000 subscribers** (+58% over the 0.50 baseline) and captures **70.1% of all leavers** (232 of 331).

### 2. Dual-Objective Spend Forecasting & Tail Distortion Analysis
- Evaluates 90-day recharge spend using both **Multiple Linear Regression** and **Gradient Boosted Decision Trees (GBDT)**.
- **The Error Paradox:** GBDT reduces typical subscriber error to **₹289 MAE** (vs ₹333 for Linear Regression), but has higher **RMSE (₹653 vs ₹642)** due to quadratic penalties on the top 1% high spenders (> ₹3,864). Truncating extreme outliers lowers GBDT RMSE to **₹438**.

### 3. Native Mathematical Jacobi PCA Eigensolver
- Implemented a pure **Jacobi Cyclic Eigenvalue/Eigenvector solver** in JavaScript to decompose an $8 \times 8$ retail covariance matrix without external libraries.
- Deconstructs 8 collinear columns into two orthogonal dimensions explaining **83.7% of total variance**:
  - **PC1 (51.2% Variance):** Consolidates Scale & Footprint (Area, Staff, Footfall, Bills).
  - **PC2 (32.5% Variance):** Consolidates Basket Affluence & Quality (Average Bill, Items, Loyalty vs Returns).
- Identifies **Store S29**, an anomalous neighbourhood site operating with flagship footprint.

### 4. Rule-Based Decision Copilot & Call Script Synthesizer
- **Retention Queue:** Ranks subscribers by net expected value ($E[\text{Margin}] = P(\text{churn}) \times 0.35 \times ₹1,400 - ₹90 > 0$).
- **Customer Call Script Synthesizer:** Analyzes customer attributes (dropped calls, circle, tenure, tickets) to generate tailored call-center retention scripts and ₹90 retention packages.
- **Strategic Decision Copilot:** Keyword-matched project Q&A assistant explaining complex trade-offs, leakage shields, and economic sensitivities.

### 5. Production Observability & The "AUC Green Trap"
- Simulates Month 3 live traffic after a 5G network upgrade and market tariff shock.
- **The Silent Failure:** While AUC remained pristine at **0.904 (Green)**, operational profit collapsed by **-29%** due to static threshold decay. Demonstrates the need for 3-layer monitoring (Inputs $\rightarrow$ Behavior $\rightarrow$ Revenue).

---

## 💼 Resume-Ready Project Summary
- **Project Title:** RETENTIX AI — Customer Retention & Revenue Analytics Dashboard
- **Role:** Project Lead — Business Problem Framing & Analytics (AI-Assisted Build)
- **Key Bullets:**
  - **Business problem & model:** Framed a prepaid-telecom retention problem for a 12,000-subscriber case study; built a churn classifier (AUC 0.889) and a 90-day spend regression. Checked for data leakage (a post-outcome field inflated AUC to 0.975) and survivorship bias (dropping missing records would have removed 129 churners).
  - **Profit decision:** Derived the breakeven call threshold (0.184) from the retention economics (₹90 call cost, 35% save rate, ₹1,400 margin) and tuned the cut-off from 0.50 to 0.16, raising churner recall from 34% to 70% and net margin by 58% (₹11,331 to ₹17,878 per 1,000 subscribers).
  - **Monitoring:** Analysed post-deployment drift: profit fell 29% while AUC rose (0.889 to 0.904), showing AUC alone is a misleading monitoring metric; recommended periodic threshold recalibration.
  - **Dashboard & AI use:** Directed AI tools with prompts, raw data and my own problem framing to build a 9-module interactive dashboard (HTML/JavaScript) with PCA on 60 stores (8 metrics to 2, 83.7% variance, outlier store S29), a rule-based Q&A assistant for project doubts, and a template-based customer call-script generator.

---

## 🛠️ Local Testing & Deployment

### Running Locally
To test the platform locally on your machine:
```bash
# Option A: Run with the built-in Python server
python3 server.py

# Option B: Run via standard Python HTTP server
python3 -m http.server 8000
```
Open your browser at `http://localhost:8000` (or `http://localhost:8000/index.html`).

---

### Deploying to Render (Free & Instant)

#### Method 1: Render Static Site (Recommended — 100% Free, Zero Config, Never Sleeps)
1. Push this repository to GitHub or GitLab.
2. In the [Render Dashboard](https://dashboard.render.com/):
   - Click **New +** $\rightarrow$ **Static Site**.
   - Connect your repository.
   - Set **Publish directory** to `.` (root directory).
   - Click **Create Static Site**.
3. Render will deploy your application in under 30 seconds with a free `.onrender.com` SSL URL!

#### Method 2: Render Web Service (Python)
1. Connect your repo in Render.
2. Choose **Web Service**.
3. Set **Runtime** to `Python 3`.
4. Set **Build Command** to empty (or leave default).
5. Set **Start Command** to `python3 server.py`.
6. Click **Deploy**.

---

## 📄 License & Attribution
Developed by **M Bala Siva Sai** for the **Business Analytics** Program. Open for demonstration, academic review, and enterprise showcase.
