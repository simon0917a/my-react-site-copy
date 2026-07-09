# Citybus POI Map

React + Vite wrapper for the Citybus POI / Bus Shelter map tool. The original all-in-one HTML page has been split into a React UI shell and a legacy runtime script so the interface can keep improving without losing existing map, search, filtering, favorite, export, and nearby-query behavior.

## Latest UI Changes

- Increased Location virtual row height only while nearby shelter-count sorting is active so the small count line has room to display.
- Show a small per-location nearby shelter count under the Location title while sorting Locations by nearby bus shelter count.
- Made the Nearby panel keep a consistent fixed height on small and mid-sized screens, regardless of whether nearby results are empty or long.
- Gave the small-screen Nearby panel a steadier fixed height with a viewport safety cap so it is neither too short nor too tall.
- Docked the small-screen Nearby panel flush to the lower-left edge and fixed first-click popup overlap by opening nearby results before focusing the map.
- Docked the Nearby panel to the lower-left map area on mid-sized screens and nudged focused map popups toward the upper-right space to reduce overlap.
- Prevented the Locations title/count from overlapping the sort buttons in narrow sidebar headers.
- Added a Locations nearby-count sort button that cycles bus shelters within 200m from high-to-low, low-to-high, then back to the original A-Z / Chinese order.
- Reduced map jank by stopping idle-frame map source refreshes; map data now refreshes from filter and search state changes.
- Refreshed the visible sidebar list after tab switches once nearby mode is cleared, preventing hidden-tab virtual lists from staying blank.
- Fixed cross-tab map-click clearing by resetting both Location and Bus Shelter map selection state before restoring the sidebar lists.
- Fixed an intermittent sidebar-empty state by routing map-clicked nearby Location markers through the same selection flow as normal Location markers.
- Added subtle selected map halos and zoom-gated Bus Shelter code labels so codes stay visible for selected shelters while low-zoom maps remain cleaner.
- Removed the extra clicked-location map dot, kept selected map icons above range circles, and framed Bus Shelter code labels in small boxes.
- Replaced Location category dots and map markers with category emoji icons, and added small Bus Shelter code labels under map pins.
- Changed Bus Shelters sorting to use shelter codes, with C codes before N codes, and swapped the sort toggle to 0-1 / 1-0 icons.
- Retuned the Nearby panel so it docks to the bottom edge while keeping a comfortable list height.
- Refined the sidebar search header so a shared `Search` label sits beside the Locations / Bus Shelters switch, with the active search field below it.
- Reworked the sidebar order so the Locations / Bus Shelters switch, active search field, and Location filters sit above the list actions and result list while preserving existing control IDs and runtime behavior.
- Reset now closes the open map popup, and map-clicked Locations / Bus Shelters reveal their matching left-list panel row with the existing clicked highlight.
- Tightened Nearby panel behavior with source-locked results, preview-only row clicks, safer two-line wrapping for long place names, active nearby-row highlighting, and a subtle persistent highlight for clicked left-list rows.
- Added a compact Nearby panel attached to the right edge of the left list as a taller context drawer. It appears after selecting a Location or Bus Shelter and lists matching items within 200m with distance, type metadata, and clickable rows.
- Added icon Search buttons to both Location and Bus Shelters search fields. Typing now stages the query, while clicking Search or pressing Enter applies the search to the lists and map state.
- Switching between the Locations and Bus Shelters sidebar tabs now exits any active select mode and clears pending selected rows.
- Added Phase 2/3A data-cleanup artifacts: public/data/hk-area-map.json, raw extracted JSON, normalized POI / Bus Shelter JSON, and normalization review reports.
- Cleaned corrupted ?? aliases from hk-area-map.json, restored UTF-8 Chinese locality aliases from 香港地區表.pdf, and reran node scripts/normalize-data.mjs.
- Current Phase 3A review counts: 2736 POIs / 339 Bus Shelters normalized, POI unknown area mapping reduced to 201, and Bus Shelter unknown area mapping remains 0. The app runtime still uses public/legacyMapApp.js until a later integration phase.
- Normalized Region values to full `Hong Kong Island`, `Kowloon`, and `New Territories` names, while moving district/locality values out of Region and into District for UI labels and Excel exports.
- Updated category colors to the requested palette for map markers, legend dots, and left-side list dots.
- Split Excel export Region and District into separate columns so filters and pivot tables can treat them as different business dimensions.
- Upgraded Excel exports to a multi-sheet workbook with Summary, a relationship-first Nearby Report for Location/Bus Shelter ad-planning matches, deduplicated detail sheets, plus header styling, frozen headers, filters, column widths, and numeric distance/coordinate cells.
- Cleaned up Excel exports with unified Source/Nearby columns, clearer field names, distance ranks, nearby status text, and more descriptive dated filenames.
- Virtualized the left-side Location and Bus Shelters lists so only the visible rows are rendered while preserving full search, sort, favorites, selection, export, and clicked-item behavior.
- Kept selected Location focus markers in their original category colors instead of forcing them to blue.
- Changed the Education category marker from purple to a cleaner sky blue.
- Removed the Bus Shelter focus ring; selected bus shelter pins now only enlarge slightly.
- Updated category marker colors to avoid red-like tones that conflict with Bus Shelter markers while keeping each category visually distinct.
- Refined the selected map marker treatment so Location highlights stay smaller and less visually aggressive.
- Removed the `Current view` map count summary from the map HUD.
- Kept `Back to selected`, `Locations`, `Bus Shelters`, and `Range` controls on one compact row where space allows.
- Lowered map marker stacking so dots do not float over the sidebar or popup content.
- Added clear X buttons inside the Location and Bus Shelters search fields so users can clear text search without resetting other filters.
- Added more bottom spacing inside the Filters drawer so the Sub-category field no longer sits against the drawer edge.
- Swapped the Excel export controls to the provided inline Lucide download SVG icon, while sort controls keep the provided A-Z and Z-A paths.
- Added search status summaries, clearer no-result messages, multi-token normalized search, and highlighted matched text in result lists.
- Fixed search state handling so typing in Location search or Bus Shelters search exits stale nearby-result mode.
- Location text search now also scopes the Bus Shelters list and map markers, matching category and sub-category filter behavior.
- Kept the Bus Shelters panel header actions on one line on desktop-sized sidebars.
- Hid repeated `Open in Mapbox` links inside map-only popup views.
- Fixed map-only `Open in Mapbox` views by restoring `fitToRecords` and showing the selected 200m range overlay around the opened location or bus shelter.
- Removed dense-view zoom limit; all mapped points now display at all zoom levels instead of limiting to 300.
- Location lists now render every matching mapped location instead of stopping at the first 300 records.
- Added sort buttons in Locations and Bus Shelters headers to toggle A-Z (English first, then Chinese by stroke) and Z-A order.
- Added persistent green highlight on clicked location list items, matching the hover style.
- Improved `Open in Mapbox` popup actions so they open a map-only view with the same points, selected marker area, and popup.
- Removed the visible Location `Fit` button.
- Renamed visible `Bus Stops` labels to `Bus Shelters`.
- Renamed visible `Clear` controls to `Reset`, while keeping select-mode `Clear all` for selected items.
- Hid the category buttons below `Sub-category`, leaving the select menus as the filter controls.
- `Select all` now becomes `Clear all` as soon as any item is selected.
- Export controls now use the provided inline download SVG icon.

## Earlier Refactor

- `src/App.jsx` is now a React component tree:
  - `AppHeader`
  - `LocationTools`
  - `LocationPanel`
  - `BusStopPanel`
  - `ControlPanel`
  - `MapCanvas`
- The original embedded HTML script was moved to `public/legacyMapApp.js`.
- `src/App.css` and `src/index.css` replace the default Vite template styling.
- `eslint.config.js` ignores `public/legacyMapApp.js` because it is a legacy runtime asset rather than React source.

## Development

```bash
npm run dev
```

Local dev URL:

```text
http://127.0.0.1:5173/
```

```bash
npm run build
```

Builds the production app.

```bash
npm run lint
```

Runs ESLint against the React/Vite source.

## Project Structure

```text
public/
  legacyMapApp.js      Legacy map, data, filtering, export, and favorites logic
  data/                Phase 2/3A raw, area-map, and normalized JSON data artifacts
  favicon.svg
  icons.svg
  icons/               Static UI icon assets

reports/               Data audit and normalization review outputs
scripts/               Data extraction and normalization scripts

src/
  App.jsx              React UI shell
  App.css              App layout and controls
  index.css            Global reset and root sizing
  main.jsx             React entry point
```

## Mapbox Token

The legacy runtime still controls Mapbox token loading:

- If `EMBEDDED_MAPBOX_ACCESS_TOKEN` is set in `public/legacyMapApp.js`, the app auto-loads the map and hides manual token controls.
- If the embedded token is removed, users can enter a Mapbox access token in the UI.
- If `Remember token locally` is checked, the token is stored in browser `localStorage`.

## Verification

Run these after UI changes:

```bash
npm.cmd run lint
npm.cmd run build
```

The dev server should also return:

```text
GET /                  200
GET /legacyMapApp.js   200
```
