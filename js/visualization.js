/**
 * Renders:
 * - Summary Cards with F.S. = sigma_fail / sigma_allow
 * - Pipe Free-Body Diagram (FBD) without false horizontal compression arrow + Section Cut (a-a) with Shear Vectors (Vy, Vz) & Torque (T)
 * - Separate Side-by-Side Shear Force Diagrams (Vy and Vz)
 * - Separate Side-by-Side Bending Moment Diagrams (Mz and My)
 * - Mohr's Circle
 * - Step-by-Step Governing Equations with Substituted Values & Units
 */

export function renderAllVisuals(mech, stress) {
  updateSummaryCards(mech, stress);
  drawPipeFBD(mech, stress);
  drawShearDiagram(mech);
  drawBendingDiagram(mech);
  drawMohrsCircle(stress);
  renderPipeEquations(mech, stress);
}

function updateSummaryCards(mech, stress) {
  const fosEl = document.getElementById('stat-fos');
  const theoryEl = document.getElementById('stat-theory');
  const cardFos = document.getElementById('card-fos');

  fosEl.textContent = stress.factorOfSafety.toFixed(2);
  theoryEl.textContent = `${mech.mat.name} (Sy = ${stress.sigma_fail} MPa)`;

  cardFos.classList.remove('safe', 'warn', 'danger');
  if (stress.factorOfSafety >= 2.0) cardFos.classList.add('safe');
  else if (stress.factorOfSafety >= 1.2) cardFos.classList.add('warn');
  else cardFos.classList.add('danger');

  document.getElementById('stat-s1').textContent = `${stress.sigma_1.toFixed(2)} / ${stress.sigma_2.toFixed(2)} MPa`;
  document.getElementById('stat-vm').textContent = `von Mises σ': ${stress.sigma_allow.toFixed(2)} MPa`;

  document.getElementById('stat-pipe').textContent = `${stress.tau_max.toFixed(2)} MPa`;
  document.getElementById('stat-pipe-status').textContent =
    `Torsion: ${stress.tau_torsion.toFixed(1)} MPa | Trans: ${stress.tau_transverse.toFixed(1)} MPa`;
}

function drawPipeFBD(mech) {
  const canvas = document.getElementById('fbd-canvas');
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // LEFT SIDE (0 -> 615px): Free-Body Diagram (FBD) in x-y Plane (N = 0, no horizontal compression arrow)
  const wallX = 125;
  const centerY = 220;
  const maxSpanPx = 370;
  const pipeLenPx = Math.max(130, (mech.inputs.pipeSpanMm / 400) * maxSpanPx);
  const gripX = wallX + pipeLenPx;

  // 1. Fixed Wall Support (Point A)
  ctx.fillStyle = '#323844';
  ctx.fillRect(wallX - 24, centerY - 82, 24, 164);
  ctx.strokeStyle = '#6cb6a5';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(wallX, centerY - 82);
  ctx.lineTo(wallX, centerY + 82);
  ctx.stroke();

  // 2. Hollow Pipe Side View
  const outerR = 24 + (mech.geometry.Do / 60) * 18;
  const innerR = Math.max(8, outerR * (mech.geometry.Di / mech.geometry.Do));

  ctx.fillStyle = '#525b6b';
  ctx.fillRect(wallX, centerY - outerR, pipeLenPx + 35, outerR * 2);

  ctx.strokeStyle = '#cbd5e1';
  ctx.setLineDash([7, 5]);
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(wallX, centerY - innerR);
  ctx.lineTo(gripX + 35, centerY - innerR);
  ctx.moveTo(wallX, centerY + innerR);
  ctx.lineTo(gripX + 35, centerY + innerR);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = '#e4e7ec';
  ctx.lineWidth = 2.2;
  ctx.strokeRect(wallX, centerY - outerR, pipeLenPx + 35, outerR * 2);

  // 3. Section Cut Line (a-a) near critical wall section
  const cutX = wallX + Math.min(48, pipeLenPx * 0.25);
  ctx.strokeStyle = '#38bdf8';
  ctx.setLineDash([8, 5]);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cutX, centerY - outerR - 26);
  ctx.lineTo(cutX, centerY + outerR + 26);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('Cut a-a', cutX - 24, centerY - outerR - 32);

  // 4. Normal Steel Wrench Grip Collar
  ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 3;
  ctx.fillRect(gripX - 14, centerY - outerR - 8, 28, (outerR + 8) * 2);
  ctx.strokeRect(gripX - 14, centerY - outerR - 8, 28, (outerR + 8) * 2);

  // 5. Wall Reaction Arrows at Point A (Upward Ry = Vy & Reaction Moment Mz)
  drawArrow(ctx, wallX - 44, centerY + 52, wallX - 44, centerY - 5, '#68b984');
  ctx.fillStyle = '#68b984';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(`Ry=${mech.internalLoads.Vy.toFixed(0)}N`, 10, centerY - 12);

  ctx.strokeStyle = '#68b984';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(wallX - 38, centerY - 48, 18, Math.PI * 0.2, Math.PI * 1.4);
  ctx.stroke();
  drawArrow(ctx, wallX - 42, centerY - 65, wallX - 32, centerY - 66, '#68b984');
  ctx.fillText('Mz', wallX - 74, centerY - 48);

  // Point A Marker
  ctx.fillStyle = '#6cb6a5';
  ctx.beginPath();
  ctx.arc(wallX, centerY, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f0f2f5';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('Pt A', wallX + 8, centerY + 5);

  // 6. Load Action Point B (Vertical Transverse Load Fy = F⊥ + Out-of-Plane Lateral Symbol ⊙ Fz)
  const loadPtY = centerY - outerR - 8;
  ctx.fillStyle = '#e05a5a';
  ctx.beginPath();
  ctx.arc(gripX, loadPtY, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Vertical Transverse Force Arrow Fy = F cos 45° acting downward at Pt B
  const vertArrowLen = 45 + (mech.components.F_perp / 850) * 48;
  drawArrow(ctx, gripX, loadPtY - vertArrowLen, gripX, loadPtY - 6, '#e05a5a');
  ctx.fillStyle = '#e05a5a';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(`Fy = ${mech.components.F_perp.toFixed(1)} N`, gripX - 48, loadPtY - vertArrowLen - 10);

  // Out-of-plane lateral load symbol (⊙ Fz = F sin 45° along +z, NOT axial compression)
  const zSymX = gripX + 34;
  const zSymY = loadPtY - 16;
  ctx.strokeStyle = '#d9a05b';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(zSymX, zSymY, 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#d9a05b';
  ctx.beginPath();
  ctx.arc(zSymX, zSymY, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(`Fz = ${mech.components.F_par.toFixed(1)} N (+z)`, zSymX + 14, zSymY + 5);

  // Span Dimension Line
  ctx.strokeStyle = '#9aa2b1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(wallX, centerY + 82);
  ctx.lineTo(gripX, centerY + 82);
  ctx.moveTo(wallX, centerY + 72);
  ctx.lineTo(wallX, centerY + 92);
  ctx.moveTo(gripX, centerY + 72);
  ctx.lineTo(gripX, centerY + 92);
  ctx.stroke();

  ctx.fillStyle = '#f0f2f5';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(`L_pipe = ${mech.inputs.pipeSpanMm} mm`, (wallX + gripX) / 2 - 65, centerY + 108);

  // DIVIDER LINE
  ctx.strokeStyle = '#323844';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(625, 48);
  ctx.lineTo(625, h - 42);
  ctx.stroke();

  // RIGHT SIDE (630 -> 950px): Section Cut (a-a) Cross-Section with Shear Forces (Vy, Vz) & Torque (T)
  const secCx = 785;
  const secCy = 225;
  const secRo = 64;
  const secRi = Math.max(22, secRo * (mech.geometry.Di / mech.geometry.Do));

  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText('Section Cut a-a (y–z Plane)', 668, 72);

  // Hollow Pipe Cross-Section
  ctx.fillStyle = '#525b6b';
  ctx.beginPath();
  ctx.arc(secCx, secCy, secRo, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e4e7ec';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = '#14171c';
  ctx.beginPath();
  ctx.arc(secCx, secCy, secRi, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Downward Transverse Shear Force Arrow Vy on Section Cut
  drawArrow(ctx, secCx, secCy, secCx, secCy + secRo + 48, '#6cb6a5');
  ctx.fillStyle = '#6cb6a5';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(`Vy = ${mech.internalLoads.Vy.toFixed(1)} N`, secCx - 45, secCy + secRo + 68);

  // Lateral Transverse Shear Force Arrow Vz on Section Cut
  drawArrow(ctx, secCx, secCy, secCx + secRo + 48, secCy, '#d9a05b');
  ctx.fillStyle = '#d9a05b';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(`Vz = ${mech.internalLoads.Vz.toFixed(1)} N`, secCx + secRo + 8, secCy - 10);

  // Torque Arrow T around Section Cut
  ctx.strokeStyle = '#e05a5a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(secCx, secCy, secRo + 14, -Math.PI * 0.80, -Math.PI * 0.25);
  ctx.stroke();
  drawArrow(
    ctx,
    secCx + (secRo + 14) * Math.cos(-0.32 * Math.PI),
    secCy + (secRo + 14) * Math.sin(-0.32 * Math.PI),
    secCx + (secRo + 14) * Math.cos(-0.22 * Math.PI),
    secCy + (secRo + 14) * Math.sin(-0.22 * Math.PI),
    '#e05a5a'
  );
  ctx.fillStyle = '#e05a5a';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(`T = ${(mech.internalLoads.T / 1000).toFixed(1)} N·m`, secCx + 36, secCy - 56);

  // Critical Stress Point H (Top Bending Fiber) & Point K (Neutral Axis)
  ctx.fillStyle = '#e05a5a';
  ctx.beginPath();
  ctx.arc(secCx, secCy - secRo, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f0f2f5';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('Pt H (σ_b + τ_T)', secCx - 85, secCy - secRo - 12);

  // Top & Bottom Summary Captions
  ctx.fillStyle = '#68b984';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(`Reactions (Pt A): N = 0 N,  Vy = ${mech.internalLoads.Vy.toFixed(1)} N,  Vz = ${mech.internalLoads.Vz.toFixed(1)} N,  T = ${(mech.internalLoads.T / 1000).toFixed(2)} N·m,  My = ${(mech.internalLoads.My / 1000).toFixed(2)} N·m,  Mz = ${(mech.internalLoads.Mz / 1000).toFixed(2)} N·m`, 18, 30);

  ctx.fillStyle = '#9aa2b1';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(`Pipe: ${mech.mat.name} (Sy=${mech.mat.Sy} MPa) | Wrench: ${mech.wrenchMat.code} (Sy=${mech.wrenchMat.Sy} MPa) | Do=${mech.geometry.Do}mm, t=${mech.geometry.t}mm`, 18, h - 14);
}

function drawShearDiagram(mech) {
  const canvas = document.getElementById('sfd-canvas');
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Split canvas into two clear side-by-side diagrams: Left = Vy (Vertical), Right = Vz (Lateral)
  const halfW = w / 2;

  // Divider line
  ctx.strokeStyle = '#323844';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(halfW, 18);
  ctx.lineTo(halfW, h - 18);
  ctx.stroke();

  drawSingleShearPlot(ctx, {
    offsetX: 0,
    plotW: halfW,
    plotH: h,
    title: `1. Vertical Shear Diagram Vy(x) = +${mech.internalLoads.Vy.toFixed(1)} N`,
    valN: mech.internalLoads.Vy,
    spanMm: mech.inputs.pipeSpanMm,
    color: '#6cb6a5',
    fill: 'rgba(108, 182, 165, 0.25)'
  });

  drawSingleShearPlot(ctx, {
    offsetX: halfW,
    plotW: halfW,
    plotH: h,
    title: `2. Lateral Shear Diagram Vz(x) = +${mech.internalLoads.Vz.toFixed(1)} N`,
    valN: mech.internalLoads.Vz,
    spanMm: mech.inputs.pipeSpanMm,
    color: '#d9a05b',
    fill: 'rgba(217, 160, 91, 0.25)'
  });
}

function drawSingleShearPlot(ctx, cfg) {
  const { offsetX, plotW, plotH, title, valN, spanMm, color, fill } = cfg;
  const left = offsetX + 115;
  const right = offsetX + plotW - 32;
  const midY = plotH * 0.72;
  const spanW = Math.max(95, (spanMm / 400) * (right - left));
  const endX = left + spanW;

  // Title
  ctx.fillStyle = color;
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText(title, offsetX + 20, 32);

  // Axes
  ctx.strokeStyle = '#626f84';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(left, 52);
  ctx.lineTo(left, plotH - 44);
  ctx.moveTo(left, midY);
  ctx.lineTo(right, midY);
  ctx.stroke();

  // Dynamic bar height (max ~850 N)
  const maxBarH = midY - 68;
  const barH = Math.max(20, (valN / 850) * maxBarH);

  ctx.fillStyle = fill;
  ctx.fillRect(left, midY - barH, spanW, barH);

  ctx.strokeStyle = color;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(left, midY);
  ctx.lineTo(left, midY - barH);
  ctx.lineTo(endX, midY - barH);
  ctx.lineTo(endX, midY);
  ctx.stroke();

  // Value & Axis Labels
  ctx.fillStyle = '#f0f2f5';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(`+${valN.toFixed(1)} N`, offsetX + 14, midY - barH + 6);
  ctx.fillText('0 N', left - 42, midY + 6);
  ctx.fillText('Pt A (x=0)', left - 35, plotH - 14);
  ctx.fillText(`Pt B (${spanMm}mm)`, endX - 48, plotH - 14);
}

function drawBendingDiagram(mech) {
  const canvas = document.getElementById('bmd-canvas');
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Split canvas into two clear side-by-side diagrams: Left = Mz (Vertical Plane), Right = My (Lateral Plane)
  const halfW = w / 2;

  ctx.strokeStyle = '#323844';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(halfW, 18);
  ctx.lineTo(halfW, h - 18);
  ctx.stroke();

  const mzNm = mech.internalLoads.Mz / 1000;
  const myNm = mech.internalLoads.My / 1000;

  drawSingleBendingPlot(ctx, {
    offsetX: 0,
    plotW: halfW,
    plotH: h,
    title: `1. Vertical Bending Mz(x) = -${mzNm.toFixed(2)} N·m`,
    valNm: mzNm,
    spanMm: mech.inputs.pipeSpanMm,
    color: '#e05a5a',
    fill: 'rgba(224, 90, 90, 0.25)'
  });

  drawSingleBendingPlot(ctx, {
    offsetX: halfW,
    plotW: halfW,
    plotH: h,
    title: `2. Lateral Bending My(x) = -${myNm.toFixed(2)} N·m`,
    valNm: myNm,
    spanMm: mech.inputs.pipeSpanMm,
    color: '#6cb6a5',
    fill: 'rgba(108, 182, 165, 0.25)'
  });
}

function drawSingleBendingPlot(ctx, cfg) {
  const { offsetX, plotW, plotH, title, valNm, spanMm, color, fill } = cfg;
  const left = offsetX + 120;
  const right = offsetX + plotW - 32;
  const topY = 66;
  const spanW = Math.max(95, (spanMm / 400) * (right - left));
  const endX = left + spanW;

  // Title
  ctx.fillStyle = color;
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText(title, offsetX + 20, 32);

  // Axes
  ctx.strokeStyle = '#626f84';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(left, 48);
  ctx.lineTo(left, plotH - 44);
  ctx.moveTo(left, topY);
  ctx.lineTo(right, topY);
  ctx.stroke();

  // Dynamic peak depth (max ~340 N*m)
  const maxDepth = plotH - topY - 56;
  const depth = Math.max(22, Math.min(maxDepth, (valNm / 340) * maxDepth));
  const peakY = topY + depth;

  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(left, topY);
  ctx.lineTo(left, peakY);
  ctx.lineTo(endX, topY);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = color;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(left, topY);
  ctx.lineTo(left, peakY);
  ctx.lineTo(endX, topY);
  ctx.stroke();

  // Value & Axis Labels
  ctx.fillStyle = '#f0f2f5';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(`-${valNm.toFixed(1)} N·m`, offsetX + 12, peakY + 6);
  ctx.fillText('0 N·m', endX - 20, topY - 10);
  ctx.fillText('Max @ Pt A', left - 42, plotH - 14);
  ctx.fillText(`Pt B (${spanMm}mm)`, endX - 48, plotH - 14);
}

function drawMohrsCircle(stress) {
  const canvas = document.getElementById('mohr-canvas');
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const cx = w * 0.43;
  const cy = h * 0.54;

  ctx.strokeStyle = '#626f84';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(60, cy);
  ctx.lineTo(w - 60, cy);
  ctx.moveTo(cx, 32);
  ctx.lineTo(cx, h - 32);
  ctx.stroke();

  ctx.fillStyle = '#9aa2b1';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('σ (MPa)', w - 145, cy - 14);
  ctx.fillText('τ (MPa)', cx + 16, 48);

  const maxR = h * 0.37;
  const refMaxStress = 260;
  const scale = maxR / refMaxStress;
  const centerOffset = Math.min(w * 0.22, stress.sigma_avg * scale);
  const rPx = Math.max(28, Math.min(maxR, stress.radius_mohr * scale));

  ctx.strokeStyle = '#6cb6a5';
  ctx.fillStyle = 'rgba(108, 182, 165, 0.16)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx + centerOffset, cy, rPx, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#e05a5a';
  ctx.beginPath();
  ctx.arc(cx + centerOffset + rPx, cy, 7, 0, Math.PI * 2);
  ctx.arc(cx + centerOffset - rPx, cy, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f0f2f5';
  ctx.font = 'bold 19px sans-serif';
  ctx.fillText(`σ1 = ${stress.sigma_1.toFixed(1)} MPa`, cx + centerOffset + rPx + 18, cy + 7);
  ctx.fillText(`σ2 = ${stress.sigma_2.toFixed(1)} MPa`, cx + centerOffset - rPx - 155, cy + 7);
  ctx.fillText(`τmax = ${stress.radius_mohr.toFixed(1)} MPa`, cx + centerOffset - 72, cy - rPx - 16);
}

function drawArrow(ctx, x1, y1, x2, y2, color) {
  const headlen = 12;
  const angle = Math.atan2(y2 - y1, x2 - x1);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - headlen * Math.cos(angle - Math.PI / 6), y2 - headlen * Math.sin(angle - Math.PI / 6));
  ctx.lineTo(x2 - headlen * Math.cos(angle + Math.PI / 6), y2 - headlen * Math.sin(angle + Math.PI / 6));
  ctx.closePath();
  ctx.fill();
}

function renderPipeEquations(mech, stress) {
  const container = document.getElementById('equations-output');
  const { inputs, components, geometry, internalLoads, mat, wrenchMat } = mech;

  const Lw_m = (inputs.loadPosMm / 1000).toFixed(3);
  const Lp_m = (inputs.pipeSpanMm / 1000).toFixed(3);
  const T_Nm = (internalLoads.T / 1000).toFixed(2);
  const My_Nm = (internalLoads.My / 1000).toFixed(2);
  const Mz_Nm = (internalLoads.Mz / 1000).toFixed(2);
  const Mres_Nm = (internalLoads.M_resultant / 1000).toFixed(2);

  container.innerHTML = `
    <div class="eq-step">
      <h4>Step 1: Support Reactions &amp; Section Cut Loads</h4>
      <div>Wrench: <b>${wrenchMat.code}</b> (S<sub>y</sub> = ${wrenchMat.Sy} MPa) | <i>F</i> = ${inputs.forceN} N @ 45°:</div>
      <div class="eq-formula">F<sub>y</sub> = F cos 45° = (${inputs.forceN} N)(0.7071) = <b>${components.F_perp.toFixed(2)} N</b></div>
      <div class="eq-formula">F<sub>z</sub> = F sin 45° = (${inputs.forceN} N)(0.7071) = <b>${components.F_par.toFixed(2)} N</b></div>
      <div class="eq-formula">N = 0 N &nbsp;|&nbsp; V<sub>y</sub> = F<sub>y</sub> = <b>${internalLoads.Vy.toFixed(2)} N</b> &nbsp;|&nbsp; V<sub>z</sub> = F<sub>z</sub> = <b>${internalLoads.Vz.toFixed(2)} N</b></div>
      <div class="eq-formula">T = F<sub>y</sub> · L<sub>wrench</sub> = (${components.F_perp.toFixed(2)} N)(${Lw_m} m) = <b>${T_Nm} N·m</b></div>
      <div class="eq-formula">M<sub>y</sub> = V<sub>z</sub> · L<sub>pipe</sub> = (${internalLoads.Vz.toFixed(2)} N)(${Lp_m} m) = <b>${My_Nm} N·m</b></div>
      <div class="eq-formula">M<sub>z</sub> = V<sub>y</sub> · L<sub>pipe</sub> = (${internalLoads.Vy.toFixed(2)} N)(${Lp_m} m) = <b>${Mz_Nm} N·m</b></div>
      <div class="eq-result">M<sub>res</sub> = √(M<sub>y</sub>² + M<sub>z</sub>²) = √(${My_Nm}² + ${Mz_Nm}²) = ${Mres_Nm} N·m</div>
    </div>

    <div class="eq-step">
      <h4>Step 2: Hollow Pipe Section Properties (${mat.name})</h4>
      <div><i>D</i><sub>o</sub> = ${geometry.Do} mm, <i>t</i> = ${geometry.t} mm, <i>D</i><sub>i</sub> = ${geometry.Di.toFixed(1)} mm:</div>
      <div class="eq-formula">A = (π/4)(D<sub>o</sub>² - D<sub>i</sub>²) = (π/4)(${geometry.Do}² - ${geometry.Di.toFixed(1)}²) = <b>${geometry.areaMm2.toFixed(1)} mm²</b></div>
      <div class="eq-formula">I = (π/64)(D<sub>o</sub>⁴ - D<sub>i</sub>⁴) = (π/64)(${geometry.Do}⁴ - ${geometry.Di.toFixed(1)}⁴) = <b>${geometry.I_mm4.toFixed(0)} mm⁴</b></div>
      <div class="eq-formula">J = 2I = 2(${geometry.I_mm4.toFixed(0)} mm⁴) = <b>${geometry.J_mm4.toFixed(0)} mm⁴</b></div>
      <div class="eq-formula">Q<sub>NA</sub> = (2/3)(r<sub>o</sub>³ - r<sub>i</sub>³) = (2/3)(${geometry.ro.toFixed(1)}³ - ${geometry.ri.toFixed(1)}³) = <b>${geometry.Q_na_mm3.toFixed(1)} mm³</b></div>
    </div>

    <div class="eq-step">
      <h4>Step 3: Normal &amp; Shear Stress Components</h4>
      <div class="eq-formula">σ<sub>N</sub> = N / A = 0 / ${geometry.areaMm2.toFixed(1)} = <b>0.00 MPa</b></div>
      <div class="eq-formula">σ<sub>b</sub> = (M<sub>res</sub> · r<sub>o</sub>) / I = (${internalLoads.M_resultant.toFixed(0)} N·mm)(${geometry.ro.toFixed(1)} mm) / ${geometry.I_mm4.toFixed(0)} mm⁴ = <b>±${stress.sigma_bending.toFixed(2)} MPa</b></div>
      <div class="eq-formula">τ<sub>T</sub> = (T · r<sub>o</sub>) / J = (${internalLoads.T.toFixed(0)} N·mm)(${geometry.ro.toFixed(1)} mm) / ${geometry.J_mm4.toFixed(0)} mm⁴ = <b>${stress.tau_torsion.toFixed(2)} MPa</b></div>
      <div class="eq-formula">τ<sub>V</sub> = (V<sub>res</sub> · Q) / (I · 2t) = (${internalLoads.V_resultant.toFixed(1)} N)(${geometry.Q_na_mm3.toFixed(1)} mm³) / (${geometry.I_mm4.toFixed(0)} · ${geometry.wallWidthAtNA.toFixed(1)}) = <b>${stress.tau_transverse.toFixed(2)} MPa</b></div>
    </div>

    <div class="eq-step">
      <h4>Step 4: Principal Stresses &amp; Distortion Energy (von Mises) Criterion</h4>
      <div>Critical Point H (σ<sub>x</sub> = ${stress.sigma_x_max.toFixed(2)} MPa, τ<sub>xy</sub> = ${stress.tau_torsion.toFixed(2)} MPa):</div>
      <div class="eq-formula">σ<sub>1,2</sub> = (σ<sub>x</sub>/2) ± √[(σ<sub>x</sub>/2)² + τ<sub>xy</sub>²] = (${stress.sigma_x_max.toFixed(2)}/2) ± √[(${stress.sigma_x_max.toFixed(2)}/2)² + ${stress.tau_torsion.toFixed(2)}²]</div>
      <div class="eq-result">σ<sub>1</sub> = ${stress.sigma_1.toFixed(2)} MPa &nbsp;|&nbsp; σ<sub>2</sub> = ${stress.sigma_2.toFixed(2)} MPa &nbsp;|&nbsp; τ<sub>max</sub> = ${stress.tau_max.toFixed(2)} MPa</div>
      <div class="eq-formula">σ<sub>allow</sub> (von Mises σ') = √(σ<sub>x</sub>² + 3τ<sub>xy</sub>²) = √(${stress.sigma_x_max.toFixed(2)}² + 3·${stress.tau_torsion.toFixed(2)}²) = <b>${stress.sigma_allow.toFixed(2)} MPa</b></div>
    </div>

    <div class="eq-step">
      <h4>Step 5: Factor of Safety (${mat.name}, S<sub>y</sub> = ${mat.Sy} MPa)</h4>
      <div class="eq-formula">F.S. = σ<sub>fail</sub> / σ<sub>allow</sub> = ${stress.sigma_fail} MPa / ${stress.sigma_allow.toFixed(2)} MPa</div>
      <div class="eq-result">F.S. = ${stress.factorOfSafety.toFixed(2)} (${stress.factorOfSafety >= 1.5 ? 'SAFE — DUCTILE YIELDING PREVENTED' : 'CRITICAL — INCREASE WALL THICKNESS'})</div>
    </div>
  `;
}