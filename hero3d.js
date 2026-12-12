import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

// Lightweight interactive auto-rotating 3D showcase widget for the Home page
export function initHomeHero3D(container, modelPath) {
  if (!container) return null;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.01, 100);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.32;
  renderer.domElement.style.touchAction = "none";
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 1.5;

  // Bright 360° all-around exhibition lighting
  const amb = new THREE.AmbientLight(0xffffff, 2.2);
  const hemi = new THREE.HemisphereLight(0xffffff, 0xf2eee6, 1.15);
  const k1 = new THREE.DirectionalLight(0xffffff, 0.55);
  k1.position.set(2, 2, 2);
  const k2 = new THREE.DirectionalLight(0xffffff, 0.45);
  k2.position.set(-2, -1, -2);
  scene.add(amb, hemi, k1, k2);

  let lastW = 0;
  let lastH = 0;
  function resize() {
    const w = container.clientWidth || 300;
    const h = container.clientHeight || 220;
    if (w === lastW && h === lastH) return;
    lastW = w;
    lastH = h;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  const loader = new GLTFLoader();
  loader.load(modelPath, (gltf) => {
    const root = gltf.scene;
    const rawBox = new THREE.Box3().setFromObject(root);
    const center = rawBox.getCenter(new THREE.Vector3());
    root.position.sub(center);
    root.updateMatrixWorld(true);

    const sphere = new THREE.Box3().setFromObject(root).getBoundingSphere(new THREE.Sphere());
    const r = Math.max(sphere.radius, 0.05);
    const fovRad = THREE.MathUtils.degToRad(camera.fov);
    const dist = (r / Math.sin(fovRad / 2)) * 1.16;
    camera.position.set(dist * 0.4, dist * 0.32, dist * 0.88);
    controls.target.set(0, 0, 0);
    controls.update();

    scene.add(root);
    const badge = container.querySelector(".hero3d-loading");
    if (badge) badge.remove();
  });

  let running = true;
  function animate() {
    if (!running) return;
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
  }
  animate();

  return { resize, dispose: () => { running = false; ro.disconnect(); } };
}
