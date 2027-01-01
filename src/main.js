import { loadSculta } from "sculta-3d/edge";
import wasmUrl from "sculta-3d/sculta.wasm?url";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import "./style.css";

const $ = (id) => document.getElementById(id);
const status = $("engineStatus");
const buildButton = $("buildButton");
const downloadButton = $("downloadButton");
const download3mfButton = $("download3mfButton");
const message = $("message");

let engine;
let lastStl = null;
let last3mf = null;
let viewer = null;

function setMessage(text, kind = "") {
  message.textContent = text;
  message.className = "message " + kind;
}

function readDimensions() {
  const values = {
    width: Number($("width").value),
    depth: Number($("depth").value),
    height: Number($("height").value),
    wall: Number($("wall").value)
  };
  for (const [key, value] of Object.entries(values)) {
    if (!Number.isFinite(value) || value <= 0) throw new Error("Lütfen tüm ölçülere sıfırdan büyük değer gir.");
    if (key !== "wall" && value > 260) throw new Error("U1 için dış ölçü üst sınırı 260 mm.");
  }
  if (values.wall < 1 || values.wall > 10) throw new Error("Duvar kalınlığı 1–10 mm arasında olmalı.");
  if (values.width <= values.wall * 2 || values.depth <= values.wall * 2 || values.height <= values.wall) {
    throw new Error("Duvar kalınlığı kutu ölçülerine göre fazla.");
  }
  return values;
}

function makeCode(d) {
  return `units("mm")
kutu = box(${d.width}, ${d.depth}, ${d.height}, z0=0)
  | shell(${d.wall}, open_top=true)
`;
}

function disposeModel(root) {
  if (!root) return;
  root.traverse((item) => {
    if (item.geometry) item.geometry.dispose();
    if (item.material) {
      const materials = Array.isArray(item.material) ? item.material : [item.material];
      materials.forEach((material) => material.dispose());
    }
  });
}

function createViewer() {
  const host = $("preview");
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1221);

  const camera = new THREE.PerspectiveCamera(38, 1, 0.01, 100000);
  camera.position.set(220, 190, 240);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.domElement.setAttribute("aria-label", "Döndürülebilir 3D model önizlemesi");
  host.replaceChildren(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x526078, 2.1));
  const keyLight = new THREE.DirectionalLight(0xffffff, 2.6);
  keyLight.position.set(180, 260, 220);
  scene.add(keyLight);
  const fillLight = new THREE.DirectionalLight(0x9bbcff, 1.1);
  fillLight.position.set(-180, 100, -120);
  scene.add(fillLight);

  const grid = new THREE.GridHelper(400, 20, 0x53627a, 0x27364e);
  grid.position.y = -0.01;
  scene.add(grid);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.screenSpacePanning = true;
  controls.minDistance = 2;
  controls.maxDistance = 100000;

  const resize = () => {
    const width = Math.max(host.clientWidth, 1);
    const height = Math.max(host.clientHeight, 1);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();

  let currentModel = null;
  let frameId = 0;
  const animate = () => {
    frameId = requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
  };
  animate();

  return {
    show(bytes) {
      const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
      new GLTFLoader().parse(buffer, "", (gltf) => {
        if (currentModel) {
          scene.remove(currentModel);
          disposeModel(currentModel);
        }
        currentModel = gltf.scene;
        scene.add(currentModel);

        const bounds = new THREE.Box3().setFromObject(currentModel);
        const center = bounds.getCenter(new THREE.Vector3());
        const size = bounds.getSize(new THREE.Vector3());
        const maxSize = Math.max(size.x, size.y, size.z, 1);
        const radius = maxSize * 0.72;
        currentModel.position.sub(center);
        camera.position.set(radius * 1.65, radius * 1.35, radius * 1.8);
        camera.near = Math.max(maxSize / 10000, 0.001);
        camera.far = maxSize * 100;
        camera.updateProjectionMatrix();
        controls.target.set(0, 0, 0);
        controls.minDistance = maxSize * 0.12;
        controls.maxDistance = maxSize * 12;
        controls.update();
        grid.scale.setScalar(Math.max(maxSize / 400, 0.05));
      }, (error) => {
        console.error("GLB önizleme hatası:", error);
        setMessage("Model üretildi ancak 3D önizleme açılamadı. STL ve 3MF dosyalarını yine de indirebilirsin.", "error");
      });
    },
    dispose() {
      cancelAnimationFrame(frameId);
      observer.disconnect();
      controls.dispose();
      disposeModel(currentModel);
      renderer.dispose();
    }
  };
}

async function buildModel() {
  buildButton.disabled = true;
  downloadButton.disabled = true;
  download3mfButton.disabled = true;
  lastStl = null;
  last3mf = null;
  setMessage("Sculta modeli hesaplıyor…");
  try {
    const d = readDimensions();
    const code = makeCode(d);
    const session = engine.createSession();
    try {
      const result = session.eval(code, { strict: true, unit: "mm" });
      if (!result.ok) throw new Error(result.text || "Sculta modeli oluşturamadı.");
      const inv = session.invariants("kutu");
      if (!inv.watertight || inv.non_manifold_edges !== 0 || inv.boundary_edges !== 0) {
        throw new Error("Model geometri kontrolünden geçemedi; ölçüleri gözden geçir.");
      }

      const glb = session.exportBytes("glb");
      const stl = session.exportBytes("stl");
      const threeMf = session.exportBytes("3mf");
      lastStl = stl;
      last3mf = threeMf;

      if (!viewer) viewer = createViewer();
      viewer.show(glb);

      $("stats").textContent = `Geometri doğrulandı · ${inv.faces} yüz · ${inv.volume.toFixed(1)} mm³ hacim · ${d.width} × ${d.depth} × ${d.height} mm`;
      $("sourceCode").textContent = code;
      downloadButton.disabled = false;
      download3mfButton.disabled = false;
      setMessage("Model oluşturuldu. Parmağınla döndür, yakınlaştır veya dosyanı indir.", "success");
    } finally {
      session.free();
    }
  } catch (error) {
    setMessage(error?.message || "Beklenmeyen bir hata oluştu.", "error");
  } finally {
    buildButton.disabled = false;
  }
}

function downloadBytes(bytes, filename, mimeType) {
  if (!bytes) return;
  const blob = new Blob([bytes], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

buildButton.addEventListener("click", buildModel);
downloadButton.addEventListener("click", () => downloadBytes(lastStl, "u1-kutu-modeli.stl", "model/stl"));
download3mfButton.addEventListener("click", () => downloadBytes(last3mf, "u1-kutu-modeli.3mf", "model/3mf"));

try {
  setMessage("Sculta WebAssembly motoru yükleniyor…");
  engine = await loadSculta(fetch(wasmUrl));
  status.textContent = "Sculta hazır";
  status.classList.add("ready");
  buildButton.disabled = false;
  setMessage("Hazır. Ölçüleri girip model oluşturabilirsin.");
} catch (error) {
  status.textContent = "Motor yüklenemedi";
  setMessage("Sculta motoru yüklenemedi: " + (error?.message || error), "error");
}

window.addEventListener("pagehide", () => viewer?.dispose(), { once: true });
