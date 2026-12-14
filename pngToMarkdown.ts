import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { readdir, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { getDirectory } from "./util.js";

const execFileAsync = promisify(execFile);


// Converteste png in markdown cu Indra OCR
export async function pngToMarkdown(pngPath: string): Promise<string> {
    const { stdout, stderr } = await execFileAsync(
        "indra-ocr",
        [pngPath, "--math"],
        {
            encoding: "utf8",
            env: {
                ...process.env,
                PYTHONIOENCODING: "utf-8"
            }
        }
    );

    if (stderr) {
        console.error(stderr);
    }

    return stdout;
}


// Proceseaza toate png-urile care apartin de un singur .PDF
async function pngFolderToMarkdown(
    year: number,
    grade: number,
    competition: string
): Promise<string> {

    const pngDirectory = getDirectory(
        year,
        grade,
        competition,
        "png"
    );

    const files = await readdir(pngDirectory);

    const pngFiles = files
        .filter(file => file.toLowerCase().endsWith(".png"))
        .sort((a, b) => {
            const pageA = Number(a.match(/-(\d+)\.png$/i)?.[1] ?? 0);
            const pageB = Number(b.match(/-(\d+)\.png$/i)?.[1] ?? 0);

            return pageA - pageB;
        });

    if (pngFiles.length === 0) {
        throw new Error(`No PNG files found in ${pngDirectory}`);
    }

    let markdown = "";

    for (const file of pngFiles) {

        const pngPath = path.join(pngDirectory, file);

        console.log(`Processing: ${file}`);

        const pageMarkdown = await pngToMarkdown(pngPath);

        markdown += pageMarkdown + "\n\n";
    }

    return await saveMarkdown(
        markdown,
        year,
        grade,
        competition
    );
}


// salveaza documentul markdown
async function saveMarkdown(
    markdown: string,
    year: number,
    grade: number,
    competition: string
): Promise<string> {

    const outputDirectory = getDirectory(
        year,
        grade,
        competition,
        "markdown"
    );

    await mkdir(outputDirectory, { recursive: true });

    const fileName =
        `${year}_${competition}_${String(grade).padStart(2, "0")}_subiect.md`;

    const outputPath = path.join(outputDirectory, fileName);

    await writeFile(outputPath, markdown, "utf8");

    return outputPath;
}


// Test
const markdownPath = await pngFolderToMarkdown(2025, 10, "ONF");

console.log(`Markdown saved: ${markdownPath}`);