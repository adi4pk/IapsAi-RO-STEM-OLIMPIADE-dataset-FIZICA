import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import fs from "node:fs/promises";

import { GLOBAL_URL } from "./config.js";
import type { config } from "node:process";
import { getDirectory } from "./util.js";

const url = "https://cnic.ro/olimpiade/docs/2024_ONF_10_subiect.pdf";

async function main() {
  

const years = Array.from({ length: 32 }, (_, i) => 1995 + i);
const classes = Array.from({ length: 8 }, (_, i) => i + 5);
const stages = ["OJF", "ONF"];


const baseUrl = "https://cnic.ro/olimpiade/docs/";


const urls = years.flatMap(year =>
  stages.flatMap(stage =>
    classes.map(clasa =>
      `${baseUrl}${year}_${stage}_${String(clasa).padStart(2, "0")}_subiect.pdf`
    )
  )
);

console.log("Total URL-uri:", urls.length);     // total 512 urls
console.log(urls.slice(0, 5));


}

async function downloadPdf(year: number, grade: number, competition: "OJF" | "ONF") {


const fileName =  `${year}_${competition}_${String(grade).padStart(2, "0")}_subiect.pdf`;
const url = `${GLOBAL_URL}/${fileName}`;

    console.log("Downloading from:", url);

    const directory = getDirectory(year, grade, competition, "pdf");     //import getDirectory() from ./util.ts

        await fs.mkdir(directory, { recursive: true });
        
        const outputPath = path.join(directory, fileName);


    const response = await fetch(url);

    if (response.status === 404) {
    console.log(`PDF not found: ${url}`);
    return;
}

    if (!response.ok) {
        throw new Error(`HTTP error: ${response.status}`);
    }

    const buffer = Buffer.from(await response.arrayBuffer());

    await fs.writeFile(outputPath, buffer);

}

// main();
await downloadPdf(2025, 10, "ONF");