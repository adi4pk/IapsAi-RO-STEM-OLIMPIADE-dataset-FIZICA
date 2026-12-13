import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import fs from "node:fs/promises";

import { execFile } from "node:child_process";
import { promisify } from "node:util";

import { GLOBAL_URL } from "./config.js";
import type { config } from "node:process";

import { getDirectory } from "./util.js";


const execFileAsync = promisify(execFile);

async function convertPdfToPng(
    year: number,
    grade: number,
    competition: "OJF" | "ONF",
) {
    const fileName = `${year}_${competition}_${String(grade).padStart(2, "0")}_subiect.pdf`;

    const pdfPath = path.join(
        getDirectory(year, grade, competition, "pdf"),
        fileName
    );

    const pngDirectory = getDirectory(year, grade, competition, "png");      //import getDirectory() from ./util.ts

    await fs.mkdir(pngDirectory, { recursive: true });

    const outputPrefix = path.join(
        pngDirectory,
        path.parse(fileName).name
    );

    await execFileAsync("pdftoppm", [
        "-png",
        "-r", "200",
        pdfPath,
        outputPrefix
    ]);

    console.log(`PDF converted successfully: ${fileName}`);
}


await convertPdfToPng(2024, 10, "ONF");