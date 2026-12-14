import type {ParsedProblem, ParsedSubpoint, ParsedHypothesis} from "./models/ParsedProblem.js";
import fs from "node:fs/promises";
import { readdir } from "node:fs/promises";
import path from "node:path";
import { MARKDOWN_DIR } from "./config.js";

import {
  buildDatasetRecord,
  type ProblemMetadata
} from "./datasetBuilder.js";

import { associateFigures } from "./associateFigures.js";
import { extractFigureCaption } from "./associateFigures.js";
import { saveDatasetImages } from "./saveDatasetImages.js";

const metadata: ProblemMetadata = {
  materie: "fizica",
  sursa_url: "",
  fisier_sursa: "2025_ONF_10_subiect.pdf",
  licenta: ""
};

const sectionRegex = /(?:^|\n)[ \t]*(?:#{1,6}[ \t]*)?(?:(?:[IVX]+|\d+)[ \t]*)?([A-Z])[ \t]*[.)][ \t]*(?:\([ \t]*\d+(?:[,.]\d+)?[ \t]*(?:p\.?|puncte?)[ \t]*\))?/g;

  const SUBPOINT_REGEX = /(?:^|[\s;])([a-h])[.)]\s+(?=[A-ZĂÂÎȘȚ])/g;
  const HYPOTHESIS_REGEX = /(?:^|\s)(i{1,3}|iv|v)\)\s+/gi;
const FINAL_REQUIREMENT_REGEX =
  /(?:^|\n)[ \t]*demonstreaz[ăa](?=\s|$)/i;

const PROFESSOR_REGEX =
  /\bProf\.?\s+(?:dr\.?\s+)?([A-ZĂÂÎȘŞȚŢÄÖÜ-]+(?:\s+[A-ZĂÂÎȘŞȚŢÄÖÜ-]+)*\s+[A-ZĂÂÎȘŞȚŢÄÖÜ][a-zăâîșşțţäöü-]+(?:-[A-ZĂÂÎȘŞȚŢÄÖÜ]?[a-zăâîșşțţäöü-]+)*)/gu;


const AUTHORS_REGEX =
  /Subiect(?:e|ele)\s+(?:au\s+fost\s+)?propuse\s+de\s*:/i;

function parseMarkdown(markdown: string, competition: "ONF" | "OJF", year: number
): ParsedProblem[] {
  const problems: ParsedProblem[] = [];

  // 1. Extragerea metadatelor din antet
  const anMatch = markdown.match(/\b(19\d{2}|20\d{2})\b/);
  // const an = anMatch ? Number(anMatch[1]) : 0;
  const an = year;

  // Observație: regexul poate identifica orice an din text. Ideal, căutarea se va face doar în antet, pentru a nu extrage un an menționat într-o problemă.

  const olimpiadaMatch = markdown.match(
    /Olimpiada\s+(?:Națională\s+)?de\s+Fizică/i,
  );
  const olimpiada = olimpiadaMatch?.[0] ?? "";
  // Acest regex acceptă și variantele cu diacritice dacă normalizăm textul înainte.

  const clasaMatch = markdown.match(
    /\bClasa\s+(?:a\s+)?(VIII|VII|VI|V|IX|XII|XI|X|1[0-2]|[5-9])(?:-a)?\b/i,
  );

  const romanToNumber: Record<string, number> = {
    V: 5,
    VI: 6,
    VII: 7,
    VIII: 8,
    IX: 9,
    X: 10,
    XI: 11,
    XII: 12,
  };

  const clasaRaw = clasaMatch?.[1]?.toUpperCase();
  const clasa = clasaRaw ? (romanToNumber[clasaRaw] ?? Number(clasaRaw)) : 0;
  // Atenție: ordinea alternativelor romane contează. VIII trebuie verificat înainte de VI, de exemplu.

  // etapa competiției
  const etapaMatch = markdown.match(
    /\b(?:Etapa\s+)?(județeană|judeteana|națională|nationala)\b/i,
  );

  const etapaRaw = etapaMatch?.[1]
    ?.toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  // const etapa =
  //   etapaRaw === "judeteana"
  //     ? "judeteana"
  //     : etapaRaw === "nationala"
  //       ? "nationala"
  //       : undefined;

  const etapa: ParsedProblem["etapa"] =
  competition === "ONF" ? "nationala" : "judeteana";
  //Dacă etapa nu apare explicit, putem utiliza competition din argumentele scraperului.

  //proba teoretică
  const probaMatch = markdown.match(/\bProba\s+teoretic[ăa]\b/i);
  const probaTeoretica = Boolean(probaMatch);

  // 2. IDENTIFICAREA SUBIECTELOR///////////
  const SUBJECT_REGEX = /^\s*(?:#{1,6}\s*)?(?:Subiectul(?:\s+nr\.?)?|Problema)\s*([IVX]+|\d+)\s*(?:[.:)\-–])?/gim;
  // Fiecare rezultat conține: match[0]: marcajul complet. |  match[1]: numărul roman sau arab. |  match.index: poziția în Markdown.
  // Putem folosi aceste poziții pentru a delimita subiectele.




const subjectMatches = [
  ...markdown.matchAll(SUBJECT_REGEX)
];

const sections = subjectMatches.map((match, index) => {
  const start = match.index!;

  const end = subjectMatches[index + 1]?.index
    ?? markdown.length;

  return markdown.slice(start, end).trim();
});

console.log(
  subjectMatches.map(match => ({
    text: match[0],
    numar: match[1]
  }))
);

  //// păstrăm integral conținutul fiecărui subiect, inclusiv secțiunile A, B, C și formulele.

  /// Limitare: acest regex presupune că marcajul subiectului apare la începutul unei linii.
  // Pentru documentele cu numerotare simplă 1., 2., 3., vom avea nevoie de o regulă contextuală separată.

  // 3. TITLUL SUBIECTULUI
const titleRegex =
  /^(?:#{1,6}\s*)?(?:Subiectul(?:\s+nr\.?)?|Problema)\s+(?:[IVX]+|\d+)[^\r\n]*\r?\n\s*#{1,6}[ \t]+([^\r\n]+)/im;  

  // AUTHORS X
  const autori = extractAuthors(markdown);


  for (const section of sections) {
    const titleMatch = section.match(titleRegex);

    const titlu = titleMatch?.[1]?.replace(/\(\s*\d+(?:[,.]\d+)?\s*(?:p|puncte?)\s*\)/gi, "").trim() || null;

    // 4. Extragerea punctajului
    const pointsRegex = /\(\s*(\d+(?:[,.]\d+)?)\s*(?:p\.?|puncte?)\s*\)/gi;
    const pointsMatches = [...section.matchAll(pointsRegex)];

    const punctaje = pointsMatches.map((match) => Number(match[1]?.replace(",", ".") ?? 0));


  // 5. Identificarea secțiunilor A, B, C
  // const sectionRegex = /(?:^|\n)[ \t]*(?:#{1,6}[ \t]*)?(?:(?:[IVX]+|\d+)[ \t]*)?([A-Z])[ \t]*[.)][ \t]*(?:\([ \t]*\d+(?:[,.]\d+)?[ \t]*(?:p\.?|puncte?)[ \t]*\))?/g;    
  const sectionMatches = [
  ...section.matchAll(sectionRegex)
];

// 6. Identificarea subpunctelor
  const subpointRegex = /(?:^|\n)\s*(?:#{1,6}\s*)?([a-z]|\d+)\s*[.)]\s+/gm;     //Acesta este potrivit pentru subpunctele care încep pe linii separate.
  const subpointMatches = [
  ...section.matchAll(subpointRegex)
];

const inlineSubpointRegex = /(?:^|[;:]\s+)([a-z])\s*[.)]\s+/gm;     // -- pentru subpuncte în interiorul paragrafelor

const index = sections.indexOf(section);

const subjectNumber = subjectMatches[index]?.[1];

if (!subjectNumber) {
  throw new Error("Numarul subiectului nu a putut fi identificat.");
}

const nrProblema = parseSubjectNumber(subjectNumber);

if (!etapa) {
  throw new Error("Etapa competiției nu a fost identificată.");
}

// 7. identificarea AUTORILOR
const authorsMatch = section.match(AUTHORS_REGEX);
const enunt = authorsMatch?.index !== undefined ? section.slice(0, authorsMatch.index).trim() : section;

const subpuncte = extractSections(enunt);

if (subpuncte.length === 0) {
  const { subpuncte: directSubpoints } = extractSubpoints(enunt);
  subpuncte.push(...directSubpoints);
}
const problem: ParsedProblem = {
  an,
  etapa,
  clasa,
  nr_problema: nrProblema,
  titlu,
  enunt,
  subpuncte,
  autori,
};

problems.push(problem);
  }



// 7. Identificarea autorilor
// "Subiectele au fost propuse de:..."

      //NOTE: Trebuie mai întâi să vedem cum sunt formatați autorii în documentele reale.

const authorsMatch = AUTHORS_REGEX.exec(markdown);

const autoriRaw = authorsMatch
  ? markdown.slice(authorsMatch.index + authorsMatch[0].length).trim()
  : "";


// 8. Identificarea subsolului
// IMPORTANT: Subsolul marchează sfârșitul unei pagini, nu sfârșitul unui subiect. --> Nu vom încheia automat subiectul când întâlnim această expresie.
const footerRegex = /^.*\bsecretizeaz[ăa]\b.*$/gim;

// 9. Identificarea foilor de răspuns
const answerSheetRegex = /^\s*(?:#{1,6}\s*)?Foaie\s+de\s+r[ăa]spuns\s*$/im;     //- -> Dacă identificăm această expresie, marcăm pagina ca posibilă foaie de răspuns.

// 10. Păstrarea formulelor
const latexRegex = /\$\$[\s\S]*?\$\$|\$(?:\\.|[^$\\])+\$/g;      //Acesta identifică formule delimitate prin $...$ și $$...$$.   -- NU acoperă toate formele LaTeX, precum \(...\) sau \[...\], și nici formulele deteriorate de OCR.


console.log(
  problems.map(problem => ({
    nr_problema: problem.nr_problema,
    titlu: problem.titlu,
    lungime_enunt: problem.enunt.length
  }))
);


  return problems;
}


function parseSubjectNumber(value: string): number {
  const romanToNumber: Record<string, number> = {
    I: 1,
    II: 2,
    III: 3,
    IV: 4,
    V: 5
  };

  return romanToNumber[value.toUpperCase()] ?? Number(value);
}


const markdown = await fs.readFile(
  path.join(MARKDOWN_DIR, "2025", "ONF", "10", "2025_ONF_10_subiect.md"),
  "utf-8"
);

const normalizedMarkdown = markdown
  .replace(/<\/(?:td|th)>/gi, " ")
  .replace(/<\/tr>/gi, "\n")
  .replace(/<[^>]+>/g, "")
  .replace(/&nbsp;|&#32;/gi, " ");


const cleanedMarkdown = cleanMarkdown(normalizedMarkdown);
const problems = parseMarkdown(cleanedMarkdown, "ONF", 2025);
for (const problem of problems) {
  problem.clasa = 10;
}


const cropsDir = path.join(
  process.cwd(),
  "figureDetection",
  "output",
  "crops"
);

const files = await readdir(cropsDir);

const figures: { path: string; caption: string }[] = [];

for (const file of files) {
  if (!/^2025_ONF_10_subiect-\d+_fig\d+\.png$/.test(file)) {
    continue;
  }

  const imagePath = path.join(cropsDir, file);
  const caption = await extractFigureCaption(imagePath);

  if (!caption) continue;

  figures.push({
    path: imagePath,
    caption,
  });
}

console.log("Figures:", figures);

const problemsWithFigures = associateFigures(problems, figures);

const problemsWithSavedImages =
  await saveDatasetImages(problemsWithFigures);

const records = problemsWithSavedImages.map(problem =>
  buildDatasetRecord(problem, metadata)
);


// console.log(
//   problemsWithFigures.map(problem => ({
//     nr_problema: problem.nr_problema,
//     imagini: problem.imagini,
//     are_figura: problem.are_figura
//   }))
// );


const outputPath = path.join(
  process.cwd(),
  "downloads",
  "dataset",
  "2025",
  "ONF",
  "10",
  "2025_ONF_10_subiect.jsonl"
);

// console.log(
//   problems.map(problem => ({
//     nr_problema: problem.nr_problema,
//     inceput: problem.enunt.slice(0, 200),
//     sfarsit: problem.enunt.slice(-300)
//   }))
// );





function cleanMarkdown(markdown: string): string {
  return markdown
    .replace(/\r\n?/g, "\n")
    // Eliminăm antetul ministerului și al olimpiadei
    .replace(
      /^#{0,6}\s*MINISTERUL\s+EDUCA[ȚŢT]IEI[^\r\n]*/gim,
      ""
    )
    .replace(
  /^[ \t]*Proba\s+teoretic[ăa][ \t]*$/gim,
  ""
)

    // Eliminăm linia cu clasa
    .replace(
      /^\s*Clasa\s+a\s+(?:[IVX]+|\d+)-a\s*$/gim,
      ""
    )

    // Eliminăm numărul paginii
    .replace(
      /^\s*Pagina\s+\d+\s+din\s+\d+\s*$/gim,
      ""
    )

    // Eliminăm instrucțiunile administrative 1-5
    .replace(
      /^\s*[1-5]\.\s*(?:Fiecare dintre subiectele|În cadrul unui subiect|Durata probei|Elevii au dreptul|Fiecare subiect se notează)[^\r\n]*/gim,
      ""
    )

    // Eliminăm liniile goale în exces
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}


function extractSections(subjectText: string): ParsedSubpoint[] {
  const normalizedText = normalizeSectionMarkers(subjectText);

  const matches = [
  ...normalizedText.matchAll(sectionRegex)
].filter(match => {
  const start = match.index! + match[0].length;

  const restOfLine = normalizedText
    .slice(start)
    .split("\n")[0]
    ?.trim() ?? "";

  const hasPoints =
    /\(\s*\d+(?:[,.]\d+)?\s*(?:p\.?|puncte?)\s*\)/i
      .test(restOfLine);

  const looksLikeFormula =
    /^[A-Za-z]{1,3}\s*\(\d+\)/.test(restOfLine);

  return hasPoints || !looksLikeFormula;
});

  const sections: ParsedSubpoint[] = [];

  for (let i = 0; i < matches.length; i++) {
    const match = matches[i];

    if (!match) continue;

    const identificator = match[1];

    if (!identificator) continue;

    const start = match.index + match[0].length;

    const end = matches[i + 1]?.index ?? normalizedText.length;

    const sectionText = normalizedText.slice(start, end).trim();

    const { context, subpuncte } = extractSubpoints(sectionText);

    const ipoteze = extractHypotheses(sectionText);


    sections.push({
  identificator,
  enunt: context,
  subpuncte,
  ipoteze
});
  }

  return sections;
}

/////// EXTRAGERE IPOTEZE /////

function extractHypotheses(sectionText: string): ParsedHypothesis[] {
  const hypothesisContextRegex =
    /\b(?:următoarele|urmatoarele)\s+ipoteze\b/i;   // caută verbul demonstrează la începutul unei linii.

  if (!hypothesisContextRegex.test(sectionText)) {
    return [];
  }

  const matches = [
    ...sectionText.matchAll(HYPOTHESIS_REGEX)
  ];

  const ipoteze: ParsedHypothesis[] = [];

  for (let i = 0; i < matches.length; i++) {
    const match = matches[i];

    if (!match?.[1] || match.index === undefined) {
      continue;
    }

    const start = match.index + match[0].length;
    let end = matches[i + 1]?.index ?? sectionText.length;

// Verificăm dacă suntem la ultima ipoteză
if (i === matches.length - 1) {
  const remainingText = sectionText.slice(start);

  const requirementMatch = remainingText.match(FINAL_REQUIREMENT_REGEX);
console.log("Cerință găsită:", requirementMatch?.[0]);
  if (requirementMatch?.index !== undefined) {
    end = start + requirementMatch.index;
  }
}

    const enunt = sectionText.slice(start, end).trim();

    ipoteze.push({
      identificator: match[1].toLowerCase(),
      enunt
    });
  }

  return ipoteze;
}


function normalizeSectionMarkers(text: string): string {
  return text.replace(
    /((?:Subiectul(?:\s+nr\.?)?|Problema)\s+(?:[IVX]+|\d+)\s*\(\s*\d+(?:[,.]\d+)?\s*(?:p\.?|puncte?)\s*\))\s+([A-Z][.)])/gi,
    "$1\n$2"
  );
}


function extractSubpoints(sectionText: string): {context: string; subpuncte: ParsedSubpoint[];} {
  const matches = [...sectionText.matchAll(SUBPOINT_REGEX)];

  const subpuncte: ParsedSubpoint[] = [];

  if (matches.length === 0) {
    return {
      context: sectionText.trim(),
      subpuncte
    };
  }

  const firstMatch = matches[0];

  if (!firstMatch || firstMatch.index === undefined) {
    return {
      context: sectionText.trim(),
      subpuncte
    };
  }

  const context = sectionText
    .slice(0, firstMatch.index)
    .trim();

  for (let i = 0; i < matches.length; i++) {
    const match = matches[i];

    if (!match || match.index === undefined || !match[1]) {
      continue;
    }

    const start = match.index + match[0].length;
    const end = matches[i + 1]?.index ?? sectionText.length;
    const enunt = sectionText.slice(start, end).trim();

    subpuncte.push({
      identificator: match[1],
      enunt
    });
  }

  return {
    context,
    subpuncte
  };
}



///// EXTRAGERE AUTORI
function extractAuthors(markdown: string): string[] {
  const authorsMatch = markdown.match(AUTHORS_REGEX);

  if (!authorsMatch || authorsMatch.index === undefined) {
    return [];
  }

  const authorsText = markdown.slice(
    authorsMatch.index + authorsMatch[0].length
  );

  const matches = [...authorsText.matchAll(PROFESSOR_REGEX)];

  return matches
    .map(match => match[1]?.trim())
    .filter((name): name is string => Boolean(name));
}

// console.log(
//   JSON.stringify(
//     problems.map(problem => ({
//       nr_problema: problem.nr_problema,
//       sectiuni: problem.subpuncte?.map(section => ({
//         identificator: section.identificator,
//         lungime_context: section.enunt.length,
//         subpuncte: section.subpuncte?.map(subpoint => ({
//           identificator: subpoint.identificator,
//           inceput: subpoint.enunt.slice(0, 80),
//           sfarsit: subpoint.enunt.slice(-80)
//         }))
//       }))
//     })),
//     null,
//     2
//   )
// );


// console.log(
//   JSON.stringify(
//     problems.map(problem => ({
//       nr_problema: problem.nr_problema,
//       sectiuni: problem.subpuncte?.map(section => ({
//         identificator: section.identificator,
//         subpuncte: section.subpuncte?.map(s => s.identificator),
//         // ipoteze: section.ipoteze?.map(i => ({
//         //   identificator: i.identificator,
//         //   enunt: i.enunt.slice(0, 100)
//         // }))

//         ipoteze: section.ipoteze?.map(i => ({
//         identificator: i.identificator,
//         enunt: i.enunt
// }))
//       }))
//     })),
//     null,
//     2
//   )
// );


// const sectionC = problems
//   .find(p => p.nr_problema === 3)
//   ?.subpuncte?.find(s => s.identificator === "C");

// console.log(
//   JSON.stringify({
//     enunt: sectionC?.enunt,
//     ipoteze: sectionC?.ipoteze
//   }, null, 2)
// );


async function saveToJSONL(
  records: ReturnType<typeof buildDatasetRecord>[],
  outputPath: string
): Promise<void> {
  await fs.mkdir(path.dirname(outputPath), {
    recursive: true
  });

  const jsonl = records
    .map(record => JSON.stringify(record))
    .join("\n");

  await fs.writeFile(
    outputPath,
    jsonl + "\n",
    "utf-8"
  );
  console.log("JSONL salvat la:", outputPath);
}

// console.log(
//   JSON.stringify(
//     problems.map(problem => ({
//       nr_problema: problem.nr_problema,
//       autori: problem.autori
//     })),
//     null,
//     2
//   )
// );


await saveToJSONL(records, outputPath);

// console.log(`JSONL salvat: ${outputPath}`);


// const caption = await extractFigureCaption(
//   "figureDetection/output/crops/2025_ONF_10_subiect-6_fig2.png"
// );

// console.log("Caption:", caption);

