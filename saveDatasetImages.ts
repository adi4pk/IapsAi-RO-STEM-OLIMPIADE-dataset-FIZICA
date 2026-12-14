import fs from "node:fs/promises";
import path from "node:path";

import type { ParsedProblem } from "./models/ParsedProblem.js";

export async function saveDatasetImages(
  problems: ParsedProblem[]
): Promise<ParsedProblem[]> {
  const datasetDir = path.join(
    process.cwd(),
    "downloads",
    "dataset"
  );

  const updatedProblems: ParsedProblem[] = [];

  for (const problem of problems) {
    const images: string[] = [];

    for (const imagePath of problem.imagini ?? []) {
      const competition =
        problem.etapa === "nationala" ? "ONF" : "OJF";

      const relativePath = path.posix.join(
        "images",
        String(problem.an),
        competition,
        String(problem.clasa),
        path.basename(imagePath)
      );

      const destination = path.join(
        datasetDir,
        ...relativePath.split("/")
      );

      await fs.mkdir(path.dirname(destination), {
        recursive: true
      });

      await fs.copyFile(imagePath, destination);

      images.push(relativePath);
    }

    updatedProblems.push({
      ...problem,
      imagini: images,
      are_figura:
        images.length > 0 || problem.are_figura === true
    });
  }

  return updatedProblems;
}
