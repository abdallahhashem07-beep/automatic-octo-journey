/**
 * Computes 3D Combined Stresses on the Galvanized Steel Pipe:
 * - Axial Normal Stress (sigma_N = N / A)
 * - Resultant Bending Stress (sigma_M = M_res * ro / I)
 * - Torsional Shear Stress (tau_T = T * ro / J)
 * - Resultant Transverse Shear Stress (tau_V = V_res * Q / (I * 2t))
 * - Principal Stresses (sigma_1, sigma_2) & Max Shear Stress (tau_max)
 * - von Mises Stress (sigma_allow) and Factor of Safety: F.S. = sigma_fail / sigma_allow
 */

export function computeStresses(mech) {
  const { mat, geometry, internalLoads } = mech;
  const { ro, areaMm2, I_mm4, J_mm4, Q_na_mm3, wallWidthAtNA, jawBearingAreaMm2 } = geometry;
  const { N, V_resultant, T, M_resultant, R_jaw } = internalLoads;

  // 1. Normal Stresses on Pipe Wall
  const sigma_axial = N / areaMm2;
  const sigma_bending = (M_resultant * ro) / I_mm4;
  const sigma_x_max = sigma_axial + sigma_bending;

  // 2. Shear Stresses on Pipe Wall
  const tau_torsion = (T * ro) / J_mm4;
  const tau_transverse = (V_resultant * Q_na_mm3) / (I_mm4 * wallWidthAtNA);
  const tau_total_NA = tau_torsion + tau_transverse;

  // 3. Jaw Local Bearing / Crushing Stress
  const sigma_crush = R_jaw / jawBearingAreaMm2;

  // 4. Principal Stresses at Critical Outer Bending Fiber (Point A)
  const sigma_avg = sigma_x_max / 2;
  const radius_mohr = Math.sqrt(Math.pow(sigma_x_max / 2, 2) + Math.pow(tau_torsion, 2));
  const sigma_1 = sigma_avg + radius_mohr;
  const sigma_2 = sigma_avg - radius_mohr;
  const tau_max_A = radius_mohr;

  // 5. Equivalent von Mises Stress (sigma_allow)
  const vonMises_A = Math.sqrt(Math.pow(sigma_x_max, 2) + 3 * Math.pow(tau_torsion, 2));
  const vonMises_B = Math.sqrt(3) * tau_total_NA;
  const sigma_allow = Math.max(vonMises_A, vonMises_B);
  const tau_max = Math.max(tau_max_A, tau_total_NA);

  // 6. Factor of Safety: F.S. = sigma_fail / sigma_allow
  const sigma_fail = mat.Sy;
  const factorOfSafety = sigma_fail / Math.max(0.001, sigma_allow);

  return {
    sigma_axial,
    sigma_bending,
    sigma_x_max,
    tau_torsion,
    tau_transverse,
    tau_total_NA,
    sigma_crush,
    sigma_avg,
    radius_mohr,
    sigma_1,
    sigma_2,
    tau_max,
    vonMises_A,
    vonMises_B,
    sigma_fail,
    sigma_allow,
    factorOfSafety
  };
}