import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

export class ArchaeologyViewer {
  constructor({ canvasWrap, hotspotLayer = null, initialAutoSpin = true, onHotspotSelect, onHotspotHover, onNewHotspotPicked, onMeasureUpdate, onModelLoaded, onAutoSpinChange, onCameraOrbit }) {
    this.canvasWrap = canvasWrap;
    this.hotspotLayer = hotspotLayer;
    this._disposed = false;
    this._rafId = null;
    this._loadToken = 0;
    this._isUserOrbiting = false;
    this._lastUserInteractMs = 0;
    this._suppressOrbitSync = false;
    this._defaultSpherical = new THREE.Spherical(2, Math.PI / 3, 0);
    this.onHotspotSelect = onHotspotSelect;
    this.onHotspotHover = onHotspotHover;
    this.onNewHotspotPicked = onNewHotspotPicked;
    this.onMeasureUpdate = onMeasureUpdate;
    this.onModelLoaded = onModelLoaded;
    this.onAutoSpinChange = onAutoSpinChange;
    this.onCameraOrbit = onCameraOrbit;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.005, 500);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    const isMobile = window.matchMedia && window.matchMedia("(max-width: 820px)").matches;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05 * 1.3;
    this.renderer.domElement.style.touchAction = "none";
    this.canvasWrap.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.enablePan = true;
    this.controls.panSpeed = 1.25;
    this.controls.enableZoom = true;
    this.controls.screenSpacePanning = true;
    this.panMode = false;

    this.loader = new GLTFLoader();
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();

    // Lighting rig
    this.ambientLight = new THREE.AmbientLight(0xfff6ea, 0.65);
    this.hemiLight = new THREE.HemisphereLight(0xfff8ee, 0x7c6a56, 0.55);
    this.keyLight = new THREE.DirectionalLight(0xfff5e6, 1.55);
    this.fillLight = new THREE.DirectionalLight(0xe5ecf5, 0.55);
    this.rimLight = new THREE.DirectionalLight(0xf6dfc2, 0.45);
    this.bottomLight = new THREE.DirectionalLight(0xfffaf2, 0.0);
    this.scene.add(this.ambientLight, this.hemiLight, this.keyLight, this.fillLight, this.rimLight, this.bottomLight);

    // State
    this.currentSpecimen = null;
    this.modelGroup = null;
    this.modelMeshes = [];
    this.originalMaterials = new Map();
    this.overlayMeshes = [];
    this.clayMaterial = new THREE.MeshStandardMaterial({
      color: 0xcab69c,
      roughness: 0.78,
      metalness: 0.04
    });
    this.wireMaterial = new THREE.MeshBasicMaterial({
      color: 0x3b2f24,
      wireframe: true
    });
    this.overlayWireMaterial = new THREE.MeshBasicMaterial({
      color: 0x2a2118,
      wireframe: true,
      transparent: true,
      opacity: 0.28
    });

    this.rulerGroup = new THREE.Group();
    this.scene.add(this.rulerGroup);
    this.rulerVisible = false;

    this.measureGroup = new THREE.Group();
    this.scene.add(this.measureGroup);
    this.measurePoints = [];

    this.hotspots = [];
    this.hotspotsVisible = false;
    this.activeHotspotId = null;

    this.surfaceMode = "textured";
    this.lightPreset = "all-lit";
    this.lastDirectionalPreset = "studio";
    this.allLit = true;
    this.lightAzimuthDeg = 40;
    this.brightness = 1.3;
    this.autoBrightnessEnabled = true;
    this.optimalBrightness = 1.3;
    this.groundLock = false;
    this.minGroundY = 0;
    this.lightDistance = 3;
    this.modelRadius = 1;
    this.defaultCamPos = new THREE.Vector3(0, 0.5, 2);
    this.defaultTarget = new THREE.Vector3(0, 0, 0);

    // Interaction modes: 'orbit' | 'measure' | 'add-hotspot'
    this.interactionMode = "orbit";

    // Turntable auto-rotate (ON by default for museum showcase; optional for Compare view)
    this.autoSpin = Boolean(initialAutoSpin);
    this.controls.autoRotate = this.autoSpin;
    this.controls.autoRotateSpeed = 1.6;

    // Smooth camera animation
    this.anim = null;

    this._bindEvents();
    this.resize();
    this._animate();
  }

  _bindEvents() {
    this._resizeObs = new ResizeObserver(() => this.resize());
    this._resizeObs.observe(this.canvasWrap);

    let downX = 0;
    let downY = 0;
    let lastTapTime = 0;
    let lastTapX = 0;
    let lastTapY = 0;

    this.renderer.domElement.addEventListener("pointerdown", (e) => {
      downX = e.clientX;
      downY = e.clientY;
    });

    this.renderer.domElement.addEventListener("pointerup", (e) => {
      const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (moved > 6) return; // Was a drag/orbit, not a click

      if (this.interactionMode === "orbit") {
        // Double-click / double-tap any edge of the 3D model to smoothly re-center focus there
        const now = performance.now();
        const isDoubleTap =
          now - lastTapTime < 340 &&
          Math.hypot(e.clientX - lastTapX, e.clientY - lastTapY) < 28;
        lastTapTime = now;
        lastTapX = e.clientX;
        lastTapY = e.clientY;
        if (isDoubleTap) {
          const hit = this._raycastModel(e);
          if (hit) {
            this.focusPoint(hit.point);
          }
          lastTapTime = 0;
        }
        return;
      }

      const hit = this._raycastModel(e);
      if (!hit) return;

      if (this.interactionMode === "measure") {
        this._handleMeasureClick(hit.point);
      } else if (this.interactionMode === "add-hotspot") {
        const normal = hit.face ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld).normalize() : new THREE.Vector3(0, 0, 1);
        const camOffset = normal.multiplyScalar(this.modelRadius * 1.35);
        this.onNewHotspotPicked?.({
          position: [hit.point.x, hit.point.y, hit.point.z],
          cameraOffset: [camOffset.x, camOffset.y, camOffset.z]
        });
      }
    });

    // Cancel camera fly-to and pause turntable auto-spin if user interacts manually
    this.controls.addEventListener("start", () => {
      this._isUserOrbiting = true;
      this._lastUserInteractMs = performance.now();
      this.anim = null;
      if (this.autoSpin) {
        this.setAutoSpin(false);
        this.onAutoSpinChange?.(false);
      }
    });

    this.controls.addEventListener("end", () => {
      this._isUserOrbiting = false;
      this._lastUserInteractMs = performance.now();
    });

    this.renderer.domElement.addEventListener("wheel", () => {
      this._lastUserInteractMs = performance.now();
    }, { passive: true });

    // Prevent archaeological site / feature models from panning or dipping underground
    this.controls.addEventListener("change", () => {
      this._enforceGroundLock();
      const recentlyInteracted = this._isUserOrbiting || (performance.now() - this._lastUserInteractMs < 900);
      if (recentlyInteracted && !this._suppressOrbitSync && this.onCameraOrbit) {
        const cur = new THREE.Spherical().setFromVector3(
          this.camera.position.clone().sub(this.controls.target)
        );
        const baseR = Math.max(this._defaultSpherical.radius, 1e-4);
        this.onCameraOrbit({
          dTheta: cur.theta - this._defaultSpherical.theta,
          dPhi: cur.phi - this._defaultSpherical.phi,
          zoomRatio: cur.radius / baseR
        });
      }
    });
  }

  _enforceGroundLock() {
    if (!this.groundLock) return;
    const minCamY = this.minGroundY + this.modelRadius * 0.08;
    if (this.controls.target.y < this.minGroundY) {
      this.controls.target.y = this.minGroundY;
    }
    if (this.camera.position.y < minCamY) {
      this.camera.position.y = minCamY;
    }
  }

  _computeOptimalBrightness() {
    // 1. Primary: measure actual rendered 3D model luminance at neutral 1.0x exposure
    // (captures PBR roughness, metalness, vertex colors, and textures accurately!)
    try {
      const prevExposure = this.renderer.toneMappingExposure;
      const prevRulerVis = this.rulerGroup.visible;
      this.rulerGroup.visible = false;
      this.renderer.toneMappingExposure = 1.05;
      this.renderer.render(this.scene, this.camera);

      const sampleCanvas = document.createElement("canvas");
      sampleCanvas.width = 64;
      sampleCanvas.height = 64;
      const ctx = sampleCanvas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(this.renderer.domElement, 0, 0, 64, 64);
      const pixels = ctx.getImageData(0, 0, 64, 64).data;

      this.rulerGroup.visible = prevRulerVis;
      this.renderer.toneMappingExposure = prevExposure;

      let lumSum = 0;
      let count = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        // Only sample opaque pixels belonging to the 3D model (skip transparent backdrop)
        if (pixels[i + 3] < 200) continue;
        const r = pixels[i] / 255;
        const g = pixels[i + 1] / 255;
        const b = pixels[i + 2] / 255;
        const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        lumSum += l;
        count++;
      }

      if (count >= 16) {
        const avgRenderedLum = Math.max(0.08, Math.min(0.85, lumSum / count));
        // Target crisp museum viewing brightness (~0.48 mean rendered luminance on screen)
        const ratio = Math.pow(0.48 / avgRenderedLum, 0.72);
        const clamped = Math.max(0.95, Math.min(2.05, ratio));
        return Math.round(clamped * 20) / 20;
      }
    } catch {
      // Fallback below if canvas readback unavailable
    }

    return 1.35;
  }

  _raycastModel(event) {
    if (!this.modelMeshes.length) return null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.modelMeshes, false);
    return hits.length > 0 ? hits[0] : null;
  }

  resize() {
    const w = this.canvasWrap.clientWidth || 640;
    const h = this.canvasWrap.clientHeight || 520;
    if (w === this._lastW && h === this._lastH) return;
    this._lastW = w;
    this._lastH = h;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  loadSpecimen(specimen, customHotspots = []) {
    const loadToken = ++this._loadToken;
    this.currentSpecimen = specimen;
    this.clearMeasure();
    this._clearCurrentModel();

    return new Promise((resolve, reject) => {
      this.loader.load(
        specimen.modelPath,
        (gltf) => {
          if (loadToken !== this._loadToken || this._disposed) {
            return;
          }
          this._clearCurrentModel();
          const root = gltf.scene;

          // Compute bounding box & center precisely at origin
          const rawBox = new THREE.Box3().setFromObject(root);
          const center = rawBox.getCenter(new THREE.Vector3());
          root.position.sub(center);
          root.updateMatrixWorld(true);

          const box = new THREE.Box3().setFromObject(root);
          const size = box.getSize(new THREE.Vector3());
          const sphere = box.getBoundingSphere(new THREE.Sphere());
          this.modelRadius = Math.max(sphere.radius, 0.05);
          this.lightDistance = this.modelRadius * 4.2;

          // Collect meshes & store original materials
          this.modelMeshes = [];
          this.originalMaterials.clear();
          root.traverse((child) => {
            if (child.isMesh) {
              this.modelMeshes.push(child);
              this.originalMaterials.set(child, child.material);
              if (child.material && !Array.isArray(child.material)) {
                child.material.side = THREE.DoubleSide;
              }
            }
          });

          this.modelGroup = root;
          this.scene.add(this.modelGroup);

          // Camera framing
          const fovRad = THREE.MathUtils.degToRad(this.camera.fov);
          const fitDist = (this.modelRadius / Math.sin(fovRad / 2)) * 1.18;
          this.camera.near = Math.max(this.modelRadius * 0.005, 0.002);
          this.camera.far = Math.max(this.modelRadius * 60, 100);
          this.camera.updateProjectionMatrix();

          // Default camera view — aligned 1:1 with each specimen's broadest clearest thumbnail angle
          if (Array.isArray(specimen.defaultCameraDir) && specimen.defaultCameraDir.length === 3) {
            const [dx, dy, dz] = specimen.defaultCameraDir;
            const camDir = new THREE.Vector3(dx, dy, dz).normalize();
            const distScale = typeof specimen.cameraDistScale === "number" ? specimen.cameraDistScale : 1.0;
            this.defaultCamPos.copy(camDir).multiplyScalar(fitDist * distScale);
          } else if (specimen.unit === "m") {
            this.defaultCamPos.set(fitDist * 0.45, fitDist * 0.72, fitDist * 0.65);
          } else if (size.z > size.x && size.z >= size.y) {
            // Longest along Z (e.g. horizontal femur) — view from broad side
            this.defaultCamPos.set(fitDist * 0.88, fitDist * 0.36, fitDist * 0.38);
          } else {
            this.defaultCamPos.set(fitDist * 0.35, fitDist * 0.22, fitDist * 0.92);
          }
          this.defaultTarget.set(0, 0, 0);
          this._defaultSpherical = new THREE.Spherical().setFromVector3(
            this.defaultCamPos.clone().sub(this.defaultTarget)
          );
          this.camera.position.copy(this.defaultCamPos);
          this.controls.target.copy(this.defaultTarget);
          this.controls.minDistance = this.modelRadius * 0.14;
          this.controls.maxDistance = this.modelRadius * 8.0;

          // Restrict underground orbit & use horizontal ground-plane panning for Archaeological Features/Sites
          this.groundLock =
            specimen.categorySlug === "features" ||
            specimen.unit === "m" ||
            Boolean(specimen.preventUnderground);
          if (this.groundLock) {
            this.controls.maxPolarAngle = Math.PI * 0.44;
            this.controls.minPolarAngle = 0.05;
            this.controls.screenSpacePanning = false;
            this.minGroundY = box.min.y + size.y * 0.08;
          } else {
            this.controls.maxPolarAngle = Math.PI;
            this.controls.minPolarAngle = 0;
            this.controls.screenSpacePanning = true;
            this.minGroundY = -Infinity;
          }
          this._enforceGroundLock();
          this.controls.update();

          // Build calibrated 3D ruler aligned cleanly with the specimen's default camera side
          this._buildScaleRuler(box, size, specimen.unit, this.defaultCamPos);

          // Apply current surface & lighting modes + auto-calibrate optimal brightness
          this.setSurfaceMode(this.surfaceMode);
          this.setLightingPreset(this.lightPreset, this.lightAzimuthDeg);
          this.optimalBrightness = this._computeOptimalBrightness();
          if (this.autoBrightnessEnabled) {
            this.setBrightness(this.optimalBrightness);
          }

          // Resolve annotation 3D surface positions
          this._resolveHotspots(specimen.hotspots, customHotspots);

          this.onModelLoaded?.({
            size,
            unit: specimen.unit,
            autoBrightness: this.optimalBrightness
          });
          resolve({ size, autoBrightness: this.optimalBrightness });
        },
        undefined,
        (err) => {
          console.error("GLB load error:", err);
          reject(err);
        }
      );
    });
  }

  _clearCurrentModel() {
    this.anim = null;
    if (this.modelGroup) {
      this.scene.remove(this.modelGroup);
      this.modelGroup.traverse((child) => {
        if (child.isMesh) {
          child.geometry?.dispose();
        }
      });
      this.modelGroup = null;
    }
    this.overlayMeshes.forEach((m) => m.parent?.remove(m));
    this.overlayMeshes = [];
    this.modelMeshes = [];
    this.originalMaterials.clear();
    this.hotspots = [];
    if (this.hotspotLayer) this.hotspotLayer.innerHTML = "";
  }

  _buildScaleRuler(box, size, unit, camPos = null) {
    // Clear previous ruler meshes
    while (this.rulerGroup.children.length > 0) {
      const child = this.rulerGroup.children[0];
      child.geometry?.dispose();
      child.material?.map?.dispose();
      child.material?.dispose();
      this.rulerGroup.remove(child);
    }

    const isMeters = unit === "m";
    const maxSpan = Math.max(size.x, size.y, size.z);
    const longestAxis =
      size.x >= size.y && size.x >= size.z ? "x" : size.z >= size.y ? "z" : "y";

    // Choose clean rounded ruler length covering 100% of the longest side
    const pickLength = (span) => {
      if (isMeters) {
        const candidates = [1, 2, 5, 8, 10, 12, 15, 20];
        return candidates.find((c) => c >= span) || Math.ceil(span);
      } else {
        const candidates = [0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.8, 1.0];
        return candidates.find((c) => c >= span) || Math.ceil(span * 10) / 10;
      }
    };

    const rulerLen = pickLength(maxSpan);
    const barThickness = Math.max(rulerLen * 0.082, this.modelRadius * 0.062);

    // Exact canvas-padding compensation so the 0 -> rulerLen tick marks span EXACTLY rulerLen meters in 3D space!
    const LONG_PX = 1200;
    const PAD_H = 76;
    const PAD_V = 44;
    const horizPlaneLen = rulerLen * (LONG_PX / (LONG_PX - PAD_H * 2));
    const vertPlaneLen = rulerLen * (LONG_PX / (LONG_PX - PAD_V * 2));

    // Determine horizontal camera forward direction so the ruler always sits in the EXACT same
    // camera-depth plane as the model center (ZERO perspective foreshortening error!)
    const camDirH = new THREE.Vector3(camPos ? camPos.x : 0, 0, camPos ? camPos.z : 1);
    if (camDirH.lengthSq() < 1e-6) camDirH.set(0, 0, 1);
    camDirH.normalize();

    const guideMat = new THREE.LineBasicMaterial({ color: 0x9e4b35, transparent: true, opacity: 0.72 });
    const addGuideLine = (a, b) => {
      const geo = new THREE.BufferGeometry().setFromPoints([a, b]);
      this.rulerGroup.add(new THREE.Line(geo, guideMat));
    };

    // Build ONE crisp 1:1 calibrated scale bar strictly parallel to the model's longest axis,
    // starting at 0 aligned with the specimen's min edge + subtle hairline reference guides!
    if (longestAxis === "y") {
      // Upright specimen (e.g. Headgrunt Skull, 25.8 cm tall):
      // Vertical ruler sits to the RIGHT of the model at the EXACT same depth plane as center,
      // 0-mark strictly aligned to box.min.y, with hairline guides at box.min.y (0) and box.max.y (exact height)!
      const camRight = new THREE.Vector3(0, 1, 0).cross(camDirH).normalize();
      const halfProjW = Math.abs(camRight.x) * (size.x * 0.5) + Math.abs(camRight.z) * (size.z * 0.5);
      const offsetDist = halfProjW + barThickness * 1.1;

      const vTex = this._createRulerTexture(rulerLen, isMeters, true);
      const vMat = new THREE.MeshBasicMaterial({ map: vTex, side: THREE.DoubleSide });
      const vMesh = new THREE.Mesh(new THREE.PlaneGeometry(barThickness * 1.15, vertPlaneLen), vMat);

      const yaw = Math.atan2(camDirH.x, camDirH.z);
      vMesh.rotation.y = yaw;
      const centerY = box.min.y + rulerLen * 0.5;
      vMesh.position.set(camRight.x * offsetDist, centerY, camRight.z * offsetDist);
      this.rulerGroup.add(vMesh);

      // Crisp horizontal hairline reference guides from model bottom (0) and top (exact size.y) to ruler left edge
      const rulerInnerDist = offsetDist - barThickness * 0.58;
      const modelEdgeDist = halfProjW * 0.55;
      addGuideLine(
        new THREE.Vector3(camRight.x * modelEdgeDist, box.min.y, camRight.z * modelEdgeDist),
        new THREE.Vector3(camRight.x * rulerInnerDist, box.min.y, camRight.z * rulerInnerDist)
      );
      addGuideLine(
        new THREE.Vector3(camRight.x * modelEdgeDist, box.max.y, camRight.z * modelEdgeDist),
        new THREE.Vector3(camRight.x * rulerInnerDist, box.max.y, camRight.z * rulerInnerDist)
      );
    } else if (longestAxis === "z") {
      // Specimen longest along Z (e.g. human femur 41.9 cm, right pelvis 19.0 cm, SDL25 mandible 9.6 cm):
      // Place strictly at x = 0 (EXACT same camera depth plane as model center -> ZERO perspective enlargement!),
      // directly below box.min.y, with 0 aligned to the camera-left end of the specimen!
      const sideSign = camDirH.x >= 0 ? 1 : -1;
      const zTex = this._createRulerTexture(rulerLen, isMeters, false);
      const zMat = new THREE.MeshBasicMaterial({ map: zTex, side: THREE.DoubleSide });
      const zMesh = new THREE.Mesh(new THREE.PlaneGeometry(horizPlaneLen, barThickness), zMat);
      zMesh.rotation.order = "YXZ";
      zMesh.rotation.y = sideSign > 0 ? Math.PI / 2 : -Math.PI / 2;
      zMesh.rotation.x = -Math.PI / 10;

      // When viewing from +X (sideSign > 0), screen-left is +Z (box.max.z) and screen-right is -Z (box.min.z).
      // Align 0-mark strictly to screen-left edge of specimen!
      const startZ = sideSign > 0 ? box.max.z : box.min.z;
      const endZ = sideSign > 0 ? box.min.z : box.max.z;
      const centerZ = sideSign > 0 ? startZ - rulerLen * 0.5 : startZ + rulerLen * 0.5;
      const barY = box.min.y - barThickness * 1.35;
      zMesh.position.set(0, barY, centerZ);
      this.rulerGroup.add(zMesh);

      // Vertical drop-lines from specimen left (0) and right (exact size.z) edges straight down to ruler top
      const tickTopY = barY + barThickness * 0.52;
      addGuideLine(new THREE.Vector3(0, box.min.y, startZ), new THREE.Vector3(0, tickTopY, startZ));
      addGuideLine(new THREE.Vector3(0, box.min.y, endZ), new THREE.Vector3(0, tickTopY, endZ));
    } else {
      // Specimen longest along X (e.g. ceramic jar 18.3 cm, dolphin vertebra 6.5 cm, left pelvis 17.8 cm, Tholos A 10.8 m):
      // Place strictly at z = 0 (EXACT same camera depth plane as model center -> ZERO perspective enlargement!),
      // directly below box.min.y, with 0 aligned to the camera-left end of the specimen!
      const sideSign = camDirH.z >= 0 ? 1 : -1;
      const xTex = this._createRulerTexture(rulerLen, isMeters, false);
      const xMat = new THREE.MeshBasicMaterial({ map: xTex, side: THREE.DoubleSide });
      const xMesh = new THREE.Mesh(new THREE.PlaneGeometry(horizPlaneLen, barThickness), xMat);
      xMesh.rotation.order = "YXZ";
      xMesh.rotation.y = sideSign > 0 ? 0 : Math.PI;
      xMesh.rotation.x = isMeters ? -Math.PI / 6 : -Math.PI / 10;

      // When viewing from +Z (sideSign > 0), screen-left is -X (box.min.x); from -Z, screen-left is +X (box.max.x).
      const startX = sideSign > 0 ? box.min.x : box.max.x;
      const endX = sideSign > 0 ? box.max.x : box.min.x;
      const centerX = sideSign > 0 ? startX + rulerLen * 0.5 : startX - rulerLen * 0.5;
      const barY = box.min.y - barThickness * 1.35;
      xMesh.position.set(centerX, barY, 0);
      this.rulerGroup.add(xMesh);

      // Vertical drop-lines from specimen left (0) and right (exact size.x) edges straight down to ruler top
      const tickTopY = barY + barThickness * 0.52;
      addGuideLine(new THREE.Vector3(startX, box.min.y, 0), new THREE.Vector3(startX, tickTopY, 0));
      addGuideLine(new THREE.Vector3(endX, box.min.y, 0), new THREE.Vector3(endX, tickTopY, 0));
    }

    // Subtle ground reference grid beneath specimen
    const gridSpan = Math.max(rulerLen, size.x, size.z) * 1.2;
    const grid = new THREE.GridHelper(gridSpan, 10, 0x857451, 0xc7bfb2);
    grid.position.set(0, box.min.y - 0.002, 0);
    grid.material.opacity = 0.22;
    grid.material.transparent = true;
    this.rulerGroup.add(grid);

    this.rulerGroup.visible = this.rulerVisible;
  }

  _createRulerTexture(lengthMeters, isMeters, vertical) {
    const canvas = document.createElement("canvas");
    const longPx = 1200;
    const shortPx = 130;
    canvas.width = vertical ? shortPx : longPx;
    canvas.height = vertical ? longPx : shortPx;
    const ctx = canvas.getContext("2d");

    // Warm archival white background with crisp dark frame
    ctx.fillStyle = "#faf6ee";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "#1f1a15";
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, canvas.width - 4, canvas.height - 4);

    const totalUnits = isMeters ? Math.round(lengthMeters) : Math.round(lengthMeters * 100);
    // Decide major division count (~5–10 divisions)
    let majorStep = 1;
    if (totalUnits > 50) majorStep = 10;
    else if (totalUnits > 20) majorStep = 5;
    else if (totalUnits > 10) majorStep = 2;

    const divisions = Math.max(1, Math.round(totalUnits / majorStep));
    const unitSuffix = isMeters ? "m" : "cm";

    if (!vertical) {
      const padX = 76;
      const usableW = longPx - padX * 2;
      const barTop = 14;
      const barH = 38;
      const segW = usableW / divisions;

      // Classic alternating black/ivory archaeological scale bar
      for (let i = 0; i < divisions; i++) {
        ctx.fillStyle = i % 2 === 0 ? "#1f1a15" : "#faf6ee";
        ctx.fillRect(padX + i * segW, barTop, segW, barH);
        ctx.strokeStyle = "#1f1a15";
        ctx.lineWidth = 2;
        ctx.strokeRect(padX + i * segW, barTop, segW, barH);
      }

      // Tick labels
      ctx.fillStyle = "#1f1a15";
      ctx.font = "bold 32px 'JetBrains Mono', monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      for (let i = 0; i <= divisions; i++) {
        const val = i * majorStep;
        const x = padX + i * segW;
        const label = i === divisions ? `${val}${unitSuffix}` : `${val}`;
        ctx.fillText(label, x, barTop + barH + 14);
      }
    } else {
      const padY = 44;
      const usableH = longPx - padY * 2;
      const barLeft = 14;
      const barW = 34;
      const segH = usableH / divisions;

      for (let i = 0; i < divisions; i++) {
        const y = longPx - padY - (i + 1) * segH;
        ctx.fillStyle = i % 2 === 0 ? "#1f1a15" : "#faf6ee";
        ctx.fillRect(barLeft, y, barW, segH);
        ctx.strokeStyle = "#1f1a15";
        ctx.lineWidth = 2;
        ctx.strokeRect(barLeft, y, barW, segH);
      }

      ctx.fillStyle = "#1f1a15";
      ctx.font = "bold 26px 'JetBrains Mono', monospace";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      for (let i = 0; i <= divisions; i++) {
        const val = i * majorStep;
        const y = longPx - padY - i * segH;
        const label = i === divisions ? `${val}${unitSuffix}` : `${val}`;
        ctx.fillText(label, barLeft + barW + 10, y);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }

  _resolveHotspots(baseHotspots = [], customHotspots = []) {
    this.hotspots = [];
    if (!this.hotspotLayer) return;
    this.hotspotLayer.innerHTML = "";

    const all = [
      ...baseHotspots.map((h) => ({ ...h, isCustom: false })),
      ...customHotspots.map((h) => ({ ...h, isCustom: true }))
    ];

    all.forEach((h, idx) => {
      let worldPos;
      if (h.position) {
        worldPos = new THREE.Vector3(...h.position);
      } else if (h.rayOrigin && h.rayTarget) {
        const origin = new THREE.Vector3(...h.rayOrigin);
        const target = new THREE.Vector3(...h.rayTarget);
        const dir = target.clone().sub(origin).normalize();
        this.raycaster.set(origin, dir);
        const hits = this.raycaster.intersectObjects(this.modelMeshes, false);
        worldPos = hits.length > 0 ? hits[0].point.clone() : target;
      } else {
        worldPos = new THREE.Vector3(0, 0, 0);
      }

      const pin = document.createElement("button");
      pin.className = "hotspot-pin";
      pin.textContent = String(idx + 1);
      pin.title = h.label;
      const entry = {
        ...h,
        index: idx + 1,
        worldPos,
        pinEl: pin
      };

      pin.addEventListener("mouseenter", () => {
        this.onHotspotHover?.(entry);
      });
      pin.addEventListener("click", (e) => {
        e.stopPropagation();
        this.focusHotspot(h.id);
      });
      this.hotspotLayer.appendChild(pin);

      this.hotspots.push(entry);
    });

    this.hotspotLayer.style.display = this.hotspotsVisible ? "block" : "none";
  }

  focusHotspot(id) {
    const hs = this.hotspots.find((h) => h.id === id);
    if (!hs) return;
    this.activeHotspotId = id;

    this.hotspots.forEach((h) => {
      h.pinEl.classList.toggle("active", h.id === id);
    });

    const offset = hs.cameraOffset
      ? new THREE.Vector3(...hs.cameraOffset)
      : new THREE.Vector3(0, 0.2, 1).multiplyScalar(this.modelRadius * 1.45);
    const targetCamPos = hs.worldPos.clone().add(offset);

    this._animateCameraTo(targetCamPos, hs.worldPos);
    this.onHotspotSelect?.(hs);
  }

  clearActiveHotspot() {
    this.activeHotspotId = null;
    this.hotspots.forEach((h) => h.pinEl.classList.remove("active"));
  }

  _animateCameraTo(endPos, endTarget, durationMs = 720) {
    this.anim = {
      startTime: performance.now(),
      duration: durationMs,
      startPos: this.camera.position.clone(),
      endPos: endPos.clone(),
      startTarget: this.controls.target.clone(),
      endTarget: endTarget.clone()
    };
  }

  resetView() {
    this.clearActiveHotspot();
    this._animateCameraTo(this.defaultCamPos, this.defaultTarget, 600);
  }

  setAutoSpin(enabled) {
    this.autoSpin = Boolean(enabled);
    this.controls.autoRotate = this.autoSpin;
  }

  setPanMode(enabled) {
    this.panMode = Boolean(enabled);
    if (this.panMode) {
      this.setAutoSpin(false);
      this.onAutoSpinChange?.(false);
      this.controls.mouseButtons.LEFT = THREE.MOUSE.PAN;
      this.controls.touches.ONE = THREE.TOUCH.PAN;
      this.controls.touches.TWO = THREE.TOUCH.DOLLY_PAN;
    } else {
      this.controls.mouseButtons.LEFT = THREE.MOUSE.ROTATE;
      this.controls.touches.ONE = THREE.TOUCH.ROTATE;
      this.controls.touches.TWO = THREE.TOUCH.DOLLY_PAN;
    }
    this.canvasWrap.classList.toggle("pan-mode", this.panMode);
  }

  focusPoint(worldPoint) {
    if (!worldPoint) return;
    this.setAutoSpin(false);
    this.onAutoSpinChange?.(false);
    const offset = this.camera.position.clone().sub(this.controls.target);
    const target = worldPoint.clone();
    if (this.groundLock && target.y < this.minGroundY) {
      target.y = this.minGroundY;
    }
    const endPos = target.clone().add(offset);
    if (this.groundLock) {
      const minCamY = this.minGroundY + this.modelRadius * 0.08;
      if (endPos.y < minCamY) endPos.y = minCamY;
    }
    this._animateCameraTo(endPos, target, 480);
  }

  setCameraPreset(view) {
    this.clearActiveHotspot();
    const fovRad = THREE.MathUtils.degToRad(this.camera.fov);
    const dist = (this.modelRadius / Math.sin(fovRad / 2)) * 1.18;
    const target = new THREE.Vector3(0, 0, 0);
    let endPos;
    const elevFactor = this.groundLock ? 0.28 : 0.08;
    if (view === "front") {
      endPos = new THREE.Vector3(0, dist * elevFactor, dist);
    } else if (view === "side") {
      endPos = new THREE.Vector3(dist, dist * elevFactor, 0);
    } else if (view === "top") {
      endPos = new THREE.Vector3(0, dist * 1.05, dist * 0.08);
    } else {
      endPos = this.defaultCamPos.clone();
    }
    this._animateCameraTo(endPos, target, 620);
  }

  setRulerVisible(visible) {
    this.rulerVisible = visible;
    this.rulerGroup.visible = visible;
  }

  setHotspotsVisible(visible) {
    this.hotspotsVisible = visible;
    if (this.hotspotLayer) this.hotspotLayer.style.display = visible ? "block" : "none";
  }

  setInteractionMode(mode) {
    this.interactionMode = mode;
    this.canvasWrap.classList.toggle("crosshair-mode", mode !== "orbit");
    if (mode !== "measure") {
      // Keep existing measure line visible until cleared or new specimen loaded
    }
  }

  _handleMeasureClick(point) {
    if (this.measurePoints.length >= 2) {
      this.clearMeasure();
    }
    this.measurePoints.push(point.clone());

    const dotRadius = Math.max(this.modelRadius * 0.018, 0.003);
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(dotRadius, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xd94b2b })
    );
    dot.position.copy(point);
    this.measureGroup.add(dot);

    if (this.measurePoints.length === 1) {
      this.onMeasureUpdate?.({ status: "first-point" });
    } else if (this.measurePoints.length === 2) {
      const [p1, p2] = this.measurePoints;
      const lineGeo = new THREE.BufferGeometry().setFromPoints([p1, p2]);
      const lineMat = new THREE.LineBasicMaterial({ color: 0xf2c078, depthTest: false });
      const line = new THREE.Line(lineGeo, lineMat);
      line.renderOrder = 999;
      this.measureGroup.add(line);

      const distMeters = p1.distanceTo(p2);
      this.onMeasureUpdate?.({
        status: "measured",
        distMeters,
        unit: this.currentSpecimen?.unit || "cm"
      });
    }
  }

  clearMeasure() {
    this.measurePoints = [];
    while (this.measureGroup.children.length > 0) {
      const c = this.measureGroup.children[0];
      c.geometry?.dispose();
      c.material?.dispose();
      this.measureGroup.remove(c);
    }
    this.onMeasureUpdate?.({ status: "cleared" });
  }

  setSurfaceMode(mode) {
    this.surfaceMode = mode;
    // Remove existing wireframe overlays from their actual parent node (not just scene root!)
    this.overlayMeshes.forEach((m) => m.parent?.remove(m));
    this.overlayMeshes = [];

    this.modelMeshes.forEach((mesh) => {
      const orig = this.originalMaterials.get(mesh);
      if (mode === "textured") {
        if (orig) {
          mesh.material = orig;
          if (Array.isArray(orig)) {
            orig.forEach((mat) => { if (mat) mat.needsUpdate = true; });
          } else {
            orig.needsUpdate = true;
          }
        }
      } else if (mode === "clay") {
        mesh.material = this.clayMaterial;
      } else if (mode === "wireframe") {
        mesh.material = this.wireMaterial;
      } else if (mode === "overlay") {
        if (orig) {
          mesh.material = orig;
          if (Array.isArray(orig)) {
            orig.forEach((mat) => { if (mat) mat.needsUpdate = true; });
          } else {
            orig.needsUpdate = true;
          }
        }
        if (mesh.parent) {
          const wireClone = new THREE.Mesh(mesh.geometry, this.overlayWireMaterial);
          wireClone.position.copy(mesh.position);
          wireClone.rotation.copy(mesh.rotation);
          wireClone.scale.copy(mesh.scale);
          wireClone.raycast = () => {};
          mesh.parent.add(wireClone);
          this.overlayMeshes.push(wireClone);
        }
      }
    });
  }

  setAllLit(enabled) {
    this.allLit = Boolean(enabled);
    if (this.allLit) {
      this.setLightingPreset("all-lit");
    } else {
      this.setLightingPreset(this.lastDirectionalPreset || "studio");
    }
  }

  setLightingPreset(preset, azimuthDeg = null) {
    this.lightPreset = preset;
    if (preset !== "all-lit") {
      this.allLit = false;
      this.lastDirectionalPreset = preset;
    } else {
      this.allLit = true;
    }
    if (azimuthDeg !== null) this.lightAzimuthDeg = azimuthDeg;

    const d = this.lightDistance;
    const rad = THREE.MathUtils.degToRad(this.lightAzimuthDeg);

    // Reset hemisphere ground & bottom light defaults
    this.hemiLight.color.setHex(0xfff8ee);
    this.hemiLight.groundColor.setHex(0x7c6a56);
    this.bottomLight.intensity = 0.0;

    if (preset === "all-lit") {
      // Omnidirectional shadow-free 360° illumination from every angle (including underside)
      this.ambientLight.color.setHex(0xffffff);
      this.ambientLight.intensity = 2.25;
      this.hemiLight.color.setHex(0xffffff);
      this.hemiLight.groundColor.setHex(0xf7f5f0);
      this.hemiLight.intensity = 1.15;
      this.keyLight.color.setHex(0xffffff);
      this.keyLight.intensity = 0.48;
      this.keyLight.position.set(d, d * 0.8, d);
      this.fillLight.color.setHex(0xffffff);
      this.fillLight.intensity = 0.48;
      this.fillLight.position.set(-d, d * 0.4, -d);
      this.rimLight.color.setHex(0xffffff);
      this.rimLight.intensity = 0.45;
      this.rimLight.position.set(-d, -d * 0.5, d);
      this.bottomLight.color.setHex(0xffffff);
      this.bottomLight.intensity = 0.55;
      this.bottomLight.position.set(d * 0.4, -d * 1.2, -d * 0.4);
    } else if (preset === "studio") {
      this.ambientLight.color.setHex(0xfff6ea);
      this.ambientLight.intensity = 0.7;
      this.hemiLight.intensity = 0.6;
      this.keyLight.color.setHex(0xfff7ec);
      this.keyLight.intensity = 1.45;
      this.keyLight.position.set(Math.cos(rad) * d, d * 0.75, Math.sin(rad) * d);
      this.fillLight.color.setHex(0xe5ecf5);
      this.fillLight.intensity = 0.55;
      this.fillLight.position.set(-Math.cos(rad) * d, d * 0.3, -Math.sin(rad) * d);
      this.rimLight.color.setHex(0xf6dfc2);
      this.rimLight.intensity = 0.45;
      this.rimLight.position.set(0, d * 0.5, -d);
    } else if (preset === "raking-left") {
      this.ambientLight.color.setHex(0xfff6ea);
      this.ambientLight.intensity = 0.22;
      this.hemiLight.intensity = 0.18;
      this.keyLight.color.setHex(0xfff1dc);
      this.keyLight.intensity = 2.6;
      this.keyLight.position.set(-d * 1.1, d * 0.15, d * 0.35);
      this.fillLight.intensity = 0.12;
      this.rimLight.intensity = 0.25;
    } else if (preset === "raking-right") {
      this.ambientLight.color.setHex(0xfff6ea);
      this.ambientLight.intensity = 0.22;
      this.hemiLight.intensity = 0.18;
      this.keyLight.color.setHex(0xfff1dc);
      this.keyLight.intensity = 2.6;
      this.keyLight.position.set(d * 1.1, d * 0.15, d * 0.35);
      this.fillLight.intensity = 0.12;
      this.rimLight.intensity = 0.25;
    } else if (preset === "overhead") {
      this.ambientLight.color.setHex(0xfff6ea);
      this.ambientLight.intensity = 0.45;
      this.hemiLight.intensity = 0.35;
      this.keyLight.color.setHex(0xffffff);
      this.keyLight.intensity = 2.1;
      this.keyLight.position.set(0, d * 1.4, d * 0.12);
      this.fillLight.intensity = 0.3;
      this.rimLight.intensity = 0.2;
    } else if (preset === "warm") {
      this.ambientLight.color.setHex(0xfff6ea);
      this.ambientLight.intensity = 0.38;
      this.hemiLight.intensity = 0.3;
      this.keyLight.color.setHex(0xffc98b);
      this.keyLight.intensity = 2.25;
      this.keyLight.position.set(Math.cos(rad) * d, d * 0.55, Math.sin(rad) * d);
      this.fillLight.color.setHex(0xcfd8e6);
      this.fillLight.intensity = 0.35;
      this.rimLight.intensity = 0.5;
    }
  }

  setLightAzimuth(deg) {
    this.lightAzimuthDeg = deg;
    const d = this.lightDistance;
    const rad = THREE.MathUtils.degToRad(deg);
    const elev = this.lightPreset.startsWith("raking") ? d * 0.16 : d * 0.65;
    this.keyLight.position.set(Math.cos(rad) * d, elev, Math.sin(rad) * d);
  }

  setBrightness(value) {
    this.brightness = Math.max(0.35, Math.min(2.4, value));
    this.renderer.toneMappingExposure = 1.05 * this.brightness;
  }

  setAutoBrightness(enabled) {
    this.autoBrightnessEnabled = Boolean(enabled);
    if (this.autoBrightnessEnabled) {
      this.setBrightness(this.optimalBrightness);
    }
    return this.brightness;
  }

  applySyncedOrbit({ dTheta, dPhi, zoomRatio, syncRotate = true, syncResize = false }) {
    if (this._disposed || (!syncRotate && !syncResize)) return;
    this._suppressOrbitSync = true;
    const cur = new THREE.Spherical().setFromVector3(
      this.camera.position.clone().sub(this.controls.target)
    );
    const r = syncResize && typeof zoomRatio === "number"
      ? THREE.MathUtils.clamp(
          this._defaultSpherical.radius * zoomRatio,
          this.controls.minDistance || this.modelRadius * 0.14,
          this.controls.maxDistance || this.modelRadius * 8.0
        )
      : Math.max(cur.radius, this.modelRadius * 0.25);
    const phi = syncRotate
      ? THREE.MathUtils.clamp(this._defaultSpherical.phi + dPhi, 0.08, Math.PI - 0.08)
      : cur.phi;
    const theta = syncRotate ? this._defaultSpherical.theta + dTheta : cur.theta;
    const offset = new THREE.Vector3().setFromSpherical(new THREE.Spherical(r, phi, theta));
    this.camera.position.copy(this.controls.target).add(offset);
    this.camera.lookAt(this.controls.target);
    this._enforceGroundLock();
    this._suppressOrbitSync = false;
  }

  _updateHotspotPins() {
    if (!this.hotspotLayer || !this.hotspotsVisible || !this.hotspots.length) return;
    const w = this.canvasWrap.clientWidth;
    const h = this.canvasWrap.clientHeight;
    const temp = new THREE.Vector3();

    this.hotspots.forEach((hs) => {
      temp.copy(hs.worldPos).project(this.camera);
      const visible = temp.z < 1.0 && temp.z > -1.0;
      if (!visible) {
        hs.pinEl.style.display = "none";
        return;
      }
      hs.pinEl.style.display = "flex";
      const x = (temp.x * 0.5 + 0.5) * w;
      const y = (-temp.y * 0.5 + 0.5) * h;
      hs.pinEl.style.left = `${x}px`;
      hs.pinEl.style.top = `${y}px`;
    });
  }

  _animate() {
    if (this._disposed) return;
    this._rafId = requestAnimationFrame(() => this._animate());

    if (this.anim) {
      const elapsed = performance.now() - this.anim.startTime;
      const t = Math.min(elapsed / this.anim.duration, 1);
      const ease = 1 - Math.pow(1 - t, 3);
      this.camera.position.lerpVectors(this.anim.startPos, this.anim.endPos, ease);
      this.controls.target.lerpVectors(this.anim.startTarget, this.anim.endTarget, ease);
      if (t >= 1) this.anim = null;
    }

    this.controls.update();
    this._enforceGroundLock();
    this.renderer.render(this.scene, this.camera);
    this._updateHotspotPins();
  }

  dispose() {
    this._disposed = true;
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    try {
      this._resizeObs?.disconnect();
    } catch {}
    try {
      this._clearCurrentModel?.();
    } catch {}
    try {
      this.controls?.dispose();
    } catch {}
    try {
      this.renderer?.dispose();
      if (this.renderer?.domElement?.parentNode) {
        this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
      }
    } catch {}
  }
}
