import type { ParsedProblem } from "./models/ParsedProblem.js";

export interface ProblemMetadata {
  materie: "fizica";
  sursa_url: string;
  fisier_sursa: string;
  licenta: string;
}

export function buildDatasetRecord(
  problem: ParsedProblem,
  metadata: ProblemMetadata
  
) {
  const etapaCod =
    problem.etapa === "nationala" ? "onf" : "ojf";

  const id =
    `fizica-${problem.an}-${etapaCod}-${problem.clasa}-p${problem.nr_problema}`;

    // Detectăm referințele la figuri din enunț
  const areFigura = /\bfigur[ăa]\s*[IVXIl1-9]+\s*[.,]?\s*\d+/i.test(problem.enunt);


  return {
    id,
    materie: metadata.materie,

    an: problem.an,
    clasa: problem.clasa,
    etapa: problem.etapa,
    nr_problema: problem.nr_problema,

    titlu: problem.titlu ?? null,
    enunt: problem.enunt,

    subpuncte: problem.subpuncte ?? [],

    autori: problem.autori ?? [],
    imagini: problem.imagini ?? [],
    are_figura: problem.are_figura ?? areFigura,
    sursa_url: metadata.sursa_url,
    fisier_sursa: metadata.fisier_sursa,
    sursa_originala: problem.sursa_originala ?? "cnic",
    licenta: metadata.licenta
  };
}