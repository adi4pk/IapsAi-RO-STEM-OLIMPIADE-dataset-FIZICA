import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";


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


//   const url = "https://cnic.ro/olimpiade/";

//   const response = await fetch(url);
//   const html = await response.text();

//   console.log(html);

//   const pdfFiles = html.match(/[\w.-]+\.pdf/gi) ?? [];

// console.log("PDF-uri găsite:", pdfFiles);
// console.log("Număr PDF-uri:", pdfFiles.length);


//   const response = await fetch(url, {
//     method: "HEAD",
//   });

//   console.log("Status:", response.status);
//   console.log("Content-Type:", response.headers.get("content-type"));
//   console.log("Content-Length:", response.headers.get("content-length"));
}

main();