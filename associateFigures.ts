import type { ParsedProblem } from "./models/ParsedProblem.js";
import { pngToMarkdown } from "./pngToMarkdown.js";


export function associateFigures(
  problems: ParsedProblem[],
  figures: { path: string; caption: string }[]
): ParsedProblem[] {

  return problems.map(problem => {
    const images = [...(problem.imagini ?? [])];

    for (const figure of figures) {

      const caption = figure.caption.trim();

      // 1. Dacă imaginea are caption, folosim asocierea existentă
      if (caption) {
        const escapedCaption = caption.replace(
          /[.*+?^${}()|[\]\\]/g,
          "\\$&"
        );

        const captionRegex = new RegExp(
          `\\b${escapedCaption}\\b`,
          "i"
        );

        if (captionRegex.test(problem.enunt)) {
          if (!images.includes(figure.path)) {
            images.push(figure.path);
          }
        }

        continue;
      }

      // 2. Fallback pentru imaginile fără caption
      const filename = figure.path.split(/[\\/]/).pop() ?? "";

      const match = filename.match(
        /_subiect-(\d+)_fig\d+\.png$/
      );

      if (!match) continue;

      const pageNumber = Number(match[1]);

      // Asociere temporară: pagina = numărul problemei
      if (pageNumber === problem.nr_problema) {
        if (!images.includes(figure.path)) {
          images.push(figure.path);
        }
      }
    }

    return {
      ...problem,
      imagini: images,
      are_figura: images.length > 0
    };
  });
}


export async function extractFigureCaption(
  imagePath: string
): Promise<string | null> {
  const markdown = await pngToMarkdown(imagePath);

  const match = markdown.match(
    /\bfigur[ăa]\s*(?:[IVX]+[.,]?\d+|[A-Z]\d+|\d+)\b/i
  );

  return match?.[0] ?? null;
}