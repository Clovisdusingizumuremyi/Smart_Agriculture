# AI Disease Detection Service (FastAPI)

```bash
cd ai-service
py -m venv .venv            # Windows  (python3 -m venv .venv on Linux/macOS)
.venv\Scripts\activate
pip install -r requirements.txt
python -m uvicorn main:app --port 8000
```
Check: http://localhost:8000/health  → `"mode": "SIMULATED"` or `"MODEL"`.

## Modes
| Mode | When | Meaning |
|---|---|---|
| **SIMULATED** (default) | no file in `model/` | Colour-proportion heuristic (green / yellow / brown pixels). For demos only; every result is flagged `simulated: true` and shown with a warning in the UI. |
| **MODEL** | `model/labels.txt` + `model/model.keras` (TensorFlow) or `model/model.onnx` (onnxruntime) | Real CNN classifier. |

## Getting a real model
1. Download the PlantVillage dataset (public, 38 classes).
2. `pip install tensorflow` then `python train_model.py --data <path-to-color-folder> --epochs 8`
   (Google Colab with a free GPU takes ~20-40 min; typical validation accuracy 0.93–0.97 on PlantVillage).
3. Restart the service – it switches to MODEL mode automatically.

**Limitation to state in the report:** PlantVillage images are taken on plain backgrounds; accuracy on real field
photos is lower. Results are decision support only and never replace an agricultural officer.
