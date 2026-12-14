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

  const escapedCaption = caption.replace(
    /[.*+?^${}()|[\]\\]/g,
    "\\$&"
  );

  const captionRegex = new RegExp(
    `\\b${escapedCaption}\\b`,
    "i"
  );

  const isReferenced = captionRegex.test(problem.enunt);

  if (isReferenced && !images.includes(figure.path)) {
    images.push(figure.path);
  }
}






    return {
      ...problem,
      imagini: images,
      are_figura: images.length > 0 || problem.are_figura === true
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