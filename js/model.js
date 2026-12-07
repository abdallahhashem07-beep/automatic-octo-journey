import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export class WrenchViewer3D {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    this.scene = new THREE.Scene();
    this.wrenchMeshes = [];
    this.pipeMeshes = [];
    this.wrenchBounds = new THREE.Box3();
    this.wrenchCenter = new THREE.Vector3();
    this.wrenchSize = new THREE.Vector3(0.3, 0.05, 0.05);
    this.handleAxis = 'x';
    this.handleSign = 1;
    this.raycaster = new THREE.Raycaster();

    this.initRenderer();
    this.initCameraAndControls();
    this.initStudioLighting();
    this.initForceArrow();
    this.loadModel();
    this.animate();

    window.addEventListener('resize', () => this.onResize());
  }

  initRenderer() {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.container.appendChild(this.renderer.domElement);
  }

  initCameraAndControls() {
    const aspect = this.container.clientWidth / this.container.clientHeight;
    this.camera = new THREE.PerspectiveCamera(42, aspect, 0.01, 100);
    this.camera.position.set(0.32, 0.24, 0.38);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 0.08;
    this.controls.maxDistance = 3.0;
  }

  initStudioLighting() {
    // Broad, even ambient fill so steel surfaces have soft, natural shading
    const hemiLight = new THREE.HemisphereLight(0xf1f5f9, 0x334155, 1.45);
    hemiLight.position.set(0, 1, 0);
    this.scene.add(hemiLight);

    // Diffused key light (lower intensity prevents harsh white glints)
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.15);
    keyLight.position.set(1.8, 2.6, 2.2);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    this.scene.add(keyLight);

    // Soft neutral fill light from opposite angle
    const fillLight = new THREE.DirectionalLight(0xdbeafe, 0.55);
    fillLight.position.set(-2.0, 1.2, -1.5);
    this.scene.add(fillLight);

    const grid = new THREE.GridHelper(1.2, 24, 0x3b4252, 0x252a34);
    grid.position.y = -0.12;
    this.scene.add(grid);
  }

  initForceArrow() {
    this.forceGroup = new THREE.Group();

    const dir = new THREE.Vector3(0, -1, 0);
    const origin = new THREE.Vector3(0, 0.11, 0);
    this.forceArrow = new THREE.ArrowHelper(dir, origin, 0.11, 0xe05a5a, 0.024, 0.014);
    this.forceGroup.add(this.forceArrow);

    const padGeo = new THREE.SphereGeometry(0.0055, 16, 16);
    const padMat = new THREE.MeshBasicMaterial({ color: 0xe05a5a });
    this.contactPad = new THREE.Mesh(padGeo, padMat);
    this.forceGroup.add(this.contactPad);

    this.scene.add(this.forceGroup);
  }

  loadModel() {
    const loader = new GLTFLoader();
    loader.load(
      'model/Pipe_wrench.glb',
      (gltf) => {
        this.modelRoot = gltf.scene;

        const rawBox = new THREE.Box3().setFromObject(this.modelRoot);
        const rawSize = rawBox.getSize(new THREE.Vector3());
        const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z);
        const targetScale = 0.45 / (maxDim || 1);
        this.modelRoot.scale.setScalar(targetScale);

        const scaledBox = new THREE.Box3().setFromObject(this.modelRoot);
        const center = scaledBox.getCenter(new THREE.Vector3());
        this.modelRoot.position.sub(center);
        this.modelRoot.updateMatrixWorld(true);

        const pipeBox = new THREE.Box3();
        this.wrenchBounds.makeEmpty();

        this.modelRoot.traverse((child) => {
          if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
            child.material = child.material.clone();

            const nameLower = (child.name + ' ' + (child.parent?.name || '')).toLowerCase();
            if (nameLower.includes('pipe')) {
              this.pipeMeshes.push(child);
              pipeBox.expandByObject(child);
            } else {
              // Satin/brushed normal steel finish (smooth sheen, no sparkling)
              child.material.color.setHex(0x8a929e);
              if ('metalness' in child.material) child.material.metalness = 0.45;
              if ('roughness' in child.material) child.material.roughness = 0.58;
              if ('envMapIntensity' in child.material) child.material.envMapIntensity = 0.5;
              if ('clearcoat' in child.material) child.material.clearcoat = 0;
              this.wrenchMeshes.push(child);
              this.wrenchBounds.expandByObject(child);
            }
          }
        });

        if (this.wrenchMeshes.length === 0) {
          this.wrenchBounds.setFromObject(this.modelRoot);
        }

        this.wrenchBounds.getCenter(this.wrenchCenter);
        this.wrenchBounds.getSize(this.wrenchSize);

        this.handleAxis = this.wrenchSize.x >= this.wrenchSize.z ? 'x' : 'z';
        const pipeCenter = pipeBox.isEmpty() ? new THREE.Vector3() : pipeBox.getCenter(new THREE.Vector3());
        if (this.handleAxis === 'x') {
          this.handleSign = this.wrenchCenter.x >= pipeCenter.x ? 1 : -1;
        } else {
          this.handleSign = this.wrenchCenter.z >= pipeCenter.z ? 1 : -1;
        }

        this.scene.add(this.modelRoot);
        this.controls.target.set(0, 0, 0);
        this.camera.position.set(0.32, 0.24, 0.38);
        this.controls.update();

        if (this.lastState) {
          this.updateVisualization(this.lastState.mech, this.lastState.stress);
        }
      },
      undefined,
      (err) => {
        console.error('Error loading model/Pipe_wrench.glb:', err);
      }
    );
  }

  updateVisualization(mech, stress) {
    this.lastState = { mech, stress };

    // 1. Snap Force Contact Point onto the Normal Steel Wrench Handle
    const minL = 110;
    const maxL = 320;
    const t = THREE.MathUtils.clamp((mech.inputs.loadPosMm - minL) / (maxL - minL), 0, 1);
    const frac = THREE.MathUtils.lerp(0.32, 0.92, t);

    let targetX = this.wrenchCenter.x;
    let targetZ = this.wrenchCenter.z;

    if (this.handleAxis === 'x') {
      const startX = this.handleSign > 0 ? this.wrenchBounds.min.x : this.wrenchBounds.max.x;
      const endX = this.handleSign > 0 ? this.wrenchBounds.max.x : this.wrenchBounds.min.x;
      targetX = THREE.MathUtils.lerp(startX, endX, frac);
    } else {
      const startZ = this.handleSign > 0 ? this.wrenchBounds.min.z : this.wrenchBounds.max.z;
      const endZ = this.handleSign > 0 ? this.wrenchBounds.max.z : this.wrenchBounds.min.z;
      targetZ = THREE.MathUtils.lerp(startZ, endZ, frac);
    }

    let surfaceY = this.wrenchBounds.max.y;
    if (this.wrenchMeshes.length > 0) {
      this.raycaster.set(
        new THREE.Vector3(targetX, this.wrenchBounds.max.y + 0.2, targetZ),
        new THREE.Vector3(0, -1, 0)
      );
      const hits = this.raycaster.intersectObjects(this.wrenchMeshes, true);
      if (hits.length > 0) {
        surfaceY = hits[0].point.y;
      }
    }

    this.forceGroup.position.set(targetX, surfaceY, targetZ);

    // Tilt the force arrow by 45 degrees in the handle's vertical plane
    const arrowLen = 0.075 + (mech.inputs.forceN / 1200) * 0.11;
    const tiltRad = Math.PI / 4;
    let dir;
    if (this.handleAxis === 'x') {
      dir = new THREE.Vector3(-this.handleSign * Math.sin(tiltRad), -Math.cos(tiltRad), 0).normalize();
    } else {
      dir = new THREE.Vector3(0, -Math.cos(tiltRad), -this.handleSign * Math.sin(tiltRad)).normalize();
    }

    const tailPos = dir.clone().multiplyScalar(-arrowLen);
    this.forceArrow.position.copy(tailPos);
    this.forceArrow.setDirection(dir);
    this.forceArrow.setLength(arrowLen, 0.022, 0.013);

    // 2. Apply Stress Heatmap Tint to the Galvanized Steel Pipe Meshes Only
    const fos = stress.factorOfSafety;
    let pipeTint = new THREE.Color(0x68b984);
    if (fos < 1.2) {
      pipeTint.setHex(0xd96b6b);
    } else if (fos < 2.0) {
      pipeTint.setHex(0xd9a05b);
    }

    this.pipeMeshes.forEach((mesh) => {
      mesh.material.color.setHex(mech.mat.color).lerp(pipeTint, 0.55);
      if ('metalness' in mesh.material) mesh.material.metalness = 0.35;
      if ('roughness' in mesh.material) mesh.material.roughness = 0.62;
    });
  }

  onResize() {
    if (!this.container) return;
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }
}