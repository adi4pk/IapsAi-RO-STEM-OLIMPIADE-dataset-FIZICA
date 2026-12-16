import json
import sys
from pathlib import Path
from PIL import Image


def cropFigures(image_path, detections_path):
    image_path = Path(image_path)
    detections_path = Path(detections_path)

    with open(detections_path, "r", encoding="utf-8") as f:
        detections = json.load(f)

    output_dir = Path("figureDetection/output/crops")
    output_dir.mkdir(parents=True, exist_ok=True)

    captions_dir = Path("figureDetection/output/captions")
    captions_dir.mkdir(parents=True, exist_ok=True)

    padding = 25
    saved_figures = []

    with Image.open(image_path) as image:
        image_width, image_height = image.size

        header_limit = image_height * 0.13

        # 1. Identificarea figurilor
        figures = [
            detection
            for detection in detections
            if detection["class"] == "figure"
            and detection["bbox"][1] > header_limit
        ]

        # 2. Identificarea legendelor
        captions = [
            detection
            for detection in detections
            if detection["class"] == "figure_caption"
        ]

        # Excludem legendele din partea inferioara a paginii
        captions = [
            caption
            for caption in captions
            if caption["bbox"][1] < image_height * 0.90
        ]

        # 3. Salvarea legendelor detectate
        for index, caption in enumerate(captions, start=1):
            cx1, cy1, cx2, cy2 = caption["bbox"]

            caption_crop = image.crop((
                max(0, int(cx1 - 10)),
                max(0, int(cy1 - 10)),
                min(image_width, int(cx2 + 10)),
                min(image_height, int(cy2 + 10))
            ))

            caption_crop.save(
                captions_dir
                / f"{image_path.stem}_caption{index}.png"
            )

        print("Detected captions:", len(captions))
        print("Caption boxes:", [c["bbox"] for c in captions])

        # 4. Ordonarea figurilor de sus in jos
        figures.sort(key=lambda fig: fig["bbox"][1])

        used_captions = set()

        # 5. Procesarea fiecarei figuri
        for index, figure in enumerate(figures, start=1):
            x1, y1, x2, y2 = figure["bbox"]

            best_caption = None
            best_caption_index = None
            best_distance = float("inf")

            # Cautam legenda cea mai apropiata sub figura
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

            # 6. Salvam legenda asociata si o includem in figura
            if best_caption is not None:
                cx1, cy1, cx2, cy2 = best_caption["bbox"]

                caption_crop = image.crop((
                    max(0, int(cx1 - 10)),
                    max(0, int(cy1 - 10)),
                    min(image_width, int(cx2 + 10)),
                    min(image_height, int(cy2 + 10))
                ))

                caption_path = (
                    captions_dir
                    / f"{image_path.stem}_fig{index}_caption.png"
                )

                caption_crop.save(caption_path)

                # Extindem figura pentru a include legenda
                x1 = min(x1, cx1)
                y2 = max(y2, cy2)
                x2 = max(x2, cx2)

                used_captions.add(best_caption_index)

            # 7. Aplicam padding-ul de 25 px
            x1 = max(0, int(x1 - padding))
            y1 = max(0, int(y1 - padding))
            x2 = min(image_width, int(x2 + padding + 1))
            y2 = min(image_height, int(y2 + padding + 1))

            # Verificam coordonatele
            if x2 <= x1 or y2 <= y1:
                continue

            # 8. Decupam figura
            cropped_image = image.crop((x1, y1, x2, y2))

            output_path = (
                output_dir
                / f"{image_path.stem}_fig{index}.png"
            )

            cropped_image.save(output_path)

            # 9. Retinem informatiile despre figura
            saved_figures.append({
                "file": str(output_path),
                "bbox": [x1, y1, x2, y2],
                "confidence": figure["confidence"]
            })

    return saved_figures


if __name__ == "__main__":
    if len(sys.argv) != 3:
        print(
            "Usage: python cropFigures.py "
            "<image_path> <detections_json>"
        )
        sys.exit(1)

    image_path = sys.argv[1]
    detections_path = sys.argv[2]

    results = cropFigures(image_path, detections_path)

    print(json.dumps(results, indent=2))