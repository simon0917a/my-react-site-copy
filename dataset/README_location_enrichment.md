# Location Enrichment Program

這個資料夾新增了 `enrich_locations.mjs`，用 Google Maps API 幫 `Master_Clean.json` / `Master_Clean.csv` 補回：

- `Address`
- `Latitude`
- `Longitude`

`District`、`LatLng`、`Shelter` 不會自動計算；已有的值會保留，缺的會繼續留空。

## 需要開啟的 Google APIs

在同一個 Google Cloud project/API key 下，建議開啟：

- Places API
- Geocoding API

程式預設先用新版 Places Text Search，再用 Geocoding API 查經緯度。如果你的 key 只開了舊版 Places API，可以加 `--places-mode legacy`。

## 先做 dry run

不會打 API，也不會輸出檔案，只看會處理哪些列：

```powershell
node .\enrich_locations.mjs --dry-run --limit 10
```

## 小批測試

建議先跑 10 至 20 筆，確認結果格式和費用都 OK：

```powershell
$env:GOOGLE_MAPS_API_KEY="你的_google_maps_api_key"
node .\enrich_locations.mjs --limit 20
```

如果新版 Places API 不可用，試舊版：

```powershell
node .\enrich_locations.mjs --limit 20 --places-mode legacy
```

## 跑完整資料

確認小批結果 OK 後，移除 `--limit`。程式會自動從最完整的 `Master_Enriched.json`、`Master_Enriched.checkpoint.json` 或 `Master_Enriched.saved-*.json` 繼續，不會從 `Master_Clean.json` 重來：

```powershell
node .\enrich_locations.mjs
```

## 預設輸出

程式不會覆蓋原本的 `Master_Clean.json` / `Master_Clean.csv`。

預設會生成：

- `Master_Enriched.json`
- `Master_Enriched.csv`
- `lookup_report.csv`
- `.google_maps_cache.json`
- `Master_Enriched.checkpoint.json`
- `lookup_report.checkpoint.csv`

`lookup_report.csv` 會記錄每列用了什麼 query、Places / Geocoding 是否成功、以及錯誤訊息。`.google_maps_cache.json` 會保存 API 回應，重跑時可避免相同 query 重複收費/重複查詢。

程式預設每 25 筆才保存一次 cache，並會在 cache 被 Windows、同步服務或防毒短暫鎖住時自動重試。即使 cache 保存失敗，主程式也只會顯示 warning，不會整個停掉。

程式也會每 50 筆保存一次 checkpoint。如果最後寫 `Master_Enriched.csv` 或 `Master_Enriched.json` 時檔案被 Excel、預覽器、同步服務或防毒鎖住，程式會把最新資料保存到 `Master_Enriched.saved-時間戳.json` / `.csv`，並在終端顯示實際路徑，不會 crash，也不會把原本檔案清空。

## 常用選項

```powershell
node .\enrich_locations.mjs `
  --input Master_Clean.csv `
  --output-json Master_Enriched.json `
  --output-csv Master_Enriched.csv `
  --report lookup_report.csv `
  --limit 50
```

自訂 Places 搜尋 query：

```powershell
node .\enrich_locations.mjs --query-template "{Name}, {Sub_Category}, {Region}, Hong Kong" --limit 20
```

如果 `.google_maps_cache.json` 經常被鎖，可以改用普通檔名：

```powershell
node .\enrich_locations.mjs --cache google_maps_cache.json --limit 50
```

如果想再減少 cache 寫入次數：

```powershell
node .\enrich_locations.mjs --cache-every 100
```

`--cache-every 0` 代表中途不保存 cache，只在最後嘗試保存一次。

如果想減少 checkpoint 寫入次數：

```powershell
node .\enrich_locations.mjs --checkpoint-every 100
```

如果真的想忽略所有已生成結果、重新從 `Master_Clean.json` 開始：

```powershell
node .\enrich_locations.mjs --no-resume --limit 20
```

如果 Geocoding API 找不到座標，但 Places API 有回傳座標，可以允許 fallback：

```powershell
node .\enrich_locations.mjs --use-place-location-fallback --limit 20
```
