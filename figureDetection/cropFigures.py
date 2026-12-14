import json
import sys
from pathlib import Path
from PIL import Image


def cropFigures(image_path, detections_path):
    image_path = Path(image_path)
    detections_path = Path(detections_path)

    with open(detections_path, "r", encoding="utf-8") as f:
        detections = json.load(f)
    print("Total detections:", len(detections))
    print("Classes:", [d["class"] for d in detections])

    output_dir = Path("figureDetection/output/crops")
    output_dir.mkdir(parents=True, exist_ok=True)

    padding = 25

    with Image.open(image_path) as image:
        image_width, image_height = image.size

        # Excludem provizoriu regiunea superioara a paginii.
        header_limit = image_height * 0.13

        figures = [
            detection
            for detection in detections
            if detection["class"] == "figure"
            and detection["bbox"][1] > header_limit
        ]

        print("Image height:", image_height)
        print("Header limit:", header_limit)
        print("Figures after filtering:", len(figures))

        captions = [
            detection
            for detection in detections
            if detection["class"] == "figure_caption"
        ]

        # Ordonam figurile de sus in jos.
        figures.sort(key=lambda fig: fig["bbox"][1])

        used_captions = set()
        saved_figures = []

        for index, figure in enumerate(figures, start=1):
            x1, y1, x2, y2 = figure["bbox"]

            # Cautam legenda aflata sub figura.
            best_caption = None
            best_caption_index = None
            best_distance = float("inf")

            for caption_index, caption in enumerate(captions):
                if caption_index in used_captions:
                    continue

                cx1, cy1, cx2, cy2 = caption["bbox"]

                distance = cy1 - y2

                horizontal_overlap = max(
                    0,
                    min(x2, cx2) - max(x1, cx1)
                )

                if (
                    0 <= distance <= 80
                    and horizontal_overlap > 0
                    and distance < best_distance
                ):
                    best_caption = caption
                    best_caption_index = caption_index
                    best_distance = distance

            # Extindem decupajul pentru legenda asociata.
            if best_caption is not None:
                cx1, cy1, cx2, cy2 = best_caption["bbox"]

                x1 = min(x1, cx1)
                y2 = max(y2, cy2)
                x2 = max(x2, cx2)

                used_captions.add(best_caption_index)

            # Adaugam padding si respectam limitele imaginii.
            x1 = max(0, int(x1 - padding))
            y1 = max(0, int(y1 - padding))
            x2 = min(image_width, int(x2 + padding + 1))
            y2 = min(image_height, int(y2 + padding + 1))

            if x2 <= x1 or y2 <= y1:
                continue

            cropped_image = image.crop((x1, y1, x2, y2))

            output_path = (
                output_dir / f"{image_path.stem}_fig{index}.png"
            )

            cropped_image.save(output_path)

            saved_figures.append({
                "file": str(output_path),
                "bbox": [x1, y1, x2, y2],
                "confidence": figure["confidence"]
            })

    return saved_figures


if __name__ == "__main__":
    if len(sys.argv) != 3:
        print(
            "Usage: python cropFigures.py <image_path> <detections_json>"
        )
        sys.exit(1)

    image_path = sys.argv[1]
    detections_path = sys.argv[2]

    results = cropFigures(image_path, detections_path)

    print(json.dumps(results, indent=2))