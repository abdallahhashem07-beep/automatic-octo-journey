/**
 * Binds UI sliders, pipe geometry inputs, galvanized steel grade selector,
 * and verification presets.
 */

export function initControls(viewer3D, onInputChange) {
  const elForce = document.getElementById('input-force');
  const elPos = document.getElementById('input-pos');
  const elPipeLen = document.getElementById('input-pipe-len');
  const elPipeThick = document.getElementById('input-pipe-thick');
  const elPipeDo = document.getElementById('input-pipe-do');
  const elMaterial = document.getElementById('select-material');

  const valForce = document.getElementById('val-force');
  const valPos = document.getElementById('val-pos');
  const valPipeLen = document.getElementById('val-pipe-len');
  const valPipeThick = document.getElementById('val-pipe-thick');

  function getInputs() {
    const forceN = parseFloat(elForce.value) || 450;
    const loadPosMm = parseFloat(elPos.value) || 250;
    const pipeSpanMm = parseFloat(elPipeLen.value) || 180;
    const pipeThickMm = parseFloat(elPipeThick.value) || 3.5;
    const pipeDoMm = parseFloat(elPipeDo.value) || 34;
    const materialKey = elMaterial.value;

    valForce.textContent = forceN;
    valPos.textContent = loadPosMm;
    valPipeLen.textContent = pipeSpanMm;
    valPipeThick.textContent = pipeThickMm.toFixed(1);

    return { forceN, loadPosMm, pipeThickMm, pipeDoMm, pipeSpanMm, materialKey };
  }

  function triggerUpdate() {
    onInputChange(getInputs());
  }

  [elForce, elPos, elPipeLen, elPipeThick, elPipeDo, elMaterial].forEach((el) => {
    el.addEventListener('input', triggerUpdate);
  });

  // Verification Presets
  const btnCase1 = document.getElementById('btn-case1');
  const btnCase2 = document.getElementById('btn-case2');
  const btnDesign = document.getElementById('btn-design');
  const presetBtns = [btnCase1, btnCase2, btnDesign];

  function setActivePreset(activeBtn) {
    presetBtns.forEach((b) => b.classList.remove('active'));
    activeBtn.classList.add('active');
  }

  btnCase1.addEventListener('click', () => {
    setActivePreset(btnCase1);
    elForce.value = 450;
    elPos.value = 250;
    elPipeLen.value = 180;
    elPipeThick.value = 3.5;
    elPipeDo.value = 34;
    elMaterial.value = 'galv_a53';
    triggerUpdate();
  });

  btnCase2.addEventListener('click', () => {
    setActivePreset(btnCase2);
    elForce.value = 800;
    elPos.value = 300;
    elPipeLen.value = 220;
    elPipeThick.value = 2.0;
    elPipeDo.value = 34;
    elMaterial.value = 'galv_a53';
    triggerUpdate();
  });

  btnDesign.addEventListener('click', () => {
    setActivePreset(btnDesign);
    elForce.value = 800;
    elPos.value = 300;
    elPipeLen.value = 150;
    elPipeThick.value = 4.5;
    elPipeDo.value = 34;
    elMaterial.value = 'galv_a500';
    triggerUpdate();
  });

  triggerUpdate();
}