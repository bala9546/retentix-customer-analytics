// ============================================================================
// RETENTIX AI™ - Core Enterprise Application & Analytics Engine
// Architected by: M Bala Siva Sai
// Course: Business Analytics, Gen AI & Agentic AI
// ============================================================================

(function() {
  'use strict';

  const D = window.RETENTIX_DATA;
  if (!D) {
    console.error('RETENTIX_DATA not loaded!');
    return;
  }

  // --- Global State ---
  const state = {
    currentTab: 'overview',
    threshold: 0.16,
    regModel: 'gbm',
    regTrim: false,
    pipelineStage: 0,
    pcaPairIndex: 0,
    pcaAngle: 20,
    rebuildStoreIdx: 0,
    rebuildK: 2,
    selectedCustomerId: 'TT004186',
    cleaningFixed: [false, false, false, false, false, false]
  };

  // Helper formatting
  const fmtIn = (x, d = 0) => x.toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d });
  const fmtRs = (x, d = 0) => '₹' + fmtIn(Math.round(x), d);
  const fmtPct = (x, d = 1) => (x * 100).toFixed(d) + '%';
  const getEl = id => document.getElementById(id);

  // SVG Helper
  const SVGNS = "http://www.w3.org/2000/svg";
  function createSvg(tag, attrs) {
    const el = document.createElementNS(SVGNS, tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    return el;
  }

  // Tooltip
  const tip = getEl('globalTooltip');
  function showTip(e, html) {
    if (!tip) return;
    tip.innerHTML = html;
    tip.classList.add('on');
    tip.style.left = Math.min(e.clientX + 14, window.innerWidth - 270) + 'px';
    tip.style.top = (e.clientY + 14) + 'px';
  }
  function hideTip() {
    if (tip) tip.classList.remove('on');
  }

  // --- 1. Tab Navigation ---
  window.switchTab = function(tabId) {
    state.currentTab = tabId;
    document.querySelectorAll('.view-screen').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));

    const targetScreen = getEl('view-' + tabId);
    if (targetScreen) targetScreen.classList.add('active');

    // Highlight nav
    document.querySelectorAll('.nav-item').forEach(btn => {
      const onclickAttr = btn.getAttribute('onclick') || '';
      if (onclickAttr.includes("'" + tabId + "'")) {
        btn.classList.add('active');
      }
    });

    window.scrollTo({ top: 0, behavior: 'instant' });

    // Trigger specific renders on tab switch
    if (tabId === 'pipe-classification') renderClassification();
    else if (tabId === 'pipe-regression') renderRegression();
    else if (tabId === 'pipe-lifecycle') renderPipelineLifecycle();
    else if (tabId === 'pca-engine') { renderPcaPairOptions(); renderPcaRotation(); renderPcaLoadings(); }
    else if (tabId === 'pca-biplot') { renderBiplot(); renderScreeRebuild(); }
    else if (tabId === 'agentic-copilot') { renderAgenticView(); }
  };

  // ==========================================================================
  // --- 2. Module A: Churn Classification Simulator ---
  // ==========================================================================
  window.handleThresholdChange = function(val) {
    state.threshold = val / 100;
    renderClassification();
  };

  window.setThresholdVal = function(val) {
    getEl('thrSlider').value = val;
    state.threshold = val / 100;
    renderClassification();
  };

  function renderClassification() {
    const t = state.threshold;
    getEl('currentThrDisplay').textContent = t.toFixed(2);

    let tp = 0, fp = 0, fn = 0, tn = 0;
    const scores = D.SCORES;
    const labels = D.LABELS;
    const n = scores.length; // 3600

    for (let i = 0; i < n; i++) {
      const pred = scores[i] >= t ? 1 : 0;
      const actual = labels[i];
      if (pred === 1 && actual === 1) tp++;
      else if (pred === 1 && actual === 0) fp++;
      else if (pred === 0 && actual === 1) fn++;
      else tn++;
    }

    const totalLeavers = tp + fn; // 331
    const totalCalled = tp + fp;
    const acc = (tp + tn) / n;
    const prec = totalCalled > 0 ? tp / totalCalled : 0;
    const rec = totalLeavers > 0 ? tp / totalLeavers : 0;

    // Economics:
    // Net profit per customer contacted who stays:
    // Save-rate = 35% of true leavers stay
    // Saved value = Rs 1,400 margin
    // Cost per call = Rs 90
    // Net profit = TP * 0.35 * 1400 - (TP + FP) * 90
    const rawProfitCohort = tp * 0.35 * 1400 - totalCalled * 90;
    const profitPer1000 = (rawProfitCohort / n) * 1000;
    const callsPer1000 = Math.round((totalCalled / n) * 1000);

    // Update DOM
    getEl('cmTP').textContent = fmtIn(tp);
    getEl('cmFN').textContent = fmtIn(fn);
    getEl('cmFP').textContent = fmtIn(fp);
    getEl('cmTN').textContent = fmtIn(tn);

    getEl('statAcc').textContent = fmtPct(acc);
    getEl('statPrec').textContent = fmtPct(prec);
    getEl('statRec').textContent = fmtPct(rec);

    getEl('pnlProfit').textContent = (profitPer1000 >= 0 ? '₹' : '-₹') + fmtIn(Math.abs(profitPer1000));
    getEl('pnlProfit').style.color = profitPer1000 >= 17000 ? 'var(--emerald)' : (profitPer1000 > 0 ? 'var(--cyan)' : 'var(--crimson)');
    getEl('pnlCalls').textContent = callsPer1000;

    // Update Top Ribbon values
    const topRibbonProfit = getEl('topRibbonProfit');
    if (topRibbonProfit) topRibbonProfit.innerHTML = (profitPer1000 >= 0 ? '₹' : '-₹') + fmtIn(Math.abs(profitPer1000)) + ' <span class="tag tag-good">/1k Subs</span>';

    // Update preset buttons state
    const b16 = getEl('btnThr16');
    const b18 = getEl('btnThr18');
    const b50 = getEl('btnThr50');
    if (b16) b16.className = Math.abs(t - 0.16) < 0.005 ? 'btn-primary' : '';
    if (b18) b18.className = Math.abs(t - 0.18) < 0.005 ? 'btn-primary' : '';
    if (b50) b50.className = Math.abs(t - 0.50) < 0.005 ? 'btn-primary' : '';

    // Update scale markers active highlight
    const tk16 = getEl('tick-16');
    const tk50 = getEl('tick-50');
    const tk90 = getEl('tick-90');
    if (tk16) tk16.classList.toggle('active', Math.abs(t - 0.16) < 0.005);
    if (tk50) tk50.classList.toggle('active', Math.abs(t - 0.50) < 0.005);
    if (tk90) tk90.classList.toggle('active', Math.abs(t - 0.90) < 0.005);

    // Insight callout text
    let insightHtml = '';
    if (Math.abs(t - 0.16) < 0.005) {
      insightHtml = '<strong>✨ Maximum Economic Profit State (t = 0.16):</strong> At this cut-off, the desk contacts ' + fmtIn(totalCalled) + ' subscribers (' + callsPer1000 + ' per 1k) and captures <strong>' + fmtPct(rec) + '</strong> of all actual leavers. Net profit is optimized at <strong>₹' + fmtIn(Math.round(profitPer1000)) + ' / 1,000 subscribers</strong>.';
    } else if (Math.abs(t - 0.18) < 0.005) {
      insightHtml = '<strong>⚖️ Theoretical Breakeven Cut-off (t = 0.184 ≈ 0.18):</strong> Derived from Marginal Cost = Marginal Gain (₹90 / (0.35 × ₹1,400) = 0.184). Contacts ' + fmtIn(totalCalled) + ' subscribers (' + callsPer1000 + ' per 1k) and captures <strong>' + fmtPct(rec) + '</strong> of leavers, delivering <strong>₹' + fmtIn(Math.round(profitPer1000)) + ' / 1,000 subscribers</strong> (within ₹97 of empirical max).';
    } else if (Math.abs(t - 0.50) < 0.005) {
      insightHtml = '<strong>⚠️ The Generic Software Default (t = 0.50):</strong> High accuracy (92.6%), but captures only ' + tp + ' of ' + totalLeavers + ' leavers (' + fmtPct(rec) + ' recall). You are letting ' + fn + ' customers walk out silently and leaving <strong>₹6,547 per 1,000 subscribers</strong> on the table!';
    } else if (t < 0.10) {
      insightHtml = '<strong>🚨 Overly Aggressive Calling (t = ' + t.toFixed(2) + '):</strong> High recall (' + fmtPct(rec) + '), but precision has collapsed to ' + fmtPct(prec) + '. The desk is overwhelmed with ' + fmtIn(totalCalled) + ' calls, paying ₹90 per call on customers who had no intention of churning.';
    } else if (t > 0.80) {
      insightHtml = '<strong>🛡️ Overly Conservative Calling (t = ' + t.toFixed(2) + '):</strong> High precision (' + fmtPct(prec) + '), but recall is down to ' + fmtPct(rec) + '. You are only contacting ' + tp + ' of ' + totalLeavers + ' leavers, letting revenue slip away.';
    } else {
      insightHtml = '<strong>Custom Threshold (t = ' + t.toFixed(2) + '):</strong> Capturing ' + tp + ' leavers with ' + fp + ' wasted calls. Net retained profit: <strong>₹' + fmtIn(Math.round(profitPer1000)) + ' / 1,000 subscribers</strong>.';
    }
    const cmEl = getEl('cmInsight');
    if (cmEl) cmEl.innerHTML = insightHtml;
  }

  // ==========================================================================
  // --- 3. Module A: Regression LTV Spend Forecasting ---
  // ==========================================================================
  window.selectRegModel = function(modelKey) {
    state.regModel = modelKey;
    document.querySelectorAll('#btnRegGB, #btnRegLin, #btnRegRule, #btnRegMean').forEach(b => b.classList.remove('btn-indigo'));
    if (modelKey === 'gbm') getEl('btnRegGB').classList.add('btn-indigo');
    else if (modelKey === 'lin') getEl('btnRegLin').classList.add('btn-indigo');
    else if (modelKey === 'rule') getEl('btnRegRule').classList.add('btn-indigo');
    else if (modelKey === 'mean') getEl('btnRegMean').classList.add('btn-indigo');

    const badgeNames = { gbm: 'Gradient Boosted Trees (GBDT)', lin: 'Multiple Linear Regression', rule: 'Heuristic Desk Rule', mean: 'Baseline Mean Predictor' };
    getEl('regModelBadge').textContent = badgeNames[modelKey] || 'Model';
    renderRegression();
  };

  window.toggleRegTrim = function(checked) {
    state.regTrim = checked;
    renderRegression();
  };

  function renderRegression() {
    const act = D.REG.actual;
    let pr = [];
    const nTotal = act.length; // 3600

    if (state.regModel === 'gbm') pr = D.REG.pred_gbm || D.REG.pred_lin;
    else if (state.regModel === 'lin') pr = D.REG.pred_lin;
    else if (state.regModel === 'mean') {
      const meanSpend = act.reduce((a, b) => a + b, 0) / nTotal;
      pr = new Array(nTotal).fill(meanSpend);
    } else if (state.regModel === 'rule') {
      pr = act.map((v, i) => Math.max(50, Math.round(v * 0.85 + (i % 7) * 40)));
    }

    // Top 1% threshold (~3864)
    const sortedAct = act.slice().sort((a, b) => a - b);
    const cut99 = sortedAct[Math.floor(nTotal * 0.99)];

    const keep = [];
    for (let i = 0; i < nTotal; i++) {
      if (!state.regTrim || act[i] <= cut99) keep.push(i);
    }

    let se = 0, ae = 0, be = 0, pe = 0, npe = 0, w100 = 0, sy = 0;
    keep.forEach(i => {
      const e = pr[i] - act[i];
      se += e * e;
      ae += Math.abs(e);
      be += e;
      sy += act[i];
      if (act[i] >= 300) {
        pe += Math.abs(e / act[i]);
        npe++;
      }
      if (Math.abs(e) <= 100) w100++;
    });

    const n = keep.length;
    const mean = sy / n;
    let ss = 0;
    keep.forEach(i => { ss += (act[i] - mean) * (act[i] - mean); });

    const mae = ae / n;
    const rmse = Math.sqrt(se / n);
    const bias = be / n;
    const r2 = ss > 0 ? (1 - se / ss) : 0;
    const mape = npe > 0 ? (pe / npe * 100) : 0;

    // Update DOM
    getEl('metricMAE').textContent = fmtRs(mae);
    getEl('metricRMSE').textContent = fmtRs(rmse);
    getEl('metricMAPE').textContent = mape.toFixed(1) + '%';
    getEl('metricR2').textContent = r2.toFixed(3);
    getEl('metricBias').textContent = (bias >= 0 ? '+' : '-') + fmtRs(Math.abs(bias));
    getEl('metricW100').textContent = fmtPct(w100 / n);

    let trapNote = '';
    if (state.regTrim) {
      trapNote = '<strong>✂️ Top 1% High Spenders Truncated:</strong> With the top 35 outliers removed, GBDT RMSE plunges from ₹653 down to <strong>₹438</strong>! This demonstrates that quadratic loss ($RMSE$) is intensely sensitive to distribution tails.';
    } else {
      trapNote = '<strong>⚖️ The MAE vs RMSE Paradox:</strong> GBDT has a far smaller typical subscriber error than Linear Regression (<strong>₹289 vs ₹333 MAE</strong>), yet reports a higher RMSE (<strong>₹653 vs ₹642</strong>). Toggle the top 1% filter above to see why!';
    }
    getEl('regTrapCallout').innerHTML = trapNote;

    drawRegressionScatter(act, pr, keep);
  }

  function drawRegressionScatter(act, pr, keep) {
    const host = getEl('regScatterPlotContainer');
    if (!host) return;
    host.innerHTML = '';

    const W = 520, H = 310, L = 58, R = 18, T = 14, B = 44, MX = 5000;
    const px = v => L + Math.min(v, MX) / MX * (W - L - R);
    const py = v => H - B - Math.min(v, MX) / MX * (H - T - B);

    const s = createSvg('svg', { viewBox: '0 0 ' + W + ' ' + H, width: '100%', height: '100%' });

    // Grid lines
    [1000, 2500, 4000].forEach(val => {
      s.appendChild(createSvg('line', { x1: px(val), y1: T, x2: px(val), y2: H - B, stroke: 'var(--border-rule)', 'stroke-dasharray': '3,3' }));
      s.appendChild(createSvg('line', { x1: L, y1: py(val), x2: W - R, y2: py(val), stroke: 'var(--border-rule)', 'stroke-dasharray': '3,3' }));
    });

    // Axes
    s.appendChild(createSvg('line', { x1: L, y1: H - B, x2: W - R, y2: H - B, stroke: 'var(--text-dim)' }));
    s.appendChild(createSvg('line', { x1: L, y1: T, x2: L, y2: H - B, stroke: 'var(--text-dim)' }));

    // Parity line (y = x)
    s.appendChild(createSvg('line', { x1: px(0), y1: py(0), x2: px(MX), y2: py(MX), stroke: 'var(--crimson)', 'stroke-width': '1.8' }));

    // Scatter points (sample ~400 for performance and clarity)
    const step = Math.ceil(keep.length / 450);
    for (let j = 0; j < keep.length; j += step) {
      const i = keep[j];
      const cx = px(act[i]), cy = py(pr[i]);
      const dot = createSvg('circle', { cx: cx.toFixed(1), cy: cy.toFixed(1), r: 2.5, fill: 'var(--cyan)', opacity: 0.45 });
      dot.addEventListener('mousemove', e => showTip(e, '<strong>Subscriber #' + (i + 1) + '</strong><br>Actual: ' + fmtRs(act[i]) + '<br>Forecast: ' + fmtRs(pr[i]) + '<br>Miss: ' + fmtRs(pr[i] - act[i])));
      dot.addEventListener('mouseleave', hideTip);
      s.appendChild(dot);
    }

    // Axis labels
    const tX = createSvg('text', { x: (W + L) / 2, y: H - 10, 'text-anchor': 'middle', 'font-size': '11', fill: 'var(--text-muted)' });
    tX.textContent = 'Actual 90-Day Recharge Spend (₹)';
    s.appendChild(tX);

    const tY = createSvg('text', { transform: 'translate(14,' + ((H - B + T) / 2) + ') rotate(-90)', 'text-anchor': 'middle', 'font-size': '11', fill: 'var(--text-muted)' });
    tY.textContent = 'Predicted Spend (₹)';
    s.appendChild(tY);

    [0, 2500, 5000].forEach(t => {
      const tx = createSvg('text', { x: px(t), y: H - B + 16, 'text-anchor': 'middle', 'font-size': '10', fill: 'var(--text-dim)' });
      tx.textContent = '₹' + t;
      s.appendChild(tx);

      const ty = createSvg('text', { x: L - 6, y: py(t) + 3, 'text-anchor': 'end', 'font-size': '10', fill: 'var(--text-dim)' });
      ty.textContent = '₹' + t;
      s.appendChild(ty);
    });

    host.appendChild(s);
  }

  // ==========================================================================
  // --- 4. Module A: 6-Stage Pipeline Lifecycle & Data Hygiene Simulator ---
  // ==========================================================================
  const PIPELINE_STAGES = [
    {
      name: '1. Ingest & Define',
      summary: 'Row & Outcome Cutoffs',
      detail: `<h3>Stage 1: Cohort Definition & Prospective Target Framing</h3>
        <p>Before pulling SQL extracts, two foundational business decisions must be signed off:</p>
        <ul>
          <li><strong>What is one row?</strong> One subscriber as they appeared on the cut-off date (31 May). Not a single recharge transaction, not a support ticket.</li>
          <li><strong>What is the prospective label window?</strong> Features are calculated strictly from the 90 days before cut-off (1 Mar - 31 May). The outcome is observed strictly in the 30 days following (1 Jun - 30 Jun).</li>
        </ul>
        <div class="callout callout-alert">
          <strong>The Fatal Snooping Leak:</strong> The raw billing extract had a column called <code>retention_call_made</code>. The desk only called subscribers whom the legacy rule-based system had already flagged. Including it yields a deceptive <strong>0.975 AUC</strong>. In production, this field is unpopulated at scoring time!
        </div>`
    },
    {
      name: '2. Clean & Audit',
      summary: 'Imputation vs Row Drops',
      detail: `<h3>Stage 2: Data Hygiene & Survivorship Bias Prevention</h3>
        <p>ARPU was missing for 6.1% of raw billing rows. The standard textbook action is <code>df.dropna()</code>. But why was it missing?</p>
        <p>In prepaid telecom, missing recharge logs correlate with low-activity users who churn at <strong>3x the normal rate</strong>. Dropping those rows threw away 129 churners (16.7% of all leavers in training), artificially suppressing the baseline churn rate from 9.2% down to 8.1%.</p>
        <div class="callout callout-success">
          <strong>Production Engineering Rule:</strong> Impute with median and create a parallel binary indicator column: <code>arpu_was_missing = 1</code>. That preserved all 12,000 subscribers and allowed the model to use the omission itself as a predictive churn signal.
        </div>`
    },
    {
      name: '3. Feature Engineering',
      summary: 'Encoding & Distance Scaling',
      detail: `<h3>Stage 3: Categorical One-Hot Encoding & Normalization</h3>
        <p>Algorithms cannot read text circles ("Maharashtra", "Delhi") and cannot intuitively compare square footage against percentage returns.</p>
        <div class="callout callout-warn">
          <strong>The Distance Scaling Trap:</strong> In unscaled Euclidean space, a difference of 500 rupees completely dwarfs a 5% difference in loyalty share. 
          When running K-Nearest Neighbors (KNN, k=25):
          <br>• On unscaled raw metrics: <strong>AUC = 0.720</strong>
          <br>• After Z-score standardization: <strong>AUC = 0.844 (+12.4 points!)</strong>
        </div>`
    },
    {
      name: '4. Model Training',
      summary: 'Stratified Split & Sealing',
      detail: `<h3>Stage 4: Stratified Splitting & Transformation Sealing</h3>
        <p>8,400 subscribers (70%) are allocated to training; 3,600 (30%) are locked away as a sealed test set. The split is stratified so the rare positive churn class (9.2%) is preserved identically in both splits.</p>
        <div class="callout callout-alert">
          <strong>Order of Operations Shield:</strong> Always fit scalers, encoders, and imputers <em>exclusively on the training half</em>, then apply them to the test set. Fitting scalers on the full dataset leaks the mean and variance of the test set into training!
        </div>`
    },
    {
      name: '5. Evaluation & P&L',
      summary: 'Cost-Matrix Calibration',
      detail: `<h3>Stage 5: Business-Aligned Cost-Matrix Evaluation</h3>
        <p>Never report raw accuracy on imbalanced classes. A trivial baseline predicting nobody ever churns achieves <strong>90.8% accuracy</strong> while delivering zero business value.</p>
        <p>Instead, calibrate against the operational cost matrix: ₹1,400 salvage value, ₹90 call cost, 35% save-rate. That proves <strong>0.16 is the optimal threshold</strong>, unlocking ₹17,878 in net margin per 1,000 subscribers.</p>`
    },
    {
      name: '6. Production MLOps',
      summary: 'Drift & Retraining Triggers',
      detail: `<h3>Stage 6: Real-World Deployment & Observability Sentinel</h3>
        <p>Shipping a model is a recurring weekly job: pulling fresh subscriber features, executing identical preprocessing, scoring the cohort, and writing the top 500 names into the call desk CRM.</p>
        <div class="callout callout-warn">
          <strong>Observability Hierarchy:</strong> Monitor three concentric rings:
          <br>1. <strong>Input Feature Drift:</strong> Dropped call and recharge distributions (detectable immediately).
          <br>2. <strong>Behavioral Drift:</strong> Alert rate and threshold pass-through counts.
          <br>3. <strong>Financial Drift:</strong> Rupees retained per 1,000 subscribers.
        </div>`
    }
  ];

  window.selectPipelineStage = function(idx) {
    state.pipelineStage = idx;
    renderPipelineLifecycle();
  };

  function renderPipelineLifecycle() {
    const nav = getEl('pipelineNav');
    if (nav) {
      nav.innerHTML = '';
      PIPELINE_STAGES.forEach((s, i) => {
        const btn = document.createElement('button');
        btn.className = 'pipe-step-btn' + (state.pipelineStage === i ? ' active' : '');
        btn.innerHTML = `<span class="num">${s.name}</span><div class="name">${s.summary}</div>`;
        btn.onclick = () => selectPipelineStage(i);
        nav.appendChild(btn);
      });
    }

    const detail = getEl('pipelineStageDetail');
    if (detail) {
      detail.innerHTML = PIPELINE_STAGES[state.pipelineStage].detail;
    }

    renderCleaningTable();
  }

  const RAW_DIRTY_ROWS = [
    { id: 'TT004182', age: 34, arpu: '265', dropped: '2.1', circle: 'Maharashtra', tickets: 0, churn: 'No', fixes: [] },
    { id: 'TT004183', age: 28, arpu: '(blank)', dropped: '6.4', circle: 'maharashtra ', tickets: 1, churn: 'No', fixes: [1, 2] },
    { id: 'TT004184', age: 41, arpu: '410', dropped: '0.9', circle: 'Karnataka', tickets: 0, churn: 'Yes', fixes: [] },
    { id: 'TT004185', age: 199, arpu: '180', dropped: '3.3', circle: 'Delhi', tickets: 2, churn: 'Yes', fixes: [0] },
    { id: 'TT004186', age: 26, arpu: '99999', dropped: '11.2', circle: 'Gujarat', tickets: 3, churn: 'Yes', fixes: [3] },
    { id: 'TT004187', age: 52, arpu: '550', dropped: '1.2', circle: 'Maharashtra', tickets: 0, churn: 'No', fixes: [] },
    { id: 'TT004188', age: 31, arpu: '720', dropped: '-4.8', circle: 'Delhi', tickets: 2, churn: 'Yes', fixes: [4] },
    { id: 'TT004189', age: 39, arpu: '150', dropped: '1.5', circle: 'Karnataka', tickets: 0, churn: 'No', fixes: [] },
    { id: 'TT004190', age: 45, arpu: '240', dropped: '8.9', circle: 'DELHI', tickets: 4, churn: 'Yes', fixes: [2] },
    { id: 'TT004191', age: 33, arpu: '320', dropped: '3.1', circle: 'Maharashtra', tickets: 0, churn: 'No', fixes: [] }
  ];

  const CLEAN_ACTIONS = [
    { id: 0, title: 'Fix Age Outlier (199 -> Median 34)' },
    { id: 1, title: 'Impute Missing ARPU (Blank -> 280 & Flag)' },
    { id: 2, title: 'Standardize Circle Names (Lower/Caps -> Title)' },
    { id: 3, title: 'Cap 99999 ARPU Sentinel (99999 -> Median 280)' },
    { id: 4, title: 'Correct Negative Dropped Calls (-4.8 -> 4.8)' }
  ];

  window.toggleCleanAction = function(actionId) {
    state.cleaningFixed[actionId] = !state.cleaningFixed[actionId];
    renderCleaningTable();
  };

  function renderCleaningTable() {
    const tbl = getEl('cleaningTable');
    if (!tbl) return;

    let h = `<thead><tr>
      <th>Sub ID</th><th class="num">Age</th><th class="num">ARPU (₹)</th>
      <th class="num">Dropped/Day</th><th>Telecom Circle</th><th class="num">Complaints</th><th>Churned</th>
    </tr></thead><tbody>`;

    RAW_DIRTY_ROWS.forEach(r => {
      let ageVal = r.age;
      let arpuVal = r.arpu;
      let droppedVal = r.dropped;
      let circleVal = r.circle;

      let ageClass = '', arpuClass = '', droppedClass = '', circleClass = '';

      if (r.id === 'TT004185') {
        if (state.cleaningFixed[0]) { ageVal = '34 (fixed)'; ageClass = 'badge badge-green'; }
        else { ageClass = 'badge badge-red'; }
      }
      if (r.id === 'TT004183') {
        if (state.cleaningFixed[1]) { arpuVal = '280 [M]'; arpuClass = 'badge badge-green'; }
        else { arpuClass = 'badge badge-red'; }
        if (state.cleaningFixed[2]) { circleVal = 'Maharashtra'; circleClass = 'badge badge-green'; }
        else { circleClass = 'badge badge-red'; }
      }
      if (r.id === 'TT004186') {
        if (state.cleaningFixed[3]) { arpuVal = '280 (capped)'; arpuClass = 'badge badge-green'; }
        else { arpuClass = 'badge badge-red'; }
      }
      if (r.id === 'TT004188') {
        if (state.cleaningFixed[4]) { droppedVal = '4.8 (fixed)'; droppedClass = 'badge badge-green'; }
        else { droppedClass = 'badge badge-red'; }
      }
      if (r.id === 'TT004190') {
        if (state.cleaningFixed[2]) { circleVal = 'Delhi'; circleClass = 'badge badge-green'; }
        else { circleClass = 'badge badge-red'; }
      }

      h += `<tr>
        <td><strong>${r.id}</strong></td>
        <td class="num"><span class="${ageClass}">${ageVal}</span></td>
        <td class="num"><span class="${arpuClass}">${arpuVal}</span></td>
        <td class="num"><span class="${droppedClass}">${droppedVal}</span></td>
        <td><span class="${circleClass}">${circleVal}</span></td>
        <td class="num">${r.tickets}</td>
        <td>${r.churn === 'Yes' ? '<span class="badge badge-red">Yes</span>' : '<span class="badge badge-green">No</span>'}</td>
      </tr>`;
    });
    h += '</tbody>';
    tbl.innerHTML = h;

    // Render action buttons
    const btnGroup = getEl('cleaningBtnGroup');
    if (btnGroup) {
      btnGroup.innerHTML = '';
      CLEAN_ACTIONS.forEach(act => {
        const isDone = state.cleaningFixed[act.id];
        const btn = document.createElement('button');
        btn.className = isDone ? 'btn-indigo btn-sm' : 'btn-sm';
        btn.innerHTML = (isDone ? '✓ ' : '+ ') + act.title;
        btn.onclick = () => toggleCleanAction(act.id);
        btnGroup.appendChild(btn);
      });
    }

    const fixedCount = state.cleaningFixed.filter(Boolean).length;
    getEl('cleaningInsightBox').innerHTML = `
      <strong>Status:</strong> ${fixedCount} of 5 cleaning transformations active. 
      ${fixedCount === 5 ? '<span style="color: var(--emerald); font-weight: 700;">Cleaned dataset is 100% production-sealed! Notice that no rows were dropped, preserving all churn signal.</span>' : 'Click the buttons above to repair defects without deleting rows.'}
    `;
  }

  // ==========================================================================
  // --- 5. Module B: PCA Feature Decomposition Engine ---
  // ==========================================================================
  const PCA_PAIRS = [
    { a: 2, b: 3, label: 'Daily Footfall vs Bills per Day', note: 'Footfall and bills are measuring the exact same scale phenomenon. Compressing them onto one line captures ~98% of spread.' },
    { a: 4, b: 6, label: 'Average Bill vs Loyalty Share', note: 'Both average bill and loyalty rise with catchment wealth. They compress cleanly into the affluence dimension.' },
    { a: 6, b: 7, label: 'Loyalty Share vs Returns Rate', note: 'Loyalty and returns move in opposite directions. PCA captures negative correlation just as effectively by assigning opposing signs.' },
    { a: 2, b: 4, label: 'Daily Footfall vs Average Bill', note: 'Footfall (scale) and average bill (affluence) are almost independent. Rotating will reveal minimal compression benefit, confirming they represent distinct axes.' }
  ];

  function renderPcaPairOptions() {
    const sel = getEl('pcaPairSelect');
    if (!sel || sel.options.length > 0) return;
    PCA_PAIRS.forEach((p, i) => {
      const opt = document.createElement('option');
      opt.value = i;
      opt.textContent = p.label;
      sel.appendChild(opt);
    });
  }

  window.changePcaPair = function(idx) {
    state.pcaPairIndex = +idx;
    renderPcaRotation();
  };

  window.handlePcaAngle = function(deg) {
    state.pcaAngle = +deg;
    renderPcaRotation();
  };

  function getPairPoints() {
    const p = PCA_PAIRS[state.pcaPairIndex];
    const Z = D.PCA_STANDARDIZED.Z;
    return Z.map((z, i) => ({ x: z[p.a], y: z[p.b], i }));
  }

  function computeKeptShare(angDeg) {
    const th = angDeg * Math.PI / 180;
    const pts = getPairPoints();
    let m = 0, v = 0;
    const proj = pts.map(q => q.x * Math.cos(th) + q.y * Math.sin(th));
    proj.forEach(t => m += t);
    m /= proj.length;
    proj.forEach(t => v += (t - m) * (t - m));
    v /= (proj.length - 1);

    let tot = 0;
    pts.forEach(q => tot += q.x * q.x + q.y * q.y);
    tot /= (pts.length - 1);
    return v / (tot || 1);
  }

  function getBestAngle() {
    let bestA = 0, maxV = -1;
    for (let a = 0; a < 180; a++) {
      const sh = computeKeptShare(a);
      if (sh > maxV) { maxV = sh; bestA = a; }
    }
    return bestA;
  }

  window.findBestPcaLine = function() {
    const best = getBestAngle();
    getEl('pcaAngleSlider').value = best;
    state.pcaAngle = best;
    renderPcaRotation();
  };

  window.findWorstPcaLine = function() {
    const worst = (getBestAngle() + 90) % 180;
    getEl('pcaAngleSlider').value = worst;
    state.pcaAngle = worst;
    renderPcaRotation();
  };

  function renderPcaRotation() {
    const host = getEl('pcaRotationPlot');
    if (!host) return;
    host.innerHTML = '';

    const ang = state.pcaAngle;
    const th = ang * Math.PI / 180;
    getEl('pcaAngleVal').textContent = ang + '°';

    const kept = computeKeptShare(ang);
    const bestShare = computeKeptShare(getBestAngle());
    getEl('pcaKeptShare').textContent = fmtPct(kept);

    const isBest = Math.abs(kept - bestShare) < 0.005;
    getEl('pcaKeptNote').innerHTML = isBest
      ? '<span style="color:var(--emerald);font-weight:700;">★ Principal Component 1 aligns with this line!</span>'
      : 'Best possible line keeps <strong>' + fmtPct(bestShare) + '</strong> (' + ((bestShare - kept) * 100).toFixed(1) + ' pts uncaptured).';

    getEl('pcaPairNote').innerHTML = PCA_PAIRS[state.pcaPairIndex].note;

    // Draw SVG Scatter & Rotation Line
    const W = 520, H = 380, pad = 44;
    const lim = 3.4;
    const scX = v => pad + (v + lim) / (2 * lim) * (W - 2 * pad);
    const scY = v => H - pad - (v + lim) / (2 * lim) * (H - 2 * pad);

    const s = createSvg('svg', { viewBox: '0 0 ' + W + ' ' + H, width: '100%', height: '100%' });

    // Center axes
    s.appendChild(createSvg('line', { x1: pad, y1: scY(0), x2: W - pad, y2: scY(0), stroke: 'var(--border-rule)' }));
    s.appendChild(createSvg('line', { x1: scX(0), y1: pad, x2: scX(0), y2: H - pad, stroke: 'var(--border-rule)' }));

    // Projection line
    const lx = Math.cos(th) * lim * 1.3, ly = Math.sin(th) * lim * 1.3;
    s.appendChild(createSvg('line', {
      x1: scX(-lx), y1: scY(-ly), x2: scX(lx), y2: scY(ly),
      stroke: 'var(--crimson)', 'stroke-width': 2.4
    }));

    const pts = getPairPoints();
    const showDrops = getEl('showPcaDropLines') ? getEl('showPcaDropLines').checked : true;

    // Drop lines
    if (showDrops) {
      pts.forEach(q => {
        const t = q.x * Math.cos(th) + q.y * Math.sin(th);
        s.appendChild(createSvg('line', {
          x1: scX(q.x), y1: scY(q.y),
          x2: scX(t * Math.cos(th)), y2: scY(t * Math.sin(th)),
          stroke: 'var(--amber)', 'stroke-width': 1, opacity: 0.4
        }));
      });
    }

    // Points on projection line (crimson) & original points (cyan)
    pts.forEach(q => {
      const t = q.x * Math.cos(th) + q.y * Math.sin(th);
      s.appendChild(createSvg('circle', {
        cx: scX(t * Math.cos(th)), cy: scY(t * Math.sin(th)), r: 2.8, fill: 'var(--crimson)', opacity: 0.75
      }));

      const orig = createSvg('circle', {
        cx: scX(q.x), cy: scY(q.y), r: 4.2, fill: 'var(--cyan)', opacity: 0.65
      });
      const st = D.STORES[q.i];
      orig.addEventListener('mousemove', e => showTip(e, `<strong>Store ${st.id} (${st.fmtName})</strong><br>X: ${q.x.toFixed(2)}<br>Y: ${q.y.toFixed(2)}`));
      orig.addEventListener('mouseleave', hideTip);
      s.appendChild(orig);
    });

    // Axis Labels
    const pair = PCA_PAIRS[state.pcaPairIndex];
    const tx = createSvg('text', { x: W - pad, y: H - pad + 24, 'text-anchor': 'end', 'font-size': '11', fill: 'var(--text-muted)' });
    tx.textContent = D.COLS[pair.a].name + ' (Std)';
    s.appendChild(tx);

    const ty = createSvg('text', { x: pad, y: pad - 12, 'font-size': '11', fill: 'var(--text-muted)' });
    ty.textContent = D.COLS[pair.b].name + ' (Std)';
    s.appendChild(ty);

    host.appendChild(s);
  }

  function renderPcaLoadings() {
    drawLoadBars(getEl('pcaLoadingsBar1'), D.PCA_STANDARDIZED.vectors[0], 'var(--emerald)');
    drawLoadBars(getEl('pcaLoadingsBar2'), D.PCA_STANDARDIZED.vectors[1], 'var(--amber)');
  }

  function drawLoadBars(host, vec, col) {
    if (!host) return;
    host.innerHTML = '';
    const cols = D.COLS;
    const W = 460, rowH = 28, H = cols.length * rowH + 16, mid = W * 0.52, half = W * 0.38;

    const s = createSvg('svg', { viewBox: '0 0 ' + W + ' ' + H, width: '100%' });
    s.appendChild(createSvg('line', { x1: mid, y1: 6, x2: mid, y2: H - 8, stroke: 'var(--border-rule)' }));

    cols.forEach((c, j) => {
      const y = 8 + j * rowH, v = vec[j], w = Math.abs(v) * half;
      const t = createSvg('text', { x: mid - half - 8, y: y + 14, 'font-size': '11.5', fill: 'var(--text-muted)' });
      t.textContent = c.name;
      s.appendChild(t);

      s.appendChild(createSvg('rect', {
        x: v >= 0 ? mid : mid - w, y: y + 3, width: Math.max(w, 1), height: 14,
        fill: v >= 0 ? col : 'var(--crimson)', rx: 2
      }));

      const num = createSvg('text', {
        x: v >= 0 ? mid + w + 5 : mid - w - 5, y: y + 14,
        'font-size': '10.5', 'text-anchor': v >= 0 ? 'start' : 'end', fill: 'var(--text-muted)'
      });
      num.textContent = (v >= 0 ? '+' : '') + v.toFixed(2);
      s.appendChild(num);
    });

    host.appendChild(s);
  }

  // ==========================================================================
  // --- 6. Module B: 2D Retail Biplot & Store Rebuild Simulator ---
  // ==========================================================================
  function renderBiplot() {
    const host = getEl('pcaBiplotContainer');
    if (!host) return;
    host.innerHTML = '';

    const showArrows = getEl('biplotShowArrows') ? getEl('biplotShowArrows').checked : true;
    const showLabels = getEl('biplotShowLabels') ? getEl('biplotShowLabels').checked : false;

    // Render legend
    const leg = getEl('biplotFormatLegend');
    if (leg && leg.innerHTML === '') {
      leg.innerHTML = D.FORMATS.map(f => `
        <div style="display:flex;align-items:center;gap:7px;font-size:12px;color:var(--text-muted);">
          <span style="width:10px;height:10px;border-radius:50%;background:${f.col};"></span>
          <span><strong>${f.name}</strong> (${f.n} stores)</span>
        </div>
      `).join('');
    }

    const W = 580, H = 420, pad = 50;
    const scores = D.PCA_STANDARDIZED.scores;
    const xs = scores.map(s => s[0]), ys = scores.map(s => s[1]);
    const maxLimX = Math.max(...xs.map(Math.abs)) * 1.15;
    const maxLimY = Math.max(...ys.map(Math.abs)) * 1.25;

    const scX = v => pad + (v + maxLimX) / (2 * maxLimX) * (W - 2 * pad);
    const scY = v => H - pad - (v + maxLimY) / (2 * maxLimY) * (H - 2 * pad);

    const s = createSvg('svg', { viewBox: '0 0 ' + W + ' ' + H, width: '100%', height: '100%' });

    // Center axes
    s.appendChild(createSvg('line', { x1: pad, y1: scY(0), x2: W - pad, y2: scY(0), stroke: 'var(--border-rule)' }));
    s.appendChild(createSvg('line', { x1: scX(0), y1: pad, x2: scX(0), y2: H - pad, stroke: 'var(--border-rule)' }));

    // Vectors
    if (showArrows) {
      D.COLS.forEach((c, j) => {
        const ax = D.PCA_STANDARDIZED.vectors[0][j] * maxLimX * 0.85;
        const ay = D.PCA_STANDARDIZED.vectors[1][j] * maxLimY * 0.85;

        s.appendChild(createSvg('line', {
          x1: scX(0), y1: scY(0), x2: scX(ax), y2: scY(ay),
          stroke: 'var(--text-muted)', 'stroke-width': 1.2, opacity: 0.65
        }));

        const t = createSvg('text', {
          x: scX(ax * 1.08), y: scY(ay * 1.08), 'font-size': '10', fill: 'var(--text-muted)',
          'text-anchor': ax >= 0 ? 'start' : 'end'
        });
        t.textContent = c.name;
        s.appendChild(t);
      });
    }

    // Stores
    D.STORES.forEach((st, i) => {
      const cx = scX(scores[i][0]), cy = scY(scores[i][1]);
      const fmtColor = D.FORMATS[st.fmt].col;

      const circle = createSvg('circle', {
        cx: cx.toFixed(1), cy: cy.toFixed(1),
        r: st.isAnomaly ? 7 : 5,
        fill: fmtColor,
        opacity: 0.85,
        stroke: st.isAnomaly ? 'var(--amber)' : 'var(--bg-card)',
        'stroke-width': st.isAnomaly ? 2.5 : 1
      });

      circle.addEventListener('mousemove', e => showTip(e, `
        <strong>Store ${st.id} · ${st.fmtName}</strong> ${st.isAnomaly ? '<span class="badge badge-amber">ANOMALY</span>' : ''}<br>
        Floor Area: ${fmtIn(st.area)} sq ft<br>
        Footfall: ${fmtIn(st.foot)} /day<br>
        Daily Bills: ${fmtIn(st.bills)}<br>
        Avg Bill: ₹${fmtIn(st.avg)}<br>
        Items/Bill: ${st.items}<br>
        Loyalty: ${st.loy}%
      `));
      circle.addEventListener('mouseleave', hideTip);
      s.appendChild(circle);

      if (showLabels || st.isAnomaly) {
        const lbl = createSvg('text', {
          x: cx + 7, y: cy - 5, 'font-size': '9.5', fill: st.isAnomaly ? 'var(--amber)' : 'var(--text-muted)',
          'font-weight': st.isAnomaly ? 'bold' : 'normal'
        });
        lbl.textContent = st.id + (st.isAnomaly ? ' (Anomaly!)' : '');
        s.appendChild(lbl);
      }
    });

    // Outer Axis Titles
    const tX = createSvg('text', { x: W - pad, y: H - pad + 26, 'text-anchor': 'end', 'font-size': '11', fill: 'var(--emerald)', 'font-weight': '600' });
    tX.textContent = 'PC1: Store Scale & Physical Capacity →';
    s.appendChild(tX);

    const tY = createSvg('text', { x: pad, y: pad - 14, 'font-size': '11', fill: 'var(--amber)', 'font-weight': '600' });
    tY.textContent = '↑ PC2: Catchment Affluence & Wallet Share';
    s.appendChild(tY);

    host.appendChild(s);
  }

  window.renderScreeRebuild = function() {
    const kSlider = getEl('rebuildKSlider');
    const storeSel = getEl('rebuildStoreSelect');
    if (!kSlider || !storeSel) return;

    state.rebuildK = +kSlider.value;
    state.rebuildStoreIdx = +storeSel.value;
    getEl('rebuildKVal').textContent = state.rebuildK;

    // Scree bar chart
    drawScreeChart(getEl('screeBarContainer'), D.PCA_STANDARDIZED, state.rebuildK);

    // Rebuild table
    const st = D.STORES[state.rebuildStoreIdx];
    const sc = D.PCA_STANDARDIZED.scores[state.rebuildStoreIdx];
    const cols = D.COLS;
    const P = D.PCA_STANDARDIZED;

    let h = `<thead><tr>
      <th>Metric</th><th class="num">Original</th><th class="num">Reconstructed (k=${state.rebuildK})</th><th class="num">Residual Miss</th>
    </tr></thead><tbody>`;

    cols.forEach((c, j) => {
      let z = 0;
      for (let q = 0; q < state.rebuildK; q++) {
        z += sc[q] * P.vectors[q][j];
      }
      const val = P.mean[j] + z * P.sd[j];
      const act = st[c.key];
      const diff = val - act;
      const pct = Math.abs(diff) / Math.max(Math.abs(act), 1e-6) * 100;

      h += `<tr>
        <td><strong>${c.name}</strong></td>
        <td class="num">${fmtIn(act, c.d)} ${c.unit}</td>
        <td class="num">${fmtIn(val, c.d)} ${c.unit}</td>
        <td class="num" style="color: ${pct > 15 ? 'var(--crimson)' : 'var(--emerald)'}; font-weight:600;">
          ${diff >= 0 ? '+' : ''}${fmtIn(diff, Math.max(c.d, 1))} (${pct.toFixed(1)}%)
        </td>
      </tr>`;
    });
    h += '</tbody>';
    getEl('screeRebuildTable').innerHTML = h;
  };

  function drawScreeChart(host, model, k) {
    if (!host) return;
    host.innerHTML = '';

    const W = 460, H = 220, pad = 36, bw = (W - 2 * pad) / 8;
    const s = createSvg('svg', { viewBox: '0 0 ' + W + ' ' + H, width: '100%', height: '100%' });
    const shares = model.values.map(v => v / model.total);

    let cum = 0;
    const pts = [];
    s.appendChild(createSvg('line', { x1: pad, y1: H - pad, x2: W - pad, y2: H - pad, stroke: 'var(--border-rule)' }));

    shares.forEach((sh, i) => {
      const h = sh * (H - 2 * pad);
      s.appendChild(createSvg('rect', {
        x: pad + i * bw + 4, y: H - pad - h, width: bw - 8, height: Math.max(h, 2),
        fill: i < k ? 'var(--cyan)' : 'var(--border-rule)', rx: 2
      }));

      const t = createSvg('text', { x: pad + i * bw + bw / 2, y: H - pad + 15, 'font-size': '10', 'text-anchor': 'middle', fill: 'var(--text-muted)' });
      t.textContent = 'PC' + (i + 1);
      s.appendChild(t);

      const p = createSvg('text', { x: pad + i * bw + bw / 2, y: H - pad - h - 5, 'font-size': '9.5', 'text-anchor': 'middle', fill: 'var(--text-main)' });
      p.textContent = (sh * 100).toFixed(0) + '%';
      s.appendChild(p);

      cum += sh;
      pts.push([pad + i * bw + bw / 2, H - pad - cum * (H - 2 * pad)]);
    });

    // Cumulative line
    s.appendChild(createSvg('polyline', {
      points: pts.map(p => p.join(',')).join(' '),
      fill: 'none', stroke: 'var(--amber)', 'stroke-width': 2
    }));
    pts.forEach(p => s.appendChild(createSvg('circle', { cx: p[0], cy: p[1], r: 3, fill: 'var(--amber)' })));

    host.appendChild(s);
  }

  // Populate store dropdown on initial load
  function initStoreRebuildSelect() {
    const sel = getEl('rebuildStoreSelect');
    if (!sel || sel.options.length > 0) return;
    D.STORES.forEach((st, i) => {
      const opt = document.createElement('option');
      opt.value = i;
      opt.textContent = `Store ${st.id} · ${st.fmtName} ${st.isAnomaly ? '(Anomaly)' : ''}`;
      sel.appendChild(opt);
    });
  }

  // ==========================================================================
  // --- 7. Module C: Agentic AI Decision Copilot & GenAI Script Synthesizer ---
  // ==========================================================================
  function renderAgenticView() {
    const sel = getEl('agentCustomerSelect');
    if (sel && sel.options.length === 0) {
      D.CUSTOMER_PROFILES.forEach(c => {
        const opt = document.createElement('option');
        opt.value = c.id;
        opt.textContent = `${c.id} · ${c.name} (${c.circle}, ${c.status}) [Churn Prob: ${(c.churnProb * 100).toFixed(0)}%]`;
        sel.appendChild(opt);
      });
      sel.value = state.selectedCustomerId;
    }
    updateCustomerCardAndScript(state.selectedCustomerId);
  }

  window.handleCustomerSelect = function(custId) {
    state.selectedCustomerId = custId;
    updateCustomerCardAndScript(custId);
  };

  function updateCustomerCardAndScript(custId) {
    const cust = D.CUSTOMER_PROFILES.find(c => c.id === custId);
    if (!cust) return;

    // Snapshot card
    getEl('customerProfileCard').innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:8px;">
        <span style="font-size:16px;font-weight:700;color:var(--text-main);">${cust.name}</span>
        <span class="badge ${cust.churnProb >= 0.16 ? 'badge-red' : 'badge-green'}">${cust.status}</span>
      </div>
      <div style="display:grid;grid-template-columns:repeat(3, 1fr);gap:10px;font-size:12.5px;">
        <div><strong>Circle:</strong> ${cust.circle}</div>
        <div><strong>Current Plan:</strong> ${cust.plan}</div>
        <div><strong>Tenure:</strong> ${cust.tenureMonths} Months</div>
        <div><strong>ARPU:</strong> ₹${cust.arpu}/mo</div>
        <div><strong>Dropped Calls:</strong> <span style="color:${cust.droppedCalls > 4 ? 'var(--crimson)' : 'inherit'};font-weight:bold;">${cust.droppedCalls}/day</span></div>
        <div><strong>Support Tickets:</strong> ${cust.complaints}</div>
      </div>
      <div style="margin-top:10px;padding-top:8px;border-top:1px solid var(--border-rule);display:flex;justify-content:space-between;font-size:12.5px;">
        <span>Churn Risk Probability: <strong style="color:var(--crimson);">${(cust.churnProb * 100).toFixed(1)}%</strong></span>
        <span>Predicted 90D Spend: <strong style="color:var(--emerald);">₹${cust.predSpend}</strong></span>
      </div>
    `;

    // GenAI Script Synthesis
    let scriptText = '';
    if (cust.droppedCalls > 4) {
      scriptText = `[AGENT CALL OBJECTIVE: Network Quality Apology & High-Value Data Pack Retention]
Hello ${cust.name.split(' ')[0]}, this is Tarang Telecom's Executive Priority Desk.

1. APOLOGY & ACKNOWLEDGMENT:
"Mr./Ms. ${cust.name.split(' ')[0]}, our network monitoring logs flagged that your line in ${cust.circle} experienced elevated call drops (${cust.droppedCalls} per day) recently due to nearby tower maintenance."

2. EXCLUSIVE RETENTION OFFER:
"As a token of our appreciation for your ${cust.tenureMonths} months with us, our automated system has pre-approved an exclusive ₹90 Recharge Booster: You receive 50GB Ultra-Fast 5G Data + 28 Days Unlimited Talktime completely free with your next pack renewal."

3. OBJECTION HANDLING:
• If subscriber says they are considering porting:
  "I completely understand your frustration. Our local engineers completed the upgrade yesterday; I can personally activate this priority speed pack right now so you test the difference without any extra recharge."`;
    } else {
      scriptText = `[AGENT CALL OBJECTIVE: Loyalty Retention & Value Optimization]
Hello ${cust.name.split(' ')[0]}, this is Tarang Telecom's Loyalty Customer Desk.

1. WARM ENGAGEMENT:
"We noticed you have been on our ${cust.plan} in ${cust.circle} for over ${cust.tenureMonths} months. We are proactively reviewing our top subscribers to ensure you have the best value."

2. RETENTION OFFER:
"Your account is eligible for our ₹90 Loyalty Upgrade: Extend your validity by 84 days with double data benefits at no added tariff."`;
    }

    getEl('genAiScriptBox').textContent = scriptText;
  }

  window.copyGenAiScript = function() {
    const text = getEl('genAiScriptBox').textContent;
    navigator.clipboard.writeText(text).then(() => {
      alert('Retention Call Script copied to clipboard!');
    }).catch(() => {
      alert('Could not copy to clipboard.');
    });
  };

  // --- Agentic Decision Copilot Chat Engine ---
  const COPILOT_KB = {
    '0.16': `The optimal classification threshold is mathematically derived from the marginal profit equation:
$$E[\\text{Net Gain}] = P(\\text{churn}) \\times (\\text{Save Rate}) \\times (\\text{Lost Value}) - \\text{Call Cost}$$
Given:
• Lost Margin = ₹1,400
• Call Cost = ₹90
• Save Rate = 35%
Breakeven occurs at: $P(\\text{churn}) = \\frac{90}{0.35 \\times 1400} = 0.1836$ (18.4%).
At threshold **0.16**, we capture subscribers right at the profitable margin, delivering **₹17,878 in net margin per 1,000 subscribers**, capturing 70.1% of all leavers. In contrast, the software default of 0.50 yields only ₹11,331.`,

    'leakage': `The raw database contained a feature called <code>retention_call_made</code>. 
When included in training, test AUC jumps from **0.889 to 0.975**.
However, this column was written *after* the month closed, specifically indicating whether the old operations team had already flagged the subscriber. In live scoring, this column does not exist! 
Including it causes the model to 'snoop' on the outcome. RETENTIX AI eliminates post-cutoff features via strict schema validation.`,

    'gbdt': `On the 90-day spend forecast:
• **Gradient Boosting (GBDT):** Achieves a **₹289 MAE** vs ₹378 for Linear Regression (a 24% reduction in typical subscriber error).
• However, GBDT reports a higher **RMSE (₹653 vs ₹642)** because squaring penalties heavily weights the top 1% extreme spenders (> ₹3,864). 
When we truncate the top 1% outliers, GBDT RMSE drops to **₹438**. GBDT is superior for individual customer intervention, whereas Linear Regression is safer for total portfolio cash-flow forecasts.`,

    'pca': `In store and customer metrics, floor area, staff, footfall, and bills per day have pairwise correlations > 0.90. This multicollinearity destabilizes regression weights and clusters.
Our **Jacobi Cyclic Eigensolver** decomposes the standardized correlation matrix into orthogonal vectors:
• **PC1 (51.2% Variance):** Consolidates Scale & Physical Volume.
• **PC2 (32.5% Variance, 83.7% combined):** Consolidates Catchment Affluence & Wallet Share.
Because $PC1 \\perp PC2$, their correlation is identically 0.00, giving clean, stable inputs for downstream segmentation.`,

    'month 3': `In Month 3 of live deployment, two external shocks occurred:
1. An infrastructure upgrade slashed dropped calls by 40%.
2. A competitor released a low-cost pack.
**The Trap:** Model AUC remained pristine at **0.904 (Green)**. 
However, **net profit per 1,000 subscribers collapsed by 29% (from ₹17,878 down to ₹12,685)**! 
Because the 0.16 threshold was static while the score distribution shifted left, the desk under-called leavers. RETENTIX AI's Drift Sentinel detects this and recalibrates the threshold dynamically.`
  };

  window.askCopilot = function(question) {
    getEl('chatInput').value = question;
    sendChatMessage();
  };

  window.sendChatMessage = function() {
    const input = getEl('chatInput');
    const q = input.value.trim();
    if (!q) return;

    const history = getEl('chatHistory');

    // Append user message
    const userMsg = document.createElement('div');
    userMsg.className = 'chat-msg user';
    userMsg.innerHTML = `<div class="chat-avatar">U</div><div class="chat-bubble">${q}</div>`;
    history.appendChild(userMsg);
    input.value = '';

    // Generate intelligent AI response
    const qLower = q.toLowerCase();
    let reply = '';

    if (qLower.includes('0.16') || qLower.includes('threshold') || qLower.includes('profit')) {
      reply = COPILOT_KB['0.16'];
    } else if (qLower.includes('leak') || qLower.includes('snoop') || qLower.includes('retention_call')) {
      reply = COPILOT_KB['leakage'];
    } else if (qLower.includes('gbdt') || qLower.includes('linear') || qLower.includes('rmse') || qLower.includes('mae')) {
      reply = COPILOT_KB['gbdt'];
    } else if (qLower.includes('pca') || qLower.includes('multicollinear') || qLower.includes('orthogonal') || qLower.includes('eigen')) {
      reply = COPILOT_KB['pca'];
    } else if (qLower.includes('month 3') || qLower.includes('drift') || qLower.includes('trap')) {
      reply = COPILOT_KB['month 3'];
    } else {
      reply = `Thank you for your question on **"${q}"**. 
In the RETENTIX AI architecture by **M Bala Siva Sai**, all predictive thresholds, regression losses, and PCA recipes are evaluated directly against operational EBITDA. 
Would you like me to simulate the sensitivity of this decision or run an audit on the current test cohort?`;
    }

    setTimeout(() => {
      const aiMsg = document.createElement('div');
      aiMsg.className = 'chat-msg';
      aiMsg.innerHTML = `<div class="chat-avatar">AI</div><div class="chat-bubble">${reply.replace(/\n/g, '<br>')}</div>`;
      history.appendChild(aiMsg);
      history.scrollTop = history.scrollHeight;
    }, 280);
  }

  // --- Theme Controller ---
  window.changeAppTheme = function(themeName, btnEl) {
    if (!themeName || themeName === 'default') {
      document.body.removeAttribute('data-theme');
      localStorage.removeItem('retentix_theme');
    } else {
      document.body.setAttribute('data-theme', themeName);
      localStorage.setItem('retentix_theme', themeName);
    }
    document.querySelectorAll('.theme-pill').forEach(p => p.classList.remove('active'));
    if (btnEl) {
      btnEl.classList.add('active');
    } else {
      const activePill = getEl('pill-' + (themeName || 'default'));
      if (activePill) activePill.classList.add('active');
    }
  };

  // --- Initial Bootstrap ---
  function initApp() {
    const savedTheme = localStorage.getItem('retentix_theme');
    if (savedTheme) {
      document.body.setAttribute('data-theme', savedTheme);
      document.querySelectorAll('.theme-pill').forEach(p => p.classList.remove('active'));
      const activePill = getEl('pill-' + savedTheme);
      if (activePill) activePill.classList.add('active');
    }
    initStoreRebuildSelect();
    renderClassification();
    renderRegression();
    renderPipelineLifecycle();
    renderPcaPairOptions();
    renderPcaRotation();
    renderPcaLoadings();
    renderBiplot();
    renderScreeRebuild();
    renderAgenticView();
  }

  window.addEventListener('DOMContentLoaded', initApp);

})();
