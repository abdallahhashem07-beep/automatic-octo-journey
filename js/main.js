import { computeMechanics } from './calculations.js';
import { computeStresses } from './stress.js';
import { WrenchViewer3D } from './model.js';
import { renderAllVisuals } from './visualization.js';
import { initControls } from './controls.js';

document.addEventListener('DOMContentLoaded', () => {
  const viewer3D = new WrenchViewer3D('three-container');

  function handleSimulationUpdate(inputs) {
    const mech = computeMechanics(inputs);
    const stress = computeStresses(mech);

    renderAllVisuals(mech, stress);
    viewer3D.updateVisualization(mech, stress);
  }

  initControls(viewer3D, handleSimulationUpdate);
});