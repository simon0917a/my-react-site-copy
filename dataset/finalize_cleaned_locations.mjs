#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEFAULT_INPUT = "Master_Enriched_Cleaned.csv";
const DEFAULT_OUTPUT = "Master_Enriched_Cleaned.csv";
const REGION_FULL_NAMES = new Map([
  ["hk island", "Hong Kong Island"],
  ["hki", "Hong Kong Island"],
  ["hong kong island", "Hong Kong Island"],
  ["港島", "Hong Kong Island"],
  ["kl", "Kowloon"],
  ["kln", "Kowloon"],
  ["kowloon", "Kowloon"],
  ["九龍", "Kowloon"],
  ["nt", "New Territories"],
  ["new territory", "New Territories"],
  ["new territories", "New Territories"],
  ["新界", "New Territories"]
]);

const BLANK_SUBCATEGORY_BY_CATEGORY = new Map([
  ["hospital", "Hospital"],
  ["education", "Education"],
  ["supermarket", "Supermarket"],
  ["shopping mall", "Shopping mall"],
  ["retail", "Retail"],
  ["park and sports", "Park"],
  ["park & sports", "Park"],
  ["children playground", "Children's play area"],
  ["pet playground", "Dog garden"]
]);

const KEEP_AS_IS = new Map([
  ["pns group", "PNS Group"],
  ["wellcome group", "Wellcome Group"],
  ["manning", "Manning"],
  ["watson", "Watson"],
  ["matsumoto kiyoshi", "Matsumoto Kiyoshi"],
  ["kindergarten education scheme", "Kindergarten Education Scheme"],
  ["non kindergarten education scheme", "Non-Kindergarten Education Scheme"],
  ["primary school", "Primary School"],
  ["secondary school", "Secondary School"],
  ["university", "University"],
  ["public hospital", "Public Hospital"],
  ["private hospital", "Private Hospital"]
]);

const SUBCATEGORY_RULES = [
  ["Amphitheatre", [/amphitheatre/i]],
  ["Children's play area", [/children.?s play area/i, /play equipment for all children/i]],
  ["Dog garden", [/dog gardens?/i, /pet gardens?/i]],
  ["Pet inclusive park", [/inclusive park for pets/i]],
  ["Basketball court", [/basketball courts?/i]],
  ["Park", [/^park$/i, /,park$/i, /park,/i]],
  ["Roller skating rink", [/roller skating rinks?/i]],
  ["Jogging track", [/jogging tracks?/i, /fitness trails?/i]],
  ["Fitness station", [/fitness station/i, /fitness corner/i]],
  ["Tennis court", [/tennis courts?/i]],
  ["Model boat pool", [/model boat pools?/i]],
  ["Skatepark", [/skate ?park/i, /skateboard grounds?/i]],
  ["Sport climbing wall", [/sport climbing wall/i]],
  ["Cycling track", [/cycling tracks?/i, /cycling grounds?/i]],
  ["Soccer pitch", [/football pitches?/i, /5-a-side/i, /grass pitches?/i]],
  ["Hard-surface pitch", [/hard[- ]?surface pitches?/i]],
  ["Volleyball court", [/volleyball courts?/i]],
  ["Handball court", [/handball courts?/i]],
  ["Badminton court", [/badminton courts?/i]],
  ["Gateball court", [/gateball courts?/i]],
  ["Bowling green", [/bowling greens?/i]],
  ["Artificial lake", [/artificial lakes?/i]],
  ["Central lawn", [/central lawn/i]],
  ["Cafe", [/^cafe$/i, /,cafe,/i]],
  ["Sitting-out area", [/sitting[- ]?out area/i]],
  ["Walking trail", [/walking trail/i]],
  ["Water feature", [/water features?/i]],
  ["Landscaped garden", [/landscaped garden/i]],
  ["Swimming pool", [/swimming pools?/i]],
  ["Table tennis", [/table tennis/i]],
  ["Squash court", [/squash courts?/i]]
];

const args = parseArgs(process.argv.slice(2));
if (args.help) {
  printHelp();
  process.exit(0);
}

const inputPath = path.resolve(__dirname, args.input || DEFAULT_INPUT);
const outputPath = path.resolve(__dirname, args.output || DEFAULT_OUTPUT);
if (!fs.existsSync(inputPath)) die("Input file not found: " + inputPath);

const parsed = parseCsv(fs.readFileSync(inputPath, "utf8").replace(/^\uFEFF/, ""));
const rows = parsed.rows.map((row) => normalizeRow(row, parsed.headers));
const headers = parsed.headers.filter((header) => header !== "Shelter");
ensureHeader(headers, "Clean_Status");
ensureHeader(headers, "Clean_Reason");

let regionChanged = 0;
let subCategoryChanged = 0;
let blankSubCategoryFilled = 0;
let possibleDuplicatesMarked = 0;
const exactDuplicateKeys = new Set();
const exactDuplicateRows = new Set();

for (let index = 0; index < rows.length; index += 1) {
  const row = rows[index];
  delete row.Shelter;

  const fullRegion = normalizeRegion(row.Region);
  if (fullRegion && row.Region !== fullRegion) {
    row.Region = fullRegion;
    regionChanged += 1;
  }

  const beforeSubCategory = cleanText(row.Sub_Category);
  const afterSubCategory = normalizeSubCategory(beforeSubCategory, row.Category);
  if (!beforeSubCategory && afterSubCategory) blankSubCategoryFilled += 1;
  if (afterSubCategory && beforeSubCategory !== afterSubCategory) {
    row.Sub_Category = afterSubCategory;
    subCategoryChanged += 1;
    appendReason(row, "Sub_Category normalized");
  }

  const duplicateKey = exactDuplicateKey(row);
  if (duplicateKey) {
    if (exactDuplicateKeys.has(duplicateKey)) exactDuplicateRows.add(index);
    else exactDuplicateKeys.add(duplicateKey);
  }
}

if (args.markCoordinateDuplicates) {
  const coordinateGroups = groupBy(rows, coordinateKey);
  for (const group of coordinateGroups.values()) {
    if (group.length <= 1) continue;
    const distinctNames = new Set(group.map(({ row }) => normalizeKey(row.Name)).filter(Boolean));
    if (distinctNames.size <= 1) continue;
    for (const { row } of group) {
      appendReason(row, "Possible duplicate coordinates");
      if (row.Clean_Status !== "Needs Check") row.Clean_Status = "Needs Check";
      possibleDuplicatesMarked += 1;
    }
  }
}

const outputRows = args.keepDuplicates ? rows : rows.filter((_row, index) => !exactDuplicateRows.has(index));
const duplicateRowsRemoved = args.keepDuplicates ? 0 : exactDuplicateRows.size;
for (const index of exactDuplicateRows) {
  if (args.keepDuplicates) {
    rows[index].Clean_Status = "Needs Check";
    appendReason(rows[index], "Exact duplicate row");
  }
}

await writeCsvAtomic(outputPath, outputRows, headers);

console.log("Done.");
console.log("Input: " + inputPath);
console.log("Output: " + outputPath);
console.log("Rows read: " + rows.length);
console.log("Rows written: " + outputRows.length);
console.log("Region names expanded: " + regionChanged);
console.log("Sub_Category changed: " + subCategoryChanged);
console.log("Blank Sub_Category filled: " + blankSubCategoryFilled);
console.log("Exact duplicate rows removed: " + duplicateRowsRemoved);
console.log("Possible duplicate coordinate rows marked: " + possibleDuplicatesMarked);

function normalizeSubCategory(value, category) {
  const text = cleanText(value).replace(/[’]/g, "'");
  if (!text) return BLANK_SUBCATEGORY_BY_CATEGORY.get(normalizeKey(category)) || "";

  const keep = KEEP_AS_IS.get(normalizeKey(text));
  if (keep) return keep;

  if (/^[\p{Script=Han}\s]+$/u.test(text)) return text;

  const normalized = text
    .replace(/\s*,\s*/g, ",")
    .replace(/\s*\/\s*/g, "/")
    .replace(/\s+/g, " ")
    .trim();

  for (const [label, patterns] of SUBCATEGORY_RULES) {
    if (patterns.some((pattern) => pattern.test(normalized))) return label;
  }

  if (isMostlyUppercase(normalized)) return sentenceCase(normalized.replace(/_/g, " "));
  return normalized;
}

function normalizeRegion(value) {
  return REGION_FULL_NAMES.get(normalizeKey(value)) || cleanText(value);
}

function exactDuplicateKey(row) {
  const parts = [row.Name, row.Address, row.Category, row.Latitude, row.Longitude].map(normalizeKey);
  if (!parts[0] || !parts[1]) return "";
  return parts.join("|");
}

function coordinateKey(row) {
  const lat = cleanText(row.Latitude);
  const lng = cleanText(row.Longitude);
  if (!lat || !lng) return "";
  return lat + "|" + lng;
}

function groupBy(rows, keyFn) {
  const groups = new Map();
  rows.forEach((row, index) => {
    const key = keyFn(row);
    if (!key) return;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ row, index });
  });
  return groups;
}

function appendReason(row, reason) {
  const reasons = cleanText(row.Clean_Reason)
    .split(";")
    .map((item) => item.trim())
    .filter(Boolean);
  if (!reasons.includes(reason)) reasons.push(reason);
  row.Clean_Reason = reasons.join("; ");
  if (!row.Clean_Status) row.Clean_Status = "Auto Fixed";
}

function isMostlyUppercase(value) {
  const letters = value.replace(/[^A-Za-z]/g, "");
  if (letters.length < 2) return false;
  return letters === letters.toUpperCase();
}

function sentenceCase(value) {
  const lower = value.toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

function parseArgs(argv) {
  const parsed = {
    input: "",
    output: "",
    keepDuplicates: false,
    markCoordinateDuplicates: false,
    help: false
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = () => {
      if (i + 1 >= argv.length) die("Missing value for " + arg);
      i += 1;
      return argv[i];
    };
    switch (arg) {
      case "--input": parsed.input = next(); break;
      case "--output": parsed.output = next(); break;
      case "--keep-duplicates": parsed.keepDuplicates = true; break;
      case "--mark-coordinate-duplicates": parsed.markCoordinateDuplicates = true; break;
      case "--help":
      case "-h": parsed.help = true; break;
      default: die("Unknown option: " + arg);
    }
  }
  return parsed;
}

function printHelp() {
  console.log(`
Usage:
  node finalize_cleaned_locations.mjs

Default behavior:
  Reads  Master_Enriched_Cleaned.csv
  Writes Master_Enriched_Cleaned.csv

What it does:
  - Expands Region names: KL -> Kowloon, NT -> New Territories, HK Island -> Hong Kong Island
  - Normalizes Sub_Category into cleaner primary labels
  - Fills blank Sub_Category from Category
  - Removes high-confidence exact duplicate rows
  - Does not mark same-coordinate rows by default, because shared coordinates are common in malls, parks, schools, and hospitals

Options:
  --input FILE          Input CSV. Default: Master_Enriched_Cleaned.csv
  --output FILE         Output CSV. Default: same as input cleaned file
  --keep-duplicates     Do not remove exact duplicates; mark them instead
  --mark-coordinate-duplicates
                        Also mark rows that share the same coordinates but have different names
`);
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    const next = text[i + 1];
    if (inQuotes) {
      if (char === '"' && next === '"') { field += '"'; i += 1; }
      else if (char === '"') inQuotes = false;
      else field += char;
      continue;
    }
    if (char === '"') inQuotes = true;
    else if (char === ",") { row.push(field); field = ""; }
    else if (char === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
    else if (char !== "\r") field += char;
  }
  if (field.length > 0 || row.length > 0) { row.push(field); rows.push(row); }
  if (rows.length === 0) return { headers: [], rows: [] };
  const headers = rows[0].map((header, index) => index === 0 ? header.replace(/^\uFEFF/, "") : header);
  const dataRows = rows.slice(1).filter((values) => values.some((value) => value !== "")).map((values) => {
    const item = {};
    for (let i = 0; i < headers.length; i += 1) item[headers[i]] = values[i] ?? "";
    return item;
  });
  return { headers, rows: dataRows };
}function normalizeRow(row, headers) {
  const output = {};
  for (const header of headers) output[header] = row[header] ?? "";
  return output;
}

function ensureHeader(headers, header) {
  if (!headers.includes(header)) headers.push(header);
}

async function writeCsvAtomic(filePath, rows, headers) {
  const target = path.resolve(filePath);
  const temp = target + "." + process.pid + ".tmp";
  const lines = [headers.map(csvEscape).join(",")];
  for (const row of rows) lines.push(headers.map((header) => csvEscape(row[header] ?? "")).join(","));
  fs.writeFileSync(temp, "\uFEFF" + lines.join("\r\n") + "\r\n", "utf8");
  fs.renameSync(temp, target);
}

function csvEscape(value) {
  const text = cleanText(value);
  return /[",\r\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
}

function cleanText(value) {
  if (value == null) return "";
  const text = String(value).normalize("NFKC").trim();
  if (!text || ["nan", "none", "null", "undefined", "<na>"].includes(text.toLowerCase())) return "";
  return text;
}

function normalizeKey(value) {
  return cleanText(value)
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[’'`]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function die(message) {
  console.error(message);
  process.exit(1);
}
