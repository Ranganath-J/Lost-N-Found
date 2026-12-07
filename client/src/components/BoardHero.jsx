import { Link } from "react-router-dom";
import { motion } from "framer-motion";

export default function BoardHero({
  stats = null,
  activeLocation = "",
  onSelectLocation,
}) {
  const lostCount = stats?.openLost ?? 0;
  const foundCount = stats?.openFound ?? 0;
  const resolvedCount = stats?.resolved ?? 0;
  const hotspots = stats?.hotspots || [];

  return (
    <motion.section
      className="board-hero"
      aria-label="LOST N FOUND overview"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="hero-main">
        <span className="hero-eyebrow">LOST N FOUND // CAMPUS BOARD</span>
        <h1>Find What You Lost. Return What You Found.</h1>
        <p className="hero-subtitle">
          Browse separate Lost and Found sections, filter by campus location or
          category, and check smart match suggestions in one place.
        </p>

        <div className="hero-actions">
          <Link to="/posts/new?type=LOST" className="btn btn-danger">
            + Report Lost Item
          </Link>
          <Link to="/posts/new?type=FOUND" className="btn btn-primary">
            + Report Found Item
          </Link>
        </div>
      </div>

      <div className="hero-side">
        <div className="stats-grid">
          <Link to="/lost" className="stat-box stat-box-lost">
            <span className="stat-value">{lostCount}</span>
            <span className="stat-label">Open Lost</span>
          </Link>
          <Link to="/found" className="stat-box stat-box-found">
            <span className="stat-value">{foundCount}</span>
            <span className="stat-label">Open Found</span>
          </Link>
          <Link to="/resolved" className="stat-box">
            <span className="stat-value">{resolvedCount}</span>
            <span className="stat-label">Reunited</span>
          </Link>
        </div>

        <div className="hotspots-panel">
          <div className="hotspots-header">
            <h2>Campus Hotspots</h2>
            {activeLocation && (
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => onSelectLocation("")}
              >
                Clear location
              </button>
            )}
          </div>
          {hotspots.length === 0 ? (
            <p className="form-hint" style={{ margin: 0 }}>
              No active location hotspots yet.
            </p>
          ) : (
            <div className="hotspot-chips">
              {hotspots.map((spot) => {
                const isSelected =
                  activeLocation.toLowerCase() === spot.location.toLowerCase();
                return (
                  <button
                    key={spot.location}
                    type="button"
                    className={`pill-btn ${isSelected ? "is-active" : ""}`}
                    onClick={() =>
                      onSelectLocation(isSelected ? "" : spot.location)
                    }
                  >
                    {spot.location} ({spot.count})
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </motion.section>
  );
}
