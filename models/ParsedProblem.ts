

export interface ParsedProblem {
  an: number;
  judet?: string;
  etapa: "locala" | "judeteana" | "nationala";
  clasa: number;

  nr_problema: number;
  titlu?: string | null;
  enunt: string;

  subpuncte?: ParsedSubpoint[];

  autori?: string[];
  imagini?: string[];
  are_figura?: boolean;

  sursa_originala?: string;
}

export interface ParsedSubpoint {
  identificator: string;
  enunt: string;
  subpuncte?: ParsedSubpoint[];
    ipoteze?: ParsedHypothesis[];

}

export interface ParsedHypothesis {
  identificator: string;
  enunt: string;
}