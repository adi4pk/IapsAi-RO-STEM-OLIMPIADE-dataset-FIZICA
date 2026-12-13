import path from "node:path";
import { DOWNLOADS_DIR } from "./config.js";


export function getDirectory(year: number,grade: number, competition: string, type: "pdf" | "png" | "markdown"): string {
    
    return path.join(DOWNLOADS_DIR, type, String(year), competition, String(grade));
}