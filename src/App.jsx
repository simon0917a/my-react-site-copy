import { useEffect } from 'react'
import './App.css'

const LEGACY_SCRIPT_ID = 'citybus-legacy-map-app'
const LEGACY_SCRIPT_SRC = '/legacyMapApp.js'

function SortAzIcon({ className = 'sort-icon' }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`lucide lucide-arrow-down-az-icon lucide-arrow-down-a-z ${className}`}
      aria-hidden="true"
    >
      <path d="m3 16 4 4 4-4" />
      <path d="M7 20V4" />
      <path d="M20 8h-5" />
      <path d="M15 10V6.5a2.5 2.5 0 0 1 5 0V10" />
      <path d="M15 14h5l-5 6h5" />
    </svg>
  )
}

function SortCodeAscIcon({ className = 'sort-icon' }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`lucide lucide-arrow-down01-icon lucide-arrow-down-0-1 ${className}`}
      aria-hidden="true"
    >
      <path d="m3 16 4 4 4-4" />
      <path d="M7 20V4" />
      <rect x="15" y="4" width="4" height="6" ry="2" />
      <path d="M17 20v-6h-2" />
      <path d="M15 20h4" />
    </svg>
  )
}

function NearbyCountSortIcon({ className = 'sort-icon' }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`lucide lucide-arrow-down10-icon lucide-arrow-down-1-0 ${className}`}
      aria-hidden="true"
    >
      <path d="m3 16 4 4 4-4" />
      <path d="M7 20V4" />
      <path d="M17 10V4h-2" />
      <path d="M15 10h4" />
      <rect x="15" y="14" width="4" height="6" ry="2" />
    </svg>
  )
}

function ExportIcon({ className = 'export-icon' }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`lucide lucide-download-icon lucide-download ${className}`}
      aria-hidden="true"
    >
      <path d="M12 15V3" />
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <path d="m7 10 5 5 5-5" />
    </svg>
  )
}

function SearchIcon({ className = 'search-icon' }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`lucide lucide-search-icon lucide-search ${className}`}
      aria-hidden="true"
    >
      <path d="m21 21-4.34-4.34" />
      <circle cx="11" cy="11" r="8" />
    </svg>
  )
}

function CloseIcon({ className = 'close-icon' }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`lucide lucide-x-icon lucide-x ${className}`}
      aria-hidden="true"
    >
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  )
}

function TargetIcon({ className = 'map-tool-icon' }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="7" />
      <circle cx="12" cy="12" r="2" />
      <path d="M12 3v2" />
      <path d="M12 19v2" />
      <path d="M3 12h2" />
      <path d="M19 12h2" />
    </svg>
  )
}

function useLegacyMapApp() {
  useEffect(() => {
    if (window.__citybusLegacyMapAppLoaded) {
      return
    }

    window.__citybusLegacyMapAppLoaded = true

    const existingScript = document.getElementById(LEGACY_SCRIPT_ID)
    if (existingScript) {
      return
    }

    const script = document.createElement('script')
    script.id = LEGACY_SCRIPT_ID
    script.src = LEGACY_SCRIPT_SRC
    script.async = false
    script.addEventListener(
      'error',
      () => {
        const message = document.getElementById('message')
        if (message) {
          message.textContent = 'Cannot load the map application script.'
          message.classList.add('error')
          message.style.display = 'block'
        }
      },
      { once: true },
    )
    document.body.appendChild(script)
  }, [])
}

function AppHeader() {
  return (
    <section className="topbar" aria-labelledby="app-title">
      <div className="brand-row">
        <div className="brand-mark" aria-hidden="true">
          CB
        </div>
        <div className="brand-copy">
          <p className="eyebrow">Citybus</p>
          <h1 id="app-title">POI Map</h1>
        </div>
      </div>

      <div className="api-row">
        <label className="field-label" htmlFor="apiKeyInput">
          Mapbox token
        </label>
        <input
          id="apiKeyInput"
          type="password"
          autoComplete="off"
          placeholder="pk..."
        />
        <button id="loadMapButton" className="button" type="button">
          Load
        </button>
        <button id="clearKeyButton" className="button secondary" type="button">
          Reset
        </button>
      </div>

      <div className="option-row">
        <label className="check-row">
          <input id="rememberKeyInput" type="checkbox" defaultChecked />
          <span>Remember token locally</span>
        </label>
      </div>
    </section>
  )
}

function LocationTools() {
  return (
    <div className="location-tools" aria-label="Location search and filters">
      <div className="search-row">
        <div className="search-field">
          <input
            id="searchInput"
            type="search"
            placeholder="Name, address, category"
            aria-label="Search locations"
          />
          <button
            id="clearLocationSearch"
            className="search-clear"
            type="button"
            title="Clear location search"
            aria-label="Clear location search"
            hidden
          >
            &times;
          </button>
        </div>
        <button
          id="locationSearchButton"
          className="search-submit"
          type="button"
          title="Search locations"
          aria-label="Search locations"
        >
          <SearchIcon />
        </button>
        <button id="fitButton" type="button" disabled hidden aria-hidden="true" />
      </div>

      <details className="filters-drawer">
        <summary>
          <span>Filters</span>
          <span className="summary-meta">Category filters</span>
        </summary>
        <div className="filter-grid">
          <div className="filter-field">
            <label className="field-label" htmlFor="categorySelect">
              Category
            </label>
            <select id="categorySelect" disabled>
              <option value="">All categories</option>
            </select>
          </div>
          <div className="filter-field">
            <label className="field-label" htmlFor="subCategorySelect">
              Sub-category
            </label>
            <select id="subCategorySelect" disabled>
              <option value="">All sub-categories</option>
            </select>
          </div>
        </div>
        <div id="legend" className="legend" aria-label="Category legend" hidden />
      </details>
    </div>
  )
}

function LocationPanel() {
  return (
    <section className="location-section left-panel">
      <div className="section-header">
        <div className="section-heading">
          <span className="section-title">Locations <span id="locationCount" /></span>
          <button id="locationSortToggle" className="sort-btn" type="button" title="Toggle location sort order" aria-label="Toggle location sort order">
            <SortAzIcon />
          </button>
          <button id="locationNearbySortToggle" className="sort-btn" type="button" title="Sort locations by nearby bus shelters" aria-label="Sort locations by nearby bus shelters">
            <NearbyCountSortIcon />
          </button>
        </div>
        <div className="section-actions" aria-label="Location actions">
          <button
            id="favLocationFilter"
            className="fav-filter saved-filter"
            title="Show only favorited locations"
            aria-label="Filter favorite locations"
            type="button"
          >
            <span className="saved-star" aria-hidden="true">&#9734;</span>
            <span>Saved</span>
          </button>
          <button
            id="locationSelectToggle"
            className="fav-filter"
            title="Select locations"
            aria-label="Select locations"
            type="button"
          >
            Select
          </button>
          <button
            id="selectAllLocations"
            className="fav-filter select-all-btn"
            title="Select all visible locations"
            aria-label="Select all visible locations"
            type="button"
            hidden
          >
            Select all
          </button>
          <div id="locationSelectionBar" className="selection-bar" hidden>
            <span id="locationSelectionCount" className="selection-count">
              0 selected
            </span>
            <button
              id="favoriteSelectedLocations"
              className="fav-filter icon-only"
              title="Add selected locations to favorites"
              aria-label="Add selected locations to favorites"
              type="button"
              hidden
            >
              &#9733;
            </button>
            <button
              id="exportSelectedLocations"
              className="fav-filter export-icon-button"
              title="Export selected locations"
              aria-label="Export selected locations"
              type="button"
              disabled
              hidden
            >
              <ExportIcon />
            </button>
          </div>
          <button id="clearLocation" className="button secondary compact" type="button" disabled>
            Reset
          </button>
        </div>
      </div>
      <div id="locationList" className="location-list list" />
    </section>
  )
}

function BusStopTools() {
  return (
    <div className="bus-stop-search" aria-label="Bus shelter search">
      <div className="search-row">
        <div className="search-field">
          <input
            id="busStopSearch"
            type="search"
            placeholder="Shelter name, code, district"
            aria-label="Search bus shelters"
          />
          <button
            id="clearBusStopSearch"
            className="search-clear"
            type="button"
            title="Clear bus shelter search"
            aria-label="Clear bus shelter search"
            hidden
          >
            &times;
          </button>
        </div>
        <button
          id="busStopSearchButton"
          className="search-submit"
          type="button"
          title="Search bus shelters"
          aria-label="Search bus shelters"
        >
          <SearchIcon />
        </button>
      </div>
    </div>
  )
}

function BusStopPanel() {
  return (
    <section className="bus-stop-section right-panel">
      <div className="section-header">
        <div className="section-heading">
          <span id="busStopHeader" className="section-title">Bus Shelters</span>
          <button id="busStopSortToggle" className="sort-btn" type="button" title="Toggle bus shelter sort order" aria-label="Toggle bus shelter sort order">
            <SortCodeAscIcon />
          </button>
        </div>
        <div className="section-actions" aria-label="Bus shelter actions">
          <button
            id="favBusStopFilter"
            className="fav-filter saved-filter"
            title="Show only favorited bus shelters"
            aria-label="Filter favorite bus shelters"
            type="button"
          >
            <span className="saved-star" aria-hidden="true">&#9734;</span>
            <span>Saved</span>
          </button>
          <button
            id="busStopSelectToggle"
            className="fav-filter"
            title="Select bus shelters"
            aria-label="Select bus shelters"
            type="button"
          >
            Select
          </button>
          <button
            id="selectAllBusStops"
            className="fav-filter select-all-btn"
            title="Select all visible bus shelters"
            aria-label="Select all visible bus shelters"
            type="button"
            hidden
          >
            Select all
          </button>
          <div id="busStopSelectionBar" className="selection-bar" hidden>
            <span id="busStopSelectionCount" className="selection-count">
              0 selected
            </span>
            <button
              id="favoriteSelectedBusStops"
              className="fav-filter icon-only"
              title="Add selected bus shelters to favorites"
              aria-label="Add selected bus shelters to favorites"
              type="button"
              hidden
            >
              &#9733;
            </button>
            <button
              id="exportSelectedBusStops"
              className="fav-filter export-icon-button"
              title="Export selected bus shelters"
              aria-label="Export selected bus shelters"
              type="button"
              disabled
              hidden
            >
              <ExportIcon />
            </button>
          </div>
          <button id="clearBusStop" className="button secondary compact" type="button" disabled>
            Reset
          </button>
        </div>
      </div>
      <div id="busStopList" className="bus-stop-list list" />
    </section>
  )
}

function ControlPanel() {
  return (
    <aside className="control-panel" aria-label="Map controls">
      <AppHeader />

      <input
        className="panel-radio"
        id="panelLocations"
        name="panelMode"
        type="radio"
        defaultChecked
      />
      <input className="panel-radio" id="panelBusStops" name="panelMode" type="radio" />

      <div className="sidebar-query-panel">
        <div className="search-mode-row">
          <span className="field-label search-mode-label">Search</span>
          <nav className="tab-switcher" aria-label="Sidebar panels">
            <label className="tab-button" htmlFor="panelLocations">
              Locations
            </label>
            <label className="tab-button" htmlFor="panelBusStops">
              Bus Shelters
            </label>
          </nav>
        </div>
        <div className="sidebar-search-stack">
          <LocationTools />
          <BusStopTools />
        </div>
      </div>

      <div className="panel-stack">
        <LocationPanel />
        <BusStopPanel />
      </div>
    </aside>
  )
}

function MapCanvas() {
  return (
    <section className="map-wrap" aria-label="Map">
      <button
        id="sidebarToggle"
        className="sidebar-toggle"
        title="Hide sidebar"
        aria-label="Hide sidebar"
        type="button"
      >
        &#9664;
      </button>
      <div id="map" />
      <div className="map-hud" aria-label="Map display controls">
        <div className="map-control-strip">
          <button
            id="recenterSelected"
            className="map-tool-button"
            type="button"
            title="Back to selected item"
            aria-label="Back to selected item"
            disabled
            hidden
          >
            <TargetIcon />
            <span>Back to selected</span>
          </button>
          <div className="map-layer-toggle" aria-label="Map layers">
            <label>
              <input id="toggleLocationsLayer" type="checkbox" defaultChecked />
              <span>Locations</span>
            </label>
            <label>
              <input id="toggleBusSheltersLayer" type="checkbox" defaultChecked />
              <span>Bus Shelters</span>
            </label>
            <label>
              <input id="toggleRangeLayer" type="checkbox" defaultChecked />
              <span>Range</span>
            </label>
          </div>
        </div>
      </div>
      <aside
        id="nearbyPanel"
        className="nearby-panel"
        aria-label="Nearby places within 200 meters"
        aria-live="polite"
        hidden
      >
        <div className="nearby-panel-header">
          <div className="nearby-panel-heading">
            <p id="nearbyPanelKicker" className="nearby-panel-kicker">
              Nearby within 200m
            </p>
            <h2 id="nearbyPanelTitle">Nearby places</h2>
            <p id="nearbyPanelSubtitle" className="nearby-panel-subtitle" />
          </div>
          <button
            id="nearbyPanelClose"
            className="nearby-panel-close"
            type="button"
            title="Close nearby panel"
            aria-label="Close nearby panel"
          >
            <CloseIcon />
          </button>
        </div>
        <div id="nearbyPanelList" className="nearby-panel-list" />
      </aside>
      <div id="message" className="loading">
        Paste a Mapbox token, then click Load map.
      </div>
    </section>
  )
}

export default function App() {
  useLegacyMapApp()

  return (
    <main className="app">
      <ControlPanel />
      <MapCanvas />
    </main>
  )
}
