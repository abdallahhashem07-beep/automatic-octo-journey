/**
 * Galvanized Steel Pipe 3D Equilibrium & Hollow Circular Cross-Section Mechanics
 * Wrench Material: Normal Carbon Steel (ASTM A36, Sy = 250 MPa, Sut = 400 MPa)
 * Pipe Material: Galvanized Steel (ASTM A53 Gr. B / A500 Gr. B / A53 Sch. 80)
 */

export const WRENCH_MATERIAL = {
  code: 'ASTM A36 Steel',
  name: 'Normal Steel',
  Sy: 250,
  Sut: 400,
  E: 200
};

export const PIPE_MATERIALS = {
  galv_a53: {
    name: 'ASTM A53 Gr. B',
    Sy: 240,  // MPa (Yield Strength sigma_fail)
    Sut: 415, // MPa
    E: 200,   // GPa
    G: 77.2,  // GPa
    color: 0x9aa5b1
  },
  galv_a500: {
    name: 'ASTM A500 Gr. B',
    Sy: 315,
    Sut: 425,
    E: 200,
    G: 77.2,
    color: 0x8c98a4
  },
  galv_hdg: {
    name: 'ASTM A53 Sch. 80',
    Sy: 275,
    Sut: 450,
    E: 200,
    G: 77.2,
    color: 0x7b8794
  }
};

export function computeMechanics(inputs) {
  const {
    forceN,        // F applied at 45 degrees on wrench handle (N)
    loadPosMm,     // L_wrench from pipe centerline to applied load (mm)
    pipeThickMm,   // t_pipe wall thickness (mm)
    pipeDoMm,      // D_o outer diameter of pipe (mm)
    pipeSpanMm,    // L_pipe cantilever span from wrench grip to wall support (mm)
    materialKey
  } = inputs;

  const mat = PIPE_MATERIALS[materialKey] || PIPE_MATERIALS.galv_a53;

  // Hollow Circular Pipe Cross-Section Geometry
  const Do = Math.max(12, pipeDoMm);
  const t = Math.min(pipeThickMm, (Do / 2) - 1);
  const Di = Do - 2 * t;
  const ro = Do / 2;
  const ri = Di / 2;

  const areaMm2 = (Math.PI / 4) * (Math.pow(Do, 2) - Math.pow(Di, 2));
  const I_mm4 = (Math.PI / 64) * (Math.pow(Do, 4) - Math.pow(Di, 4));
  const J_mm4 = (Math.PI / 32) * (Math.pow(Do, 4) - Math.pow(Di, 4));
  const Q_na_mm3 = (2 / 3) * (Math.pow(ro, 3) - Math.pow(ri, 3));
  const wallWidthAtNA = 2 * t;

  // 45-Degree Inclined Force Decomposition
  const thetaDeg = 45;
  const thetaRad = (thetaDeg * Math.PI) / 180;
  const F_perp = forceN * Math.cos(thetaRad);
  const F_par = forceN * Math.sin(thetaRad);

  // All 6 Internal Resultants at Fixed Pipe Wall Support (x = 0)
  const N = 0;
  const Vy = F_perp;
  const Vz = F_par;
  const V_resultant = Math.hypot(Vy, Vz);

  const T = F_perp * loadPosMm;
  const My = Vz * pipeSpanMm;
  const Mz = Vy * pipeSpanMm;
  const M_resultant = Math.hypot(My, Mz);

  // Jaw Clamping Reaction
  const jawWidthMm = 19;
  const jawSpacingMm = 32;
  const R_jaw = T / jawSpacingMm;
  const jawBearingAreaMm2 = jawWidthMm * t;

  return {
    mat,
    wrenchMat: WRENCH_MATERIAL,
    inputs: { forceN, thetaDeg, loadPosMm, pipeThickMm: t, pipeDoMm: Do, pipeSpanMm },
    components: { F_perp, F_par },
    geometry: {
      Do,
      Di,
      ro,
      ri,
      t,
      areaMm2,
      I_mm4,
      J_mm4,
      Q_na_mm3,
      wallWidthAtNA,
      jawWidthMm,
      jawSpacingMm,
      jawBearingAreaMm2
    },
    internalLoads: {
      N,
      Vy,
      Vz,
      V_resultant,
      T,
      My,
      Mz,
      M_resultant,
      R_jaw
    }
  };
}