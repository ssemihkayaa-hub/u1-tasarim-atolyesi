import { loadSculta } from "sculta-3d/edge";
import wasmUrl from "sculta-3d/sculta.wasm?url";
import "./style.css";

const $ = (id) => document.getElementById(id);
const status = $("engineStatus");
const buildButton = $("buildButton");
const downloadButton = $("downloadButton");
const message = $("message");
let engine;
let lastStl = null;
let previewUrl = null;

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
    if (key !== "wall" && value > 260) throw new Error("U1 için bu arayüzde dış ölçü üst sınırı 260 mm.");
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

async function buildModel() {
  buildButton.disabled = true;
  downloadButton.disabled = true;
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
      const png = session.exportBytes("png", { size: 800 });
      const stl = session.exportBytes("stl");
      lastStl = stl;
      const blob = new Blob([png], { type: "image/png" });
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      previewUrl = URL.createObjectURL(blob);
      const img = document.createElement("img");
      img.src = previewUrl;
      img.alt = "Sculta tarafından oluşturulan kutu modelinin model önizlemesi";
      $("preview").replaceChildren(img);
      $("stats").textContent = `Geometri doğrulandı · ${inv.faces} yüz · ${inv.volume.toFixed(1)} mm³ hacim · ${d.width} × ${d.depth} × ${d.height} mm`;
      $("sourceCode").textContent = code;
      downloadButton.disabled = false;
      setMessage("Model oluşturuldu ve geometri kontrolünden geçti. STL indirilebilir.", "success");
    } finally {
      session.free();
    }
  } catch (error) {
    lastStl = null;
    setMessage(error?.message || "Beklenmeyen bir hata oluştu.", "error");
  } finally {
    buildButton.disabled = false;
  }
}

function downloadStl() {
  if (!lastStl) return;
  const blob = new Blob([lastStl], { type: "model/stl" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "u1-kutu-modeli.stl";
  a.click();
  URL.revokeObjectURL(url);
}

buildButton.addEventListener("click", buildModel);
downloadButton.addEventListener("click", downloadStl);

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
