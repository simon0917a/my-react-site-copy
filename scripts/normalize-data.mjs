import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, "..");

const paths = {
  areaMap: path.join(root, "public", "data", "hk-area-map.json"),
  poisRaw: path.join(root, "public", "data", "raw", "pois.raw.json"),
  busSheltersRaw: path.join(root, "public", "data", "raw", "bus-shelters.raw.json"),
  poisNormalized: path.join(root, "public", "data", "pois.normalized.json"),
  busSheltersNormalized: path.join(root, "public", "data", "bus-shelters.normalized.json"),
  reviewJson: path.join(root, "reports", "normalization-review.json"),
  reviewCsv: path.join(root, "reports", "normalization-summary.csv")
};

const REGION_ALIASES = new Map([
  ["hk island", "Hong Kong Island"],
  ["hki", "Hong Kong Island"],
  ["hong kong island", "Hong Kong Island"],
  ["港島", "Hong Kong Island"],
  ["kl", "Kowloon"],
  ["kln", "Kowloon"],
  ["kowloon", "Kowloon"],
  ["九龍", "Kowloon"],
  ["nt", "New Territories"],
  ["n t", "New Territories"],
  ["new territory", "New Territories"],
  ["new territories", "New Territories"],
  ["新界", "New Territories"]
]);

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function writeJson(filePath, value) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

function cleanText(value, fallback = "") {
  if (value === null || value === undefined) return fallback;
  const text = String(value).normalize("NFKC").trim();
  if (!text || ["nan", "none", "null", "<na>", "undefined"].includes(text.toLowerCase())) return fallback;
  return text;
}

function splitSubCategories(value) {
  const text = cleanText(value);
  if (!text) return [];
  return [...new Set(text.split(/\s*,\s*/).map((item) => cleanText(item)).filter(Boolean))];
}

function toNumber(value) {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function hasHongKongCoordinates(latitude, longitude) {
  return Number.isFinite(latitude) && Number.isFinite(longitude)
    && latitude > 22 && latitude < 23
    && longitude > 113 && longitude < 115;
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

function areaOutput(area, match) {
  if (!area) return null;
  return {
    region: area.region || "",
    district: area.district || "",
    subDistrict: area.subDistrict || "",
    match
  };
}

function buildAreaIndex(areaMap) {
  const exactSubDistrict = new Map();
  const exactDistrict = new Map();
  const containsAliases = [];

  for (const area of areaMap.areas || []) {
    const aliases = [area.subDistrict, ...(area.aliases || [])];
    for (const alias of aliases) {
      const key = normalizeKey(alias);
      if (!key) continue;
      if (!exactSubDistrict.has(key)) exactSubDistrict.set(key, area);
      containsAliases.push({ key, alias, area });
    }

    const districtKey = normalizeKey(area.district);
    if (districtKey && !exactDistrict.has(districtKey)) {
      exactDistrict.set(districtKey, {
        region: area.region,
        district: area.district,
        subDistrict: ""
      });
    }
  }

  containsAliases.sort((a, b) => b.key.length - a.key.length || a.key.localeCompare(b.key));
  return { exactSubDistrict, exactDistrict, containsAliases };
}

function findExactSubDistrict(value, source, areaIndex, confidence = "High") {
  const raw = cleanText(value);
  const key = normalizeKey(raw);
  if (!key) return null;
  const area = areaIndex.exactSubDistrict.get(key);
  if (!area) return null;
  return areaOutput(area, { source, value: raw, type: "exact-sub-district", confidence });
}

function findExactDistrict(value, source, areaIndex, confidence = "Medium") {
  const raw = cleanText(value);
  const key = normalizeKey(raw);
  if (!key) return null;
  const area = areaIndex.exactDistrict.get(key);
  if (!area) return null;
  return areaOutput(area, { source, value: raw, type: "exact-district", confidence });
}

function findRegionAlias(value, source) {
  const raw = cleanText(value);
  const key = normalizeKey(raw);
  if (!key) return null;
  const region = REGION_ALIASES.get(key);
  if (!region) return null;
  return {
    region,
    district: "",
    subDistrict: "",
    match: { source, value: raw, type: "exact-region", confidence: "Medium" }
  };
}

function findContainedSubDistrict(value, source, areaIndex, confidence = "Medium") {
  const raw = cleanText(value);
  const normalized = normalizeKey(raw);
  if (!normalized) return null;

  for (const alias of areaIndex.containsAliases) {
    if (alias.key.length < 3 && /^[a-z0-9 ]+$/i.test(alias.key)) continue;
    if (normalized === alias.key || normalized.includes(alias.key)) {
      return areaOutput(alias.area, {
        source,
        value: raw,
        matchedAlias: alias.alias,
        type: "contains-sub-district",
        confidence
      });
    }
  }
  return null;
}

function findBestAreaMatch(fields, areaIndex) {
  const rawDistrict = fields.rawDistrict;
  const rawRegion = fields.rawRegion;

  return findExactSubDistrict(rawDistrict, "rawDistrict", areaIndex, "High")
    || findExactSubDistrict(rawRegion, "rawRegion", areaIndex, "High")
    || findContainedSubDistrict(fields.address, "address", areaIndex, "Medium")
    || findContainedSubDistrict(fields.googlePlaceName, "googlePlaceName", areaIndex, "Medium")
    || findExactDistrict(rawDistrict, "rawDistrict", areaIndex, "Medium")
    || findExactDistrict(rawRegion, "rawRegion", areaIndex, "Medium")
    || findRegionAlias(rawRegion, "rawRegion")
    || findContainedSubDistrict(fields.name, "name", areaIndex, "Low");
}

function suspiciousAddressReasons(address) {
  const reasons = [];
  const text = cleanText(address);
  if (!text) return ["Missing address"];
  if (/https?:\/\//i.test(text) || /www\./i.test(text) || /\.[a-z]{2,}(?:\W|$)/i.test(text)) {
    reasons.push("Address contains website-like text");
  }
  if (/[+＋]\d/.test(text)) reasons.push("Address contains search-result residue");
  if (["香港", "Hong Kong", "HK"].includes(text)) reasons.push("Address is too generic");
  return reasons;
}

function makeReviewState(reasons) {
  const unique = [...new Set(reasons.filter(Boolean))];
  return { needsReview: unique.length > 0, reviewReasons: unique };
}

function normalizePoi(record, index, areaIndex) {
  const latitude = toNumber(record.Map_Latitude ?? record.Corrected_Latitude ?? record.Latitude);
  const longitude = toNumber(record.Map_Longitude ?? record.Corrected_Longitude ?? record.Longitude);
  const name = cleanText(record.Name, "Unnamed POI");
  const category = cleanText(record.Category, "Unclassified");
  const subCategories = splitSubCategories(record.Sub_Category);
  const subCategory = subCategories[0] || "";
  const address = cleanText(record.Address_Display || record.Corrected_Address || record.Address || record.Final_Google_Address);
  const rawRegion = cleanText(record.Region);
  const rawDistrict = cleanText(record.District);
  const googlePlaceName = cleanText(record.Google_Place_Name);
  const lookupStatus = cleanText(record.Lookup_Status);
  const lookupError = cleanText(record.Lookup_Error);
  const area = findBestAreaMatch({ rawRegion, rawDistrict, address, googlePlaceName, name }, areaIndex);
  const reviewReasons = [];

  if (!cleanText(record.Name)) reviewReasons.push("Missing name");
  if (!cleanText(record.Category)) reviewReasons.push("Missing category");
  if (latitude === null || longitude === null) reviewReasons.push("Missing coordinates");
  else if (!hasHongKongCoordinates(latitude, longitude)) reviewReasons.push("Coordinates outside Hong Kong range");
  if (!area) reviewReasons.push("Unknown area mapping");
  else if (area.match.confidence === "Low") reviewReasons.push("Area inferred from low-confidence field");
  if (lookupStatus && lookupStatus.toLowerCase() !== "ok") reviewReasons.push("Lookup status not OK");
  reviewReasons.push(...suspiciousAddressReasons(address));

  const review = makeReviewState(reviewReasons);
  return {
    id: index,
    name,
    category,
    subCategory,
    subCategories,
    address,
    latitude,
    longitude,
    region: area?.region || "",
    district: area?.district || "",
    subDistrict: area?.subDistrict || "",
    areaMatch: area?.match || null,
    rawRegion,
    rawDistrict,
    sourceSheet: cleanText(record.Source_Sheet),
    googlePlaceName,
    lookupStatus,
    lookupError,
    raw: {
      latLng: cleanText(record.LatLng),
      shelter: cleanText(record.Shelter),
      confidenceLevel: cleanText(record.Confidence_Level),
      correctionStatus: cleanText(record.Correction_Status)
    },
    ...review
  };
}

function getBusShelterDisplayName(stop) {
  return cleanText(stop.name_en) || cleanText(stop.name_ch) || cleanText(stop.code) || "Unnamed Bus Shelter";
}

function normalizeBusShelter(stop, index, areaIndex) {
  const latitude = toNumber(stop.lat);
  const longitude = toNumber(stop.long);
  const rawDistrict = cleanText(stop.district || stop.District);
  const displayName = getBusShelterDisplayName(stop);
  const area = findBestAreaMatch({ rawRegion: "", rawDistrict, address: "", googlePlaceName: "", name: displayName }, areaIndex);
  const reviewReasons = [];

  if (!cleanText(stop.code)) reviewReasons.push("Missing bus shelter code");
  if (latitude === null || longitude === null) reviewReasons.push("Missing coordinates");
  else if (!hasHongKongCoordinates(latitude, longitude)) reviewReasons.push("Coordinates outside Hong Kong range");
  if (!rawDistrict) reviewReasons.push("Missing raw district/locality");
  if (!area) reviewReasons.push("Unknown area mapping");
  else if (area.match.confidence === "Low") reviewReasons.push("Area inferred from low-confidence field");

  const review = makeReviewState(reviewReasons);
  return {
    id: index,
    code: cleanText(stop.code),
    displayName,
    nameChinese: cleanText(stop.name_ch),
    nameEnglish: cleanText(stop.name_en),
    rank: cleanText(stop.rank),
    latitude,
    longitude,
    region: area?.region || "",
    district: area?.district || "",
    subDistrict: area?.subDistrict || "",
    areaMatch: area?.match || null,
    rawDistrict,
    rawId: stop._id || null,
    ...review
  };
}

function addDuplicateReview(records, keyFn, reason) {
  const groups = new Map();
  for (const record of records) {
    const key = keyFn(record);
    if (!key) continue;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(record);
  }
  for (const group of groups.values()) {
    if (group.length <= 1) continue;
    for (const record of group) {
      if (!record.reviewReasons.includes(reason)) record.reviewReasons.push(reason);
      record.needsReview = true;
    }
  }
  return [...groups.entries()].filter(([, group]) => group.length > 1);
}

function countBy(records, keyFn) {
  const counts = new Map();
  for (const record of records) {
    const key = keyFn(record) || "(blank)";
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])));
}

function compactPoi(record) {
  return {
    id: record.id,
    name: record.name,
    category: record.category,
    address: record.address,
    region: record.region,
    district: record.district,
    subDistrict: record.subDistrict,
    rawRegion: record.rawRegion,
    rawDistrict: record.rawDistrict,
    lookupStatus: record.lookupStatus,
    reviewReasons: record.reviewReasons
  };
}

function compactBusShelter(record) {
  return {
    id: record.id,
    code: record.code,
    displayName: record.displayName,
    rank: record.rank,
    region: record.region,
    district: record.district,
    subDistrict: record.subDistrict,
    rawDistrict: record.rawDistrict,
    reviewReasons: record.reviewReasons
  };
}

function duplicateSamples(groups, compactFn, limit = 12) {
  return groups.slice(0, limit).map(([key, group]) => ({ key, count: group.length, records: group.slice(0, 5).map(compactFn) }));
}

function csvEscape(value) {
  const text = String(value ?? "");
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function writeSummaryCsv(rows) {
  const columns = ["Section", "Metric", "Count", "Severity", "Notes"];
  const lines = [columns.join(",")];
  for (const row of rows) lines.push(columns.map((column) => csvEscape(row[column])).join(","));
  fs.writeFileSync(paths.reviewCsv, `${lines.join("\n")}\n`, "utf8");
}

function buildReviewReport(pois, busShelters, duplicatePoiExact, duplicatePoiNameAddress, duplicatePoiCoords) {
  const poiNeedsReview = pois.filter((record) => record.needsReview);
  const busNeedsReview = busShelters.filter((record) => record.needsReview);
  const poiUnknownArea = pois.filter((record) => record.reviewReasons.includes("Unknown area mapping"));
  const busUnknownArea = busShelters.filter((record) => record.reviewReasons.includes("Unknown area mapping"));
  const poiMissingCoordinates = pois.filter((record) => record.reviewReasons.includes("Missing coordinates") || record.reviewReasons.includes("Coordinates outside Hong Kong range"));
  const busMissingCoordinates = busShelters.filter((record) => record.reviewReasons.includes("Missing coordinates") || record.reviewReasons.includes("Coordinates outside Hong Kong range"));
  const poiLookupNotOk = pois.filter((record) => record.reviewReasons.includes("Lookup status not OK"));
  const poiSuspiciousAddress = pois.filter((record) => record.reviewReasons.some((reason) => reason.startsWith("Address")));
  const poiLowConfidenceArea = pois.filter((record) => record.reviewReasons.includes("Area inferred from low-confidence field"));
  const busLowConfidenceArea = busShelters.filter((record) => record.reviewReasons.includes("Area inferred from low-confidence field"));

  const summary = [
    { Section: "Dataset", Metric: "Normalized POI records", Count: pois.length, Severity: "Info", Notes: "Generated from public/data/raw/pois.raw.json" },
    { Section: "Dataset", Metric: "Normalized Bus Shelter records", Count: busShelters.length, Severity: "Info", Notes: "Generated from public/data/raw/bus-shelters.raw.json" },
    { Section: "POI", Metric: "Needs review", Count: poiNeedsReview.length, Severity: "Medium", Notes: "Records with at least one review reason" },
    { Section: "POI", Metric: "Unknown area mapping", Count: poiUnknownArea.length, Severity: "Medium", Notes: "No Region/District/Sub-district could be inferred from raw fields or address" },
    { Section: "POI", Metric: "Low-confidence area match", Count: poiLowConfidenceArea.length, Severity: "Medium", Notes: "Area was inferred from name only" },
    { Section: "POI", Metric: "Missing / invalid coordinates", Count: poiMissingCoordinates.length, Severity: "High", Notes: "Cannot reliably map or calculate nearby shelters" },
    { Section: "POI", Metric: "Lookup status not OK", Count: poiLookupNotOk.length, Severity: "Medium", Notes: "May still have coordinates but should be reviewed" },
    { Section: "POI", Metric: "Suspicious address", Count: poiSuspiciousAddress.length, Severity: "Medium", Notes: "Address has website-like text, search residue, or is too generic" },
    { Section: "POI", Metric: "Duplicate name + address + category groups", Count: duplicatePoiExact.length, Severity: "Medium", Notes: "Likely duplicates or records needing category/sub-category merge review" },
    { Section: "POI", Metric: "Duplicate name + address groups", Count: duplicatePoiNameAddress.length, Severity: "Info", Notes: "May be valid if categories differ" },
    { Section: "POI", Metric: "Duplicate coordinate groups", Count: duplicatePoiCoords.length, Severity: "Info", Notes: "May be valid for multi-use sites" },
    { Section: "Bus Shelter", Metric: "Needs review", Count: busNeedsReview.length, Severity: "Medium", Notes: "Records with at least one review reason" },
    { Section: "Bus Shelter", Metric: "Unknown area mapping", Count: busUnknownArea.length, Severity: "Medium", Notes: "Raw district/locality did not match hk-area-map.json" },
    { Section: "Bus Shelter", Metric: "Low-confidence area match", Count: busLowConfidenceArea.length, Severity: "Medium", Notes: "Area was inferred from name only" },
    { Section: "Bus Shelter", Metric: "Missing / invalid coordinates", Count: busMissingCoordinates.length, Severity: "High", Notes: "Cannot reliably map or calculate nearby locations" }
  ];

  return {
    metadata: {
      generatedAt: new Date().toISOString(),
      areaMap: path.relative(root, paths.areaMap),
      inputFiles: {
        pois: path.relative(root, paths.poisRaw),
        busShelters: path.relative(root, paths.busSheltersRaw)
      },
      outputFiles: {
        pois: path.relative(root, paths.poisNormalized),
        busShelters: path.relative(root, paths.busSheltersNormalized),
        reviewJson: path.relative(root, paths.reviewJson),
        reviewCsv: path.relative(root, paths.reviewCsv)
      },
      notes: [
        "Phase 3A output only. The app still uses embedded legacyMapApp.js data until a later integration phase.",
        "Review counts are designed to guide cleanup, not to automatically delete records."
      ]
    },
    summary,
    distributions: {
      poiRegion: countBy(pois, (record) => record.region).slice(0, 20),
      poiDistrict: countBy(pois, (record) => record.district).slice(0, 30),
      poiSubDistrict: countBy(pois, (record) => record.subDistrict).slice(0, 30),
      poiCategory: countBy(pois, (record) => record.category).slice(0, 20),
      busRegion: countBy(busShelters, (record) => record.region).slice(0, 20),
      busDistrict: countBy(busShelters, (record) => record.district).slice(0, 30),
      busSubDistrict: countBy(busShelters, (record) => record.subDistrict).slice(0, 30)
    },
    reviewSamples: {
      poiUnknownArea: poiUnknownArea.slice(0, 30).map(compactPoi),
      poiLowConfidenceArea: poiLowConfidenceArea.slice(0, 30).map(compactPoi),
      poiMissingCoordinates: poiMissingCoordinates.slice(0, 30).map(compactPoi),
      poiLookupNotOk: poiLookupNotOk.slice(0, 30).map(compactPoi),
      poiSuspiciousAddress: poiSuspiciousAddress.slice(0, 30).map(compactPoi),
      busUnknownArea: busUnknownArea.slice(0, 30).map(compactBusShelter),
      busLowConfidenceArea: busLowConfidenceArea.slice(0, 30).map(compactBusShelter),
      busMissingCoordinates: busMissingCoordinates.slice(0, 30).map(compactBusShelter)
    },
    duplicateSamples: {
      poiNameAddressCategory: duplicateSamples(duplicatePoiExact, compactPoi),
      poiNameAddress: duplicateSamples(duplicatePoiNameAddress, compactPoi),
      poiCoordinates: duplicateSamples(duplicatePoiCoords, compactPoi)
    }
  };
}

function main() {
  const areaMap = readJson(paths.areaMap);
  const poisRaw = readJson(paths.poisRaw);
  const busSheltersRaw = readJson(paths.busSheltersRaw);
  const areaIndex = buildAreaIndex(areaMap);

  const pois = poisRaw.map((record, index) => normalizePoi(record, index, areaIndex));
  const busShelters = busSheltersRaw.map((record, index) => normalizeBusShelter(record, index, areaIndex));

  const duplicatePoiExact = addDuplicateReview(
    pois,
    (record) => {
      const key = [record.name, record.address, record.category].map(normalizeKey).join("|");
      return key === "||" ? "" : key;
    },
    "Duplicate name/address/category"
  );
  const duplicatePoiNameAddress = addDuplicateReview(
    pois,
    (record) => {
      const key = [record.name, record.address].map(normalizeKey).join("|");
      return key === "|" ? "" : key;
    },
    "Duplicate name/address"
  );
  const duplicatePoiCoords = addDuplicateReview(
    pois,
    (record) => {
      if (!Number.isFinite(record.latitude) || !Number.isFinite(record.longitude)) return "";
      return `${record.latitude.toFixed(6)},${record.longitude.toFixed(6)}`;
    },
    "Duplicate coordinates"
  );

  const review = buildReviewReport(pois, busShelters, duplicatePoiExact, duplicatePoiNameAddress, duplicatePoiCoords);

  writeJson(paths.poisNormalized, pois);
  writeJson(paths.busSheltersNormalized, busShelters);
  writeJson(paths.reviewJson, review);
  writeSummaryCsv(review.summary);

  console.log(`Normalized ${pois.length} POIs -> ${path.relative(root, paths.poisNormalized)}`);
  console.log(`Normalized ${busShelters.length} bus shelters -> ${path.relative(root, paths.busSheltersNormalized)}`);
  console.log(`Review report -> ${path.relative(root, paths.reviewJson)}`);
  console.log(`Summary CSV -> ${path.relative(root, paths.reviewCsv)}`);
}

main();