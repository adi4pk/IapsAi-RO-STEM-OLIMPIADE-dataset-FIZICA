import argparse
import json
import subprocess
import sys
from pathlib import Path


PROJECT_ROOT = Path(__file__).resolve().parent.parent
FIGURE_DIR = PROJECT_ROOT / "figureDetection"

### SCRIPT ###

# stabileste caile catre cele doua fisiere Python.
DETECT_SCRIPT = FIGURE_DIR / "detectFigures.py"
CROP_SCRIPT = FIGURE_DIR / "cropFigures.py"

JSON_DIR = FIGURE_DIR / "output" / "json"
STATE_DIR = FIGURE_DIR / "output" / "state"


## 1
## Procesarea paginilor cu subprocess reîncarcă modelul YOLO pentru fiecare imagine.

def processFigures(input_dir, force=False):
    input_dir = Path(input_dir).resolve()

    if not input_dir.is_dir():
        raise FileNotFoundError(
            f"Input directory not found: {input_dir}"
        )

    STATE_DIR.mkdir(parents=True, exist_ok=True)

    png_files = sorted(input_dir.rglob("*.png"))

    processed = 0
    skipped = 0
    failed = 0
    total_figures = 0

    print(f"Found {len(png_files)} PNG files")

    for index, image_path in enumerate(png_files, start=1):
        relative_path = image_path.relative_to(input_dir)

        # Identificator unic pentru pagina procesata.
        page_id = relative_path.with_suffix("").as_posix().replace("/", "__")

        json_path = JSON_DIR / f"{image_path.stem}.json"
        state_path = STATE_DIR / f"{page_id}.json"

        print(f"\n[{index}/{len(png_files)}] {relative_path}")

        if state_path.exists() and not force:
            print("Skipped: already processed")
            skipped += 1
            continue

        try:
            # 1. Detectare YOLO
            subprocess.run(
                [
                    sys.executable,
                    str(DETECT_SCRIPT),
                    str(image_path)
                ],
                cwd=PROJECT_ROOT,
                check=True,
                capture_output=True,
                text=True
            )

            # 2. Decupare figuri
            crop_result = subprocess.run(
                [
                    sys.executable,
                    str(CROP_SCRIPT),
                    str(image_path),
                    str(json_path)
                ],
                cwd=PROJECT_ROOT,
                check=True,
                capture_output=True,
                text=True
            )

            # cropFigures.py afiseaza momentan mesaje de debug.
            # Ultimul bloc JSON reprezinta lista figurilor salvate.
            output = crop_result.stdout
            json_start = output.rfind("\n[")

            if json_start == -1:
                json_start = output.find("[")

            if json_start == -1:
                raise ValueError("Missing crop results")

            figures = json.loads(output[json_start:].strip())

            if not isinstance(figures, list):
                raise ValueError("Invalid crop results")

            # 3. Salvam starea paginii
            with open(state_path, "w", encoding="utf-8") as f:
                json.dump(
                    {
                        "source": str(relative_path),
                        "status": "completed",
                        "figures": figures
                    },
                    f,
                    indent=2
                )

            processed += 1
            total_figures += len(figures)

            print(f"Completed: {len(figures)} figures")

        except (subprocess.CalledProcessError, ValueError) as error:
            failed += 1
            print(f"Failed: {error}")

            if isinstance(error, subprocess.CalledProcessError):
                print(error.stderr)

    print("\nProcessing summary")
    print(f"Processed pages: {processed}")
    print(f"Skipped pages: {skipped}")
    print(f"Failed pages: {failed}")
    print(f"Extracted figures: {total_figures}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()

    parser.add_argument(
        "input_dir",
        help="Directory containing PNG pages"
    )

    parser.add_argument(
        "--force",
        action="store_true",
        help="Reprocess already completed pages"
    )

    args = parser.parse_args()

    processFigures(args.input_dir, args.force)