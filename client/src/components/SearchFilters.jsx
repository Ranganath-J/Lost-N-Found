import { CATEGORIES } from "../utils/constants";

export default function SearchFilters({
  searchInput,
  onSearchChange,
  filters,
  onFilterChange,
  onReset,
  hideTypeFilter = false,
}) {
  return (
    <search>
      <div
        className="filters-box"
        role="region"
        aria-label="Search and filter items"
      >
        <div
          className={`filters-grid ${
            hideTypeFilter ? "filters-grid-no-type" : ""
          }`}
        >
          <div className="filter-field">
            <label htmlFor="search-q">Search keyword</label>
            <input
              id="search-q"
              type="search"
              className="form-control"
              placeholder="e.g. black wallet, Casio, ID card"
              value={searchInput}
              onChange={(e) => onSearchChange(e.target.value)}
              autoCorrect="off"
              spellCheck={false}
            />
          </div>

          {!hideTypeFilter && (
            <div className="filter-field">
              <label htmlFor="filter-type">Type</label>
              <select
                id="filter-type"
                className="form-control"
                value={filters.type}
                onChange={(e) => onFilterChange("type", e.target.value)}
              >
                <option value="">All (Split View)</option>
                <option value="LOST">Lost</option>
                <option value="FOUND">Found</option>
              </select>
            </div>
          )}

          <div className="filter-field">
            <label htmlFor="filter-category">Category</label>
            <select
              id="filter-category"
              className="form-control"
              value={filters.category}
              onChange={(e) => onFilterChange("category", e.target.value)}
            >
              <option value="">All categories</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-field">
            <label htmlFor="filter-location">Location</label>
            <input
              id="filter-location"
              type="text"
              className="form-control"
              placeholder="e.g. Library"
              value={filters.location}
              onChange={(e) => onFilterChange("location", e.target.value)}
            />
          </div>

          <div className="filter-field">
            <label htmlFor="filter-from">From date</label>
            <input
              id="filter-from"
              type="date"
              className="form-control"
              value={filters.from}
              onChange={(e) => onFilterChange("from", e.target.value)}
            />
          </div>

          <div className="filter-field">
            <label htmlFor="filter-to">To date</label>
            <input
              id="filter-to"
              type="date"
              className="form-control"
              value={filters.to}
              onChange={(e) => onFilterChange("to", e.target.value)}
            />
          </div>

          <button type="button" className="btn" onClick={onReset}>
            Clear
          </button>
        </div>
      </div>
    </search>
  );
}
