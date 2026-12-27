import io
import json
from pathlib import Path

import numpy as np
import onnxruntime as ort
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image

BASE_DIR = Path(__file__).parent
MODEL_PATH = BASE_DIR / "model" / "skinsync_mobilenetv2.onnx"
CLASSES_PATH = BASE_DIR / "model" / "class_names.json"
METADATA_PATH = BASE_DIR / "model" / "metadata.json"

app = FastAPI(title="SkinSync AI Inference Service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Muat model ONNX (CPU) dan daftar kelas saat server pertama kali dijalankan
session = ort.InferenceSession(str(MODEL_PATH), providers=["CPUExecutionProvider"])
input_name = session.get_inputs()[0].name
output_name = session.get_outputs()[0].name

class_names = json.loads(CLASSES_PATH.read_text(encoding="utf-8"))
metadata = (
    json.loads(METADATA_PATH.read_text(encoding="utf-8"))
    if METADATA_PATH.exists()
    else {}
)

# Pemetaan label dataset (Inggris) -> label aplikasi SkinSync AI (Indonesia)
LABEL_MAP = {
    "dry": "Kering",
    "oily": "Berminyak",
    "combination": "Kombinasi",
    "normal": "Normal",
    "sensitive": "Sensitif",
    "kering": "Kering",
    "berminyak": "Berminyak",
    "kombinasi": "Kombinasi",
    "sensitif": "Sensitif",
}


@app.get("/health")
def health_check():
    return {
        "status": "ok",
        "runtime": "onnxruntime",
        "model_name": metadata.get("model_name", "SkinSync_MobileNetV2"),
        "classes": class_names,
    }


@app.post("/predict")
async def predict(image: UploadFile = File(...)):
    if not image.content_type or not image.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File harus berupa gambar.")

    raw = await image.read()
    try:
        pil_img = Image.open(io.BytesIO(raw)).convert("RGB")
    except Exception:
        raise HTTPException(status_code=400, detail="Gambar tidak valid atau rusak.")

    # Pengecekan pencahayaan dasar
    gray_mean = float(np.array(pil_img.convert("L")).mean())
    quality_warning = None
    if gray_mean < 40:
        quality_warning = "Foto terlalu gelap; hasil mungkin kurang stabil."
    elif gray_mean > 235:
        quality_warning = "Foto terlalu terang; hindari cahaya lampu langsung."

    # Ubah ukuran sesuai input MobileNetV2 (224x224)
    resized = pil_img.resize((224, 224), Image.BILINEAR)
    batch = np.expand_dims(np.array(resized, dtype=np.float32), axis=0)

    probs = session.run([output_name], {input_name: batch})[0][0]
    top_idx = int(np.argmax(probs))
    raw_label = class_names[top_idx].strip().lower()
    detected_skin_type = LABEL_MAP.get(raw_label, class_names[top_idx].title())
    confidence = float(probs[top_idx])

    return {
        "success": True,
        "detected_skin_type": detected_skin_type,
        "raw_label": raw_label,
        "confidence": round(confidence, 4),
        "probabilities": {
            LABEL_MAP.get(c.lower(), c): round(float(p), 4)
            for c, p in zip(class_names, probs)
        },
        "quality_warning": quality_warning,
    }