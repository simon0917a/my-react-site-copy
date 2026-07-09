#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEFAULT_INPUT = "Master_Enriched.csv";
const DEFAULT_OUTPUT = "Master_Enriched_Cleaned.csv";
const STATUS_COLUMNS = ["SubDistrict", "Clean_Status", "Clean_Reason", "Geo_Check_Status", "Geo_Distance_Meters"];
const DROP_COLUMNS = new Set(["Shelter"]);
const HK_BOUNDS = { minLat: 22.13, maxLat: 22.57, minLng: 113.82, maxLng: 114.45 };
const DEFAULT_DISTANCE_OK_METERS = 100;
const DEFAULT_DISTANCE_REVIEW_METERS = 200;

const REGION_ALIASES = new Map([
  ["hk island", "HK Island"], ["hki", "HK Island"], ["hong kong island", "HK Island"], ["港島", "HK Island"],
  ["kl", "KL"], ["kln", "KL"], ["kowloon", "KL"], ["九龍", "KL"],
  ["nt", "NT"], ["n t", "NT"], ["new territory", "NT"], ["new territories", "NT"], ["新界", "NT"]
]);

const AREA_GROUPS = [
  ["HK Island", "Central and Western", "Kennedy Town", "Kennedy Town;堅尼地城;摩星嶺;Mount Davis;Mt Davis"],
  ["HK Island", "Central and Western", "Shek Tong Tsui", "Shek Tong Tsui;石塘咀;西寶城;卑路乍街;The Westwood"],
  ["HK Island", "Central and Western", "Sai Ying Pun", "Sai Ying Pun;西營盤;西環高街;西環第三街;西環般咸道;干諾道西;日富里"],
  ["HK Island", "Central and Western", "Sheung Wan", "Sheung Wan;上環"],
  ["HK Island", "Central and Western", "Central", "Central;中環"],
  ["HK Island", "Central and Western", "Admiralty", "Admiralty;Amiralty;金鐘"],
  ["HK Island", "Central and Western", "Mid-Levels", "Mid-Levels;Mid-levels;Mid Levels;半山區;半山;Prospect Place"],
  ["HK Island", "Central and Western", "The Peak", "The Peak;Peak;山頂;太平山"],
  ["HK Island", "Wan Chai", "Wan Chai", "Wan Chai;灣仔;摩利臣山"],
  ["HK Island", "Wan Chai", "Causeway Bay", "Causeway Bay;銅鑼灣;鵝頸;勿地臣街;Times Square"],
  ["HK Island", "Wan Chai", "Happy Valley", "Happy Valley;跑馬地;禮頓山;連道;樂活道"],
  ["HK Island", "Wan Chai", "Tai Hang", "Tai Hang;大坑"],
  ["HK Island", "Wan Chai", "So Kon Po", "So Kon Po;掃桿埔"],
  ["HK Island", "Wan Chai", "Jardine's Lookout", "Jardine's Lookout;Jardines Lookout;渣甸山"],
  ["HK Island", "Eastern", "Tin Hau", "Tin Hau;天后"],
  ["HK Island", "Eastern", "Braemar Hill", "Braemar Hill;寶馬山;雲景道"],
  ["HK Island", "Eastern", "North Point", "North Point;北角"],
  ["HK Island", "Eastern", "Quarry Bay", "Quarry Bay;鰂魚涌"],
  ["HK Island", "Eastern", "Tai Koo", "Tai Koo;Taikoo;Taikoo Shing;太古;太古城;康山;Kornhill"],
  ["HK Island", "Eastern", "Sai Wan Ho", "Sai Wan Ho;西灣河;耀東;耀興道"],
  ["HK Island", "Eastern", "Shau Kei Wan", "Shau Kei Wan;筲箕灣;愛秩序灣;愛蝶灣;Aldrich Bay"],
  ["HK Island", "Eastern", "Chai Wan", "Chai Wan;柴灣;杏花邨;Heng Fa Chuen;盛泰道;盛康里"],
  ["HK Island", "Eastern", "Siu Sai Wan", "Siu Sai Wan;小西灣"],
  ["HK Island", "Southern", "Pok Fu Lam", "Pok Fu Lam;薄扶林;沙灣;Sandy Bay"],
  ["HK Island", "Southern", "Aberdeen", "Aberdeen;香港仔;田灣"],
  ["HK Island", "Southern", "Ap Lei Chau", "Ap Lei Chau;鴨脷洲"],
  ["HK Island", "Southern", "Wong Chuk Hang", "Wong Chuk Hang;黃竹坑"],
  ["HK Island", "Southern", "Shouson Hill", "Shouson Hill;壽臣山"],
  ["HK Island", "Southern", "Repulse Bay", "Repulse Bay;淺水灣"],
  ["HK Island", "Southern", "Deep Water Bay", "Deep Water Bay;深水灣"],
  ["HK Island", "Southern", "Chung Hom Kok", "Chung Hom Kok;舂磡角;舂坎角"],
  ["HK Island", "Southern", "Stanley", "Stanley;赤柱"],
  ["HK Island", "Southern", "Tai Tam", "Tai Tam;大潭"],
  ["HK Island", "Southern", "Shek O", "Shek O;石澳"],
  ["HK Island", "Southern", "Wah Fu", "Wah Fu;華富;華貴;雞籠灣;Kellett Bay;瀑布灣;華林徑"],
  ["HK Island", "Southern", "Chi Fu", "Chi Fu;置富;置富花園"],  ["KL", "Yau Tsim Mong", "Tsim Sha Tsui", "Tsim Sha Tsui;Tsimshatsui;尖沙咀"],
  ["KL", "Yau Tsim Mong", "Yau Ma Tei", "Yau Ma Tei;油麻地"],
  ["KL", "Yau Tsim Mong", "West Kowloon Reclamation", "West Kowloon Reclamation;West Kowloon;Wesk Kowloon;西九龍填海區;西九龍"],
  ["KL", "Yau Tsim Mong", "King's Park", "King's Park;Kings Park;京士柏"],
  ["KL", "Yau Tsim Mong", "Mong Kok", "Mong Kok;Mongkok;旺角;太子界限街;太子基堤道;砵蘭街387;界限街104A"],
  ["KL", "Yau Tsim Mong", "Tai Kok Tsui", "Tai Kok Tsui;大角咀;奧海城;奧運;Olympian City;富榮花園"],
  ["KL", "Yau Tsim Mong", "Jordan", "Jordan;佐敦"],
  ["KL", "Sham Shui Po", "Mei Foo", "Mei Foo;美孚"],
  ["KL", "Sham Shui Po", "Lai Chi Kok", "Lai Chi Kok;荔枝角"],
  ["KL", "Sham Shui Po", "Cheung Sha Wan", "Cheung Sha Wan;長沙灣;李鄭屋;廣利道;蘇屋;永康街"],
  ["KL", "Sham Shui Po", "Sham Shui Po", "Sham Shui Po;深水埗"],
  ["KL", "Sham Shui Po", "Shek Kip Mei", "Shek Kip Mei;石硤尾;白田;培德街"],
  ["KL", "Sham Shui Po", "Yau Yat Tsuen", "Yau Yat Tsuen;又一村"],
  ["KL", "Sham Shui Po", "Tai Wo Ping", "Tai Wo Ping;大窩坪;Piper's Hill;郝德傑道"],
  ["KL", "Sham Shui Po", "Stonecutters Island", "Stonecutters Island;昂船洲"],
  ["KL", "Kowloon City", "Hung Hom", "Hung Hom;紅磡;Hok Yuen;鶴園;老龍坑"],
  ["KL", "Kowloon City", "To Kwa Wan", "To Kwa Wan;土瓜灣"],
  ["KL", "Kowloon City", "Ma Tau Kok", "Ma Tau Kok;馬頭角"],
  ["KL", "Kowloon City", "Ma Tau Wai", "Ma Tau Wai;馬頭圍;靠背壟;農圃道;天光道;十二號山"],
  ["KL", "Kowloon City", "Kai Tak", "Kai Tak;啟德"],
  ["KL", "Kowloon City", "Kowloon City", "Kowloon City;九龍城"],
  ["KL", "Kowloon City", "Ho Man Tin", "Ho Man Tin;何文田;加多利山;Kadoorie Hill;採石山;常盛街;常和街"],
  ["KL", "Kowloon City", "Kowloon Tong", "Kowloon Tong;九龍塘;九龍仔;Kowloon Tsai;喇沙利道;嘉林邊道;牛津道;慕禮道;蘭開夏道;東寶庭道;Inverness Rd;界限街166"],
  ["KL", "Kowloon City", "Beacon Hill", "Beacon Hill;筆架山"],
  ["KL", "Kowloon City", "Whampoa", "Whampoa;黃埔;海逸豪園;Laguna Verde"],
  ["KL", "Wong Tai Sin", "San Po Kong", "San Po Kong;新蒲崗;太子道東596"],
  ["KL", "Wong Tai Sin", "Wong Tai Sin", "Wong Tai Sin;黃大仙;竹園;Chuk Yuen;馬仔坑;白鶴山"],
  ["KL", "Wong Tai Sin", "Tung Tau", "Tung Tau;東頭"],
  ["KL", "Wong Tai Sin", "Wang Tau Hom", "Wang Tau Hom;橫頭磡"],
  ["KL", "Wong Tai Sin", "Lok Fu", "Lok Fu;樂富;老虎岩;富美東街"],
  ["KL", "Wong Tai Sin", "Diamond Hill", "Diamond Hill;鑽石山;上元嶺;斧山道"],
  ["KL", "Wong Tai Sin", "Tsz Wan Shan", "Tsz Wan Shan;慈雲山"],
  ["KL", "Wong Tai Sin", "Ngau Chi Wan", "Ngau Chi Wan;牛池灣;彩虹邨;彩虹道;Choi Hung;Wong Kuk Ave"],
  ["KL", "Kwun Tong", "Ping Shek", "Ping Shek;坪石"],
  ["KL", "Kwun Tong", "Kowloon Bay", "Kowloon Bay;九龍灣"],
  ["KL", "Kwun Tong", "Ngau Tau Kok", "Ngau Tau Kok;牛頭角"],
  ["KL", "Kwun Tong", "Jordan Valley", "Jordan Valley;佐敦谷"],
  ["KL", "Kwun Tong", "Kwun Tong", "Kwun Tong;觀塘;APM;協和街"],
  ["KL", "Kwun Tong", "Sau Mau Ping", "Sau Mau Ping;秀茂坪;茶寮坳;Cha Liu Au;順安;順利;順天;Lee On Rd;和康徑;曉明街;安泰邨;安泰"],
  ["KL", "Kwun Tong", "Lam Tin", "Lam Tin;藍田;麗港城;Laguna City;茶果嶺;Cha Kwo Ling;晒草灣;廣田;Cheung Lung Tin"],
  ["KL", "Kwun Tong", "Yau Tong", "Yau Tong;油塘"],
  ["KL", "Kwun Tong", "Lei Yue Mun", "Lei Yue Mun;鯉魚門"],
  ["NT", "Kwai Tsing", "Kwai Chung", "Kwai Chung;葵涌;石籬;Shek Lei"],
  ["NT", "Kwai Tsing", "Kwai Fong", "Kwai Fong;葵芳"],
  ["NT", "Kwai Tsing", "Tsing Yi", "Tsing Yi;青衣"],
  ["NT", "Tsuen Wan", "Tsuen Wan", "Tsuen Wan;荃灣;海濱花園;Riviera Gardens"],
  ["NT", "Tsuen Wan", "Lei Muk Shue", "Lei Muk Shue;梨木樹"],
  ["NT", "Tsuen Wan", "Ting Kau", "Ting Kau;汀九"],
  ["NT", "Tsuen Wan", "Sham Tseng", "Sham Tseng;深井"],
  ["NT", "Tsuen Wan", "Tsing Lung Tau", "Tsing Lung Tau;青龍頭"],
  ["NT", "Tsuen Wan", "Ma Wan", "Ma Wan;馬灣"],
  ["NT", "Tsuen Wan", "Sunny Bay", "Sunny Bay;欣澳"],
  ["NT", "Tuen Mun", "Tai Lam Chung", "Tai Lam Chung;大欖涌"],
  ["NT", "Tuen Mun", "So Kwun Wat", "So Kwun Wat;掃管笏"],
  ["NT", "Tuen Mun", "Tuen Mun", "Tuen Mun;屯門;新墟;San Hui;景峰徑;蝴蝶灣;Butterfly Bay"],
  ["NT", "Tuen Mun", "Lam Tei", "Lam Tei;藍地"],
  ["NT", "Yuen Long", "Hung Shui Kiu", "Hung Shui Kiu;洪水橋"],
  ["NT", "Yuen Long", "Ha Tsuen", "Ha Tsuen;廈村"],
  ["NT", "Yuen Long", "Lau Fau Shan", "Lau Fau Shan;流浮山"],
  ["NT", "Yuen Long", "Tin Shui Wai", "Tin Shui Wai;天水圍"],
  ["NT", "Yuen Long", "Yuen Long", "Yuen Long;元朗;凹頭;Au Tau"],
  ["NT", "Yuen Long", "San Tin", "San Tin;新田;米埔;Mai Po;錦綉花園;Fairview Park"],
  ["NT", "Yuen Long", "Lok Ma Chau", "Lok Ma Chau;落馬洲"],
  ["NT", "Yuen Long", "Kam Tin", "Kam Tin;錦田"],
  ["NT", "Yuen Long", "Shek Kong", "Shek Kong;石崗"],
  ["NT", "Yuen Long", "Pat Heung", "Pat Heung;八鄉"],
  ["NT", "North", "Fanling", "Fanling;粉嶺;打鼓嶺;Ta Kwu Ling;坪輋"],
  ["NT", "North", "Luen Wo Hui", "Luen Wo Hui;聯和墟"],
  ["NT", "North", "Sheung Shui", "Sheung Shui;上水;古洞;Kwu Tung;金錢村"],
  ["NT", "North", "Shek Wu Hui", "Shek Wu Hui;石湖墟"],
  ["NT", "North", "Sha Tau Kok", "Sha Tau Kok;沙頭角"],
  ["NT", "North", "Luk Keng", "Luk Keng;鹿頸"],
  ["NT", "North", "Wu Kau Tang", "Wu Kau Tang;烏蛟騰"],
  ["NT", "Tai Po", "Tai Po Market", "Tai Po Market;大埔墟"],
  ["NT", "Tai Po", "Tai Po", "Tai Po;大埔;汀角;露屏路;Ting Kok;林村;Lam Tsuen;太和邨;康樂園;Hong Lok Yuen;天賦海灣;Providence Bay;科進路"],
  ["NT", "Tai Po", "Tai Po Kau", "Tai Po Kau;大埔滘"],
  ["NT", "Tai Po", "Tai Mei Tuk", "Tai Mei Tuk;大尾篤"],
  ["NT", "Tai Po", "Shuen Wan", "Shuen Wan;船灣"],
  ["NT", "Tai Po", "Cheung Muk Tau", "Cheung Muk Tau;樟木頭"],
  ["NT", "Tai Po", "Kei Ling Ha", "Kei Ling Ha;企嶺下"],
  ["NT", "Sha Tin", "Tai Wai", "Tai Wai;大圍;美田;名城;World Wide Gardens;世界花園"],
  ["NT", "Sha Tin", "Sha Tin", "Sha Tin;Shatin;沙田;小瀝源;Siu Lek Yuen;帝堡城;Castello;Lek Yuen;瀝源"],
  ["NT", "Sha Tin", "Fo Tan", "Fo Tan;火炭"],
  ["NT", "Sha Tin", "Ma Liu Shui", "Ma Liu Shui;馬料水"],
  ["NT", "Sha Tin", "Wu Kai Sha", "Wu Kai Sha;烏溪沙"],
  ["NT", "Sha Tin", "Ma On Shan", "Ma On Shan;馬鞍山"],
  ["NT", "Tai Po", "Sai Sha", "Sai Sha;西沙"],
  ["NT", "Sai Kung", "Clear Water Bay", "Clear Water Bay;清水灣"],
  ["NT", "Sai Kung", "Sai Kung", "Sai Kung;西貢"],
  ["NT", "Sai Kung", "Tai Mong Tsai", "Tai Mong Tsai;大網仔"],
  ["NT", "Sai Kung", "Tseung Kwan O", "Tseung Kwan O;將軍澳;寶琳;Po Lam;翠林;Tsui Lam;康盛花園;Hong Sing Garden;魷魚灣;佳景路;日出康城;LOHAS;緻藍天;唐明街"],
  ["NT", "Sai Kung", "Hang Hau", "Hang Hau;坑口"],
  ["NT", "Sai Kung", "Tiu Keng Leng", "Tiu Keng Leng;調景嶺;照鏡環;Chiu Keng Wan;彩明;翠嶺路;維景灣;Ocean Shores;澳景路"],
  ["NT", "Sai Kung", "Ma Yau Tong", "Ma Yau Tong;馬游塘"],
  ["NT", "Islands", "Cheung Chau", "Cheung Chau;長洲"],
  ["NT", "Islands", "Peng Chau", "Peng Chau;坪洲"],
  ["NT", "Islands", "Lantau Island", "Lantau Island;Lantau;大嶼山;大澳;Tai O;愉景灣;Discovery Bay;梅窩;Mui Wo"],
  ["NT", "Islands", "Tung Chung", "Tung Chung;東涌;逸東邨;Yat Tung;Caribbean Coast;Kin Tung Rd"],
  ["NT", "Islands", "Lamma Island", "Lamma Island;Lamma;南丫島"]
];

const args = parseArgs(process.argv.slice(2));
if (args.help) {
  printHelp();
  process.exit(0);
}

loadDotEnv(path.join(__dirname, ".env"));

const inputPath = path.resolve(__dirname, args.input || DEFAULT_INPUT);
const outputPath = path.resolve(__dirname, args.output || DEFAULT_OUTPUT);
const apiKey = args.apiKey || process.env.GOOGLE_MAPS_API_KEY || "";
const useGoogle = !args.noGoogle && Boolean(apiKey);

if (!fs.existsSync(inputPath)) die("Input file not found: " + inputPath);
if (!useGoogle) console.log("Google check skipped: no API key provided or --no-google was used.");

const areaIndex = buildAreaIndex();
const input = parseCsv(fs.readFileSync(inputPath, "utf8").replace(/^\uFEFF/, ""));
const outputHeaders = buildOutputHeaders(input.headers);
const cleanedRows = [];
let googleCalls = 0;
let autoFixed = 0;
let needsCheck = 0;

for (let index = 0; index < input.rows.length; index += 1) {
  if (args.limit != null && index >= args.limit) break;
  const row = normalizeInputRow(input.rows[index], input.headers);
  const result = await cleanRow(row, { areaIndex, apiKey, useGoogle, args });
  if (result.row.Clean_Status === "Auto Fixed") autoFixed += 1;
  if (result.row.Clean_Status === "Needs Check") needsCheck += 1;
  googleCalls += result.googleCalls;
  cleanedRows.push(result.row);
  if ((index + 1) % 100 === 0) console.log("Processed " + (index + 1) + " rows...");
}

await writeCsv(outputPath, cleanedRows, outputHeaders);
console.log("Done.");
console.log("Input: " + inputPath);
console.log("Output: " + outputPath);
console.log("Rows written: " + cleanedRows.length);
console.log("Auto fixed: " + autoFixed);
console.log("Needs check: " + needsCheck);
console.log("Google calls: " + googleCalls);async function cleanRow(row, context) {
  const reasons = [];
  const geoStatuses = [];
  let googleCalls = 0;
  let geoDistance = "";

  for (const key of Object.keys(row)) row[key] = cleanText(row[key]);
  const originalAddress = row.Address;
  const addressQuality = getAddressQuality(row.Address);
  if (addressQuality !== "OK") reasons.push(addressQuality);

  let area = resolveArea(row, context.areaIndex);
  if (area?.district) applyArea(row, area, reasons);
  else if (area?.region) {
    row.Region = area.region;
    reasons.push("District/SubDistrict not resolved from existing fields");
  } else reasons.push("Area not resolved from existing fields");

  const originalLat = parseCoordinate(row.Latitude);
  const originalLng = parseCoordinate(row.Longitude);
  const hasValidCoordinates = isHongKongCoordinate(originalLat, originalLng);
  if (!hasValidCoordinates) reasons.push("Missing or invalid HK coordinates");

  const shouldCallGoogle = context.useGoogle && (
    context.args.forceGoogle ||
    addressQuality !== "OK" ||
    !area?.district ||
    !hasValidCoordinates
  );

  if (shouldCallGoogle) {
    const query = buildGoogleQuery(row, area);
    const forward = query ? await geocode(query, context) : null;
    if (forward) googleCalls += 1;

    const reverse = hasValidCoordinates ? await reverseGeocode(originalLat, originalLng, context) : null;
    if (reverse) googleCalls += 1;

    if (forward?.location) {
      if (hasValidCoordinates) {
        const distance = haversineMeters(originalLat, originalLng, forward.location.lat, forward.location.lng);
        geoDistance = Math.round(distance).toString();
        if (distance <= context.args.distanceOkMeters) {
          geoStatuses.push("Forward geocode matched existing coordinates");
          if (addressQuality !== "OK" && forward.formattedAddress) {
            row.Address = forward.formattedAddress;
            reasons.push("Address auto-filled from Google forward geocode");
          }
        } else if (distance <= context.args.distanceReviewMeters) {
          geoStatuses.push("Forward geocode close but should be checked");
          reasons.push("Google coordinate differs by " + Math.round(distance) + "m");
        } else {
          geoStatuses.push("Forward geocode conflicts with existing coordinates");
          reasons.push("Google coordinate conflict: " + Math.round(distance) + "m");
        }
      } else {
        row.Latitude = formatCoordinate(forward.location.lat);
        row.Longitude = formatCoordinate(forward.location.lng);
        geoStatuses.push("Coordinates auto-filled from Google forward geocode");
        reasons.push("Coordinates auto-filled from Google");
      }

      if ((!row.Address || addressQuality !== "OK") && forward.formattedAddress) {
        row.Address = forward.formattedAddress;
      }

      if (!area?.district) {
        const googleArea = resolveArea({ ...row, Address: forward.formattedAddress || row.Address }, context.areaIndex);
        if (googleArea) {
          area = googleArea;
          applyArea(row, googleArea, reasons);
        }
      }
    } else if (shouldCallGoogle) {
      geoStatuses.push("Forward geocode returned no result");
    }

    if (reverse?.formattedAddress) {
      if (!row.Address || getAddressQuality(row.Address) !== "OK") {
        row.Address = reverse.formattedAddress;
        reasons.push("Address auto-filled from Google reverse geocode");
      }
      if (!area?.district) {
        const reverseArea = resolveArea({ ...row, Address: reverse.formattedAddress }, context.areaIndex);
        if (reverseArea) {
          area = reverseArea;
          applyArea(row, reverseArea, reasons);
        }
      }
    }
  } else if (!context.useGoogle) {
    geoStatuses.push("Google check skipped");
  } else {
    geoStatuses.push("Google check not needed");
  }

  const finalLat = parseCoordinate(row.Latitude);
  const finalLng = parseCoordinate(row.Longitude);
  if (Number.isFinite(finalLat) && Number.isFinite(finalLng)) {
    row.LatLng = formatCoordinate(finalLat) + "," + formatCoordinate(finalLng);
  }

  if (DROP_COLUMNS.has("Shelter")) delete row.Shelter;

  const hasConflict = reasons.some((reason) => /conflict|invalid|not resolved|Too short|generic|differs/i.test(reason));
  const hasAutoFix = reasons.some((reason) => /auto-filled|Corrected|Moved/i.test(reason));
  row.Clean_Status = hasConflict ? "Needs Check" : hasAutoFix ? "Auto Fixed" : "OK";
  row.Clean_Reason = unique(reasons).join("; ");
  row.Geo_Check_Status = unique(geoStatuses).join("; ") || "Not checked";
  row.Geo_Distance_Meters = geoDistance;
  row.SubDistrict = row.SubDistrict || "";

  return { row, googleCalls };
}

function applyArea(row, area, reasons) {
  const before = [row.Region, row.District, row.SubDistrict || ""].join("|");
  row.Region = area.region;
  row.District = area.district;
  row.SubDistrict = area.subDistrict;
  const after = [row.Region, row.District, row.SubDistrict].join("|");
  if (before !== after) reasons.push("Area corrected from " + area.matchedAlias);
}

function resolveArea(row, areaIndex) {
  const fields = [
    { name: "District", value: row.District, exact: true },
    { name: "Region", value: row.Region, exact: true },
    { name: "Address", value: row.Address, exact: false },
    { name: "Name", value: row.Name, exact: false }
  ];

  for (const field of fields) {
    const key = normalizeKey(field.value);
    if (!key) continue;
    const exactArea = areaIndex.exactAlias.get(key);
    if (exactArea) return { ...exactArea, matchedField: field.name, matchedAlias: field.value };
    const exactDistrict = areaIndex.exactDistrict.get(key);
    if (exactDistrict) return { ...exactDistrict, matchedField: field.name, matchedAlias: field.value };
  }

  for (const field of fields.filter((item) => !item.exact)) {
    const normalized = normalizeKey(field.value);
    if (!normalized) continue;
    for (const item of areaIndex.containsAliases) {
      if (item.key.length < 3 && /^[a-z0-9 ]+$/i.test(item.key)) continue;
      if (normalized === item.key || normalized.includes(item.key)) {
        return { ...item.area, matchedField: field.name, matchedAlias: item.alias };
      }
    }
  }

  const region = normalizeRegion(row.Region);
  if (region) return { region, district: cleanText(row.District), subDistrict: "", matchedField: "Region", matchedAlias: row.Region };
  return null;
}

function buildAreaIndex() {
  const exactAlias = new Map();
  const exactDistrict = new Map();
  const containsAliases = [];
  for (const [region, district, subDistrict, aliasText] of AREA_GROUPS) {
    const area = { region, district, subDistrict };
    const districtKey = normalizeKey(district);
    if (districtKey && !exactDistrict.has(districtKey)) exactDistrict.set(districtKey, { region, district, subDistrict: "" });
    const aliases = unique([subDistrict, district, ...aliasText.split(";")]);
    for (const alias of aliases) {
      const key = normalizeKey(alias);
      if (!key) continue;
      if (!exactAlias.has(key)) exactAlias.set(key, area);
      containsAliases.push({ key, alias, area });
    }
  }
  containsAliases.sort((a, b) => b.key.length - a.key.length || a.key.localeCompare(b.key));
  return { exactAlias, exactDistrict, containsAliases };
}

function normalizeRegion(value) {
  const key = normalizeKey(value);
  if (!key) return "";
  return REGION_ALIASES.get(key) || "";
}

function getAddressQuality(address) {
  const text = cleanText(address);
  if (!text) return "Missing address";
  const compact = text.replace(/[\s,，.。;；:：()（）\-_/\\]/g, "");
  if (["香港", "Hong Kong", "HK"].includes(text)) return "Address too generic";
  if (compact.length <= 6) return "Address too short";
  if (/https?:\/\//i.test(text) || /www\./i.test(text)) return "Address contains website-like text";
  if (/[+＋]\d/.test(text)) return "Address contains search residue";
  return "OK";
}

function buildGoogleQuery(row, area) {
  return unique([
    row.Name,
    row.Address,
    area?.subDistrict,
    area?.district || row.District,
    regionLongName(area?.region || row.Region),
    "Hong Kong"
  ].map(cleanText).filter(Boolean)).join(", ");
}async function geocode(query, context) {
  const url = new URL("https://maps.googleapis.com/maps/api/geocode/json");
  url.searchParams.set("address", query);
  url.searchParams.set("language", context.args.language);
  url.searchParams.set("region", "hk");
  url.searchParams.set("components", "country:HK");
  url.searchParams.set("key", context.apiKey);
  const json = await requestJson(url, context.args);
  const first = json.results?.[0];
  return first ? {
    formattedAddress: first.formatted_address || "",
    location: first.geometry?.location || null,
    placeId: first.place_id || ""
  } : null;
}

async function reverseGeocode(lat, lng, context) {
  const url = new URL("https://maps.googleapis.com/maps/api/geocode/json");
  url.searchParams.set("latlng", lat + "," + lng);
  url.searchParams.set("language", context.args.language);
  url.searchParams.set("key", context.apiKey);
  const json = await requestJson(url, context.args);
  const first = json.results?.[0];
  return first ? {
    formattedAddress: first.formatted_address || "",
    location: first.geometry?.location || null,
    placeId: first.place_id || ""
  } : null;
}

async function requestJson(url, args) {
  let lastError = null;
  for (let attempt = 0; attempt <= args.retries; attempt += 1) {
    if (args.sleepMs > 0) await sleep(args.sleepMs);
    try {
      const response = await fetch(url);
      const json = await response.json();
      if (!response.ok) throw new Error("HTTP " + response.status + ": " + JSON.stringify(json).slice(0, 200));
      if (!["OK", "ZERO_RESULTS"].includes(json.status)) {
        throw new Error("Google API status " + json.status + ": " + (json.error_message || ""));
      }
      return json;
    } catch (error) {
      lastError = error;
      if (attempt >= args.retries) throw error;
      await sleep(Math.min(1000 * (attempt + 1), 4000));
    }
  }
  throw lastError;
}

function parseArgs(argv) {
  const parsed = {
    input: "",
    output: "",
    apiKey: "",
    noGoogle: false,
    forceGoogle: false,
    limit: null,
    language: "zh-HK",
    sleepMs: 120,
    retries: 2,
    distanceOkMeters: DEFAULT_DISTANCE_OK_METERS,
    distanceReviewMeters: DEFAULT_DISTANCE_REVIEW_METERS,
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
      case "--api-key": parsed.apiKey = next(); break;
      case "--no-google": parsed.noGoogle = true; break;
      case "--force-google": parsed.forceGoogle = true; break;
      case "--limit": parsed.limit = parseNonNegativeInt(next(), "--limit"); break;
      case "--language": parsed.language = next(); break;
      case "--sleep-ms": parsed.sleepMs = parseNonNegativeInt(next(), "--sleep-ms"); break;
      case "--retries": parsed.retries = parseNonNegativeInt(next(), "--retries"); break;
      case "--distance-ok": parsed.distanceOkMeters = parseNonNegativeInt(next(), "--distance-ok"); break;
      case "--distance-review": parsed.distanceReviewMeters = parseNonNegativeInt(next(), "--distance-review"); break;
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
  node enrich_locations.mjs

Default behavior:
  Reads  Master_Enriched.csv
  Writes Master_Enriched_Cleaned.csv

Google Maps:
  Set GOOGLE_MAPS_API_KEY in .env or pass --api-key YOUR_KEY.
  Without an API key, the script still cleans Region/District/SubDistrict and removes Shelter.

Options:
  --input FILE             Input CSV. Default: Master_Enriched.csv
  --output FILE            Output CSV. Default: Master_Enriched_Cleaned.csv
  --api-key KEY            Google Maps API key. Can also use GOOGLE_MAPS_API_KEY.
  --no-google              Skip Google forward/reverse geocode checks.
  --force-google           Run Google checks for every row.
  --limit N                Process only first N rows, useful for testing.
  --language CODE          Google response language. Default: zh-HK.
  --sleep-ms N             Delay between Google calls. Default: 120.
  --retries N              Google request retries. Default: 2.
  --distance-ok N          <= N meters is treated as coordinate match. Default: 100.
  --distance-review N      > distance-ok and <= N meters is review range. Default: 200.
`);
}

function parseNonNegativeInt(value, label) {
  const number = Number.parseInt(value, 10);
  if (!Number.isFinite(number) || number < 0) die(label + " must be a non-negative integer.");
  return number;
}

function loadDotEnv(filePath) {
  if (!fs.existsSync(filePath)) return;
  const text = fs.readFileSync(filePath, "utf8").replace(/^\uFEFF/, "");
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const index = trimmed.indexOf("=");
    if (index < 0) continue;
    const key = trimmed.slice(0, index).trim();
    const value = trimmed.slice(index + 1).trim().replace(/^['\"]|['\"]$/g, "");
    if (key && process.env[key] === undefined) process.env[key] = value;
  }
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
}

function buildOutputHeaders(headers) {
  const output = [];
  for (const header of headers) {
    if (!DROP_COLUMNS.has(header) && !output.includes(header)) output.push(header);
    if (header === "District" && !output.includes("SubDistrict")) output.push("SubDistrict");
  }
  for (const header of STATUS_COLUMNS) if (!output.includes(header)) output.push(header);
  return output;
}

function normalizeInputRow(row, headers) {
  const output = {};
  for (const header of headers) {
    if (!DROP_COLUMNS.has(header)) output[header] = row[header] ?? "";
  }
  for (const header of STATUS_COLUMNS) if (!(header in output)) output[header] = "";
  return output;
}

async function writeCsv(filePath, rows, headers) {
  const lines = [headers.map(csvEscape).join(",")];
  for (const row of rows) lines.push(headers.map((header) => csvEscape(row[header] ?? "")).join(","));
  fs.writeFileSync(filePath, "\uFEFF" + lines.join("\r\n") + "\r\n", "utf8");
}

function csvEscape(value) {
  const text = cleanText(value);
  return /[",\r\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
}function cleanText(value) {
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

function parseCoordinate(value) {
  if (value == null || value === "") return NaN;
  const number = Number(value);
  return Number.isFinite(number) ? number : NaN;
}

function isHongKongCoordinate(lat, lng) {
  return Number.isFinite(lat) && Number.isFinite(lng)
    && lat >= HK_BOUNDS.minLat && lat <= HK_BOUNDS.maxLat
    && lng >= HK_BOUNDS.minLng && lng <= HK_BOUNDS.maxLng;
}

function formatCoordinate(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return "";
  return Number.parseFloat(number.toFixed(7)).toString();
}

function haversineMeters(lat1, lng1, lat2, lng2) {
  const radius = 6371000;
  const toRad = (degree) => degree * Math.PI / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * radius * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function regionLongName(region) {
  const normalized = normalizeRegion(region) || region;
  if (normalized === "HK Island") return "Hong Kong Island";
  if (normalized === "KL") return "Kowloon";
  if (normalized === "NT") return "New Territories";
  return cleanText(region);
}

function unique(values) {
  return [...new Set(values.map(cleanText).filter(Boolean))];
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function die(message) {
  console.error(message);
  process.exit(1);
}
