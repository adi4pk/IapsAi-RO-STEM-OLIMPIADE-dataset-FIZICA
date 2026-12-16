from doclayout_yolo import YOLOv10
import sys
import json

from pathlib import Path

## 2
# ruleaza local DocLayout-YOLO pe CPU si salveaza coordonatele detectate în JSON.

MODEL_PATH = "models/doclayout_yolo_docstructbench_imgsz1024.pt"

model = YOLOv10(MODEL_PATH)

image_path = sys.argv[1]        ## detectFigures.py primește pathul

results = model.predict(
    source=image_path,
    imgsz=1024,
    conf=0.25,
    device="cpu",
    verbose=False,
    save=True,
    project="figureDetection/output",
    name="detections",
    exist_ok=True
)

detections = []

for result in results:
    for box in result.boxes:
        class_id = int(box.cls[0])
        class_name = result.names[class_id]
    

        detections.append({
            "class": class_name,
            "confidence": float(box.conf[0]),
            "bbox": box.xyxy[0].tolist()
        })

# print(json.dumps(detections, indent=2))

output_dir = Path("figureDetection/output/json")        # --> rezultatele YOLO vor fi salvate într-un JSON.
output_dir.mkdir(parents=True, exist_ok=True)

output_path = output_dir / f"{Path(image_path).stem}.json"

with open(output_path, "w", encoding="utf-8") as f:
    json.dump(detections, f, indent=2)

print(f"Detections saved to {output_path}")     