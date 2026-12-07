import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import BoardHero from "../components/BoardHero";
import Loader from "../components/Loader";
import PostCard from "../components/PostCard";
import SearchFilters from "../components/SearchFilters";
import { CATEGORIES } from "../utils/constants";

const INITIAL_FILTERS = {
  type: "",
  category: "",
  location: "",
  from: "",
  to: "",
};

export default function Home({ presetType = "", presetStatus = "OPEN" }) {
  const [searchInput, setSearchInput] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [debouncedLocation, setDebouncedLocation] = useState("");

  // Split-section state (used on "/" when viewing both LOST and FOUND sections)
  const [lostPosts, setLostPosts] = useState([]);
  const [lostTotal, setLostTotal] = useState(0);
  const [foundPosts, setFoundPosts] = useState([]);
  const [foundTotal, setFoundTotal] = useState(0);

  // Single-feed state (used on /lost, /found, /resolved, or when Type filter is selected)
  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  const isSplitBoard =
    !presetType && presetStatus === "OPEN" && !filters.type;

  useEffect(() => {
    if (presetType === "LOST") {
      document.title = "Lost Items | LOST N FOUND";
    } else if (presetType === "FOUND") {
      document.title = "Found Items | LOST N FOUND";
    } else if (presetStatus === "RESOLVED") {
      document.title = "Resolved Items | LOST N FOUND";
    } else {
      document.title = "LOST N FOUND";
    }
  }, [presetType, presetStatus]);

  // Reset type filter when navigating between /, /lost, /found, and /resolved
  useEffect(() => {
    setFilters((prev) => ({ ...prev, type: "" }));
  }, [presetType, presetStatus]);

  // Debounce keyword search (400 ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Debounce location text input (400 ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedLocation(filters.location.trim());
    }, 400);
    return () => clearTimeout(timer);
  }, [filters.location]);

  // Load live telemetry counts for the radar hero
  useEffect(() => {
    let ignore = false;
    api
      .get("/posts/stats")
      .then((res) => {
        if (!ignore) setStats(res.data);
      })
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, []);

  // Fetch posts whenever search, filters, or section route changes
  useEffect(() => {
    let ignore = false;

    async function fetchPosts() {
      setLoading(true);
      setError("");

      const sharedParams = {
        status: presetStatus,
      };
      if (debouncedQuery) sharedParams.q = debouncedQuery;
      if (filters.category) sharedParams.category = filters.category;
      if (debouncedLocation) sharedParams.location = debouncedLocation;
      if (filters.from) sharedParams.from = filters.from;
      if (filters.to) sharedParams.to = filters.to;

      try {
        if (isSplitBoard) {
          const [lostRes, foundRes] = await Promise.all([
            api.get("/posts", {
              params: { ...sharedParams, type: "LOST", page: 1, limit: 6 },
            }),
            api.get("/posts", {
              params: { ...sharedParams, type: "FOUND", page: 1, limit: 6 },
            }),
          ]);

          if (!ignore) {
            setLostPosts(lostRes.data.posts);
            setLostTotal(lostRes.data.total);
            setFoundPosts(foundRes.data.posts);
            setFoundTotal(foundRes.data.total);
          }
        } else {
          const activeType = presetType || filters.type;
          const params = { ...sharedParams, page: 1, limit: 12 };
          if (activeType) params.type = activeType;

          const res = await api.get("/posts", { params });
          if (!ignore) {
            setPosts(res.data.posts);
            setPage(res.data.page);
            setTotalPages(res.data.totalPages);
            setTotal(res.data.total);
          }
        }
      } catch (err) {
        if (!ignore) {
          setError(
            err.response?.data?.message || "Failed to load lost & found items."
          );
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    fetchPosts();
    return () => {
      ignore = true;
    };
  }, [
    isSplitBoard,
    presetType,
    presetStatus,
    debouncedQuery,
    filters.type,
    filters.category,
    debouncedLocation,
    filters.from,
    filters.to,
  ]);

  async function handleLoadMore() {
    if (loadingMore || page >= totalPages || isSplitBoard) return;
    setLoadingMore(true);
    setError("");

    try {
      const nextPage = page + 1;
      const activeType = presetType || filters.type;
      const params = {
        status: presetStatus,
        page: nextPage,
        limit: 12,
      };
      if (activeType) params.type = activeType;
      if (debouncedQuery) params.q = debouncedQuery;
      if (filters.category) params.category = filters.category;
      if (debouncedLocation) params.location = debouncedLocation;
      if (filters.from) params.from = filters.from;
      if (filters.to) params.to = filters.to;

      const res = await api.get("/posts", { params });
      setPosts((prev) => [...prev, ...res.data.posts]);
      setPage(res.data.page);
      setTotalPages(res.data.totalPages);
      setTotal(res.data.total);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load more posts.");
    } finally {
      setLoadingMore(false);
    }
  }

  function handleFilterChange(field, value) {
    setFilters((prev) => ({ ...prev, [field]: value }));
  }

  function handleReset() {
    setSearchInput("");
    setDebouncedQuery("");
    setFilters(INITIAL_FILTERS);
    setDebouncedLocation("");
  }

  const sectionTitle =
    presetType === "LOST"
      ? "Lost Items"
      : presetType === "FOUND"
      ? "Found Items"
      : presetStatus === "RESOLVED"
      ? "Resolved / Reunited Archive"
      : `${filters.type} Items`;

  const sectionSubtitle =
    presetType === "LOST"
      ? "Items students are looking for across campus."
      : presetType === "FOUND"
      ? "Items found and waiting to be claimed by their owners."
      : presetStatus === "RESOLVED"
      ? "Successfully returned and resolved campus reports."
      : "Filtered open campus reports.";

  return (
    <div>
      {!presetType && presetStatus === "OPEN" ? (
        <BoardHero
          stats={stats}
          activeLocation={filters.location}
          onSelectLocation={(loc) => handleFilterChange("location", loc)}
        />
      ) : (
        <div className="page-header">
          <div>
            <h1>{sectionTitle}</h1>
            <p className="page-subtitle">{sectionSubtitle}</p>
          </div>
          {presetStatus === "OPEN" && (
            <Link
              to={`/posts/new?type=${presetType || "LOST"}`}
              className={`btn ${
                presetType === "LOST" ? "btn-danger" : "btn-primary"
              }`}
            >
              + Report {presetType === "FOUND" ? "Found" : "Lost"} Item
            </Link>
          )}
        </div>
      )}

      <SearchFilters
        searchInput={searchInput}
        onSearchChange={setSearchInput}
        filters={filters}
        onFilterChange={handleFilterChange}
        onReset={handleReset}
        hideTypeFilter={Boolean(presetType)}
      />

      {/* Quick Category Pills */}
      <div className="category-pills" aria-label="Quick category filter">
        <button
          type="button"
          className={`pill-btn ${filters.category === "" ? "is-active" : ""}`}
          onClick={() => handleFilterChange("category", "")}
        >
          All
        </button>
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            className={`pill-btn ${
              filters.category === cat ? "is-active" : ""
            }`}
            onClick={() =>
              handleFilterChange(
                "category",
                filters.category === cat ? "" : cat
              )
            }
          >
            {cat}
          </button>
        ))}
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <Loader message="Loading campus reports..." />
      ) : isSplitBoard ? (
        <div className="board-sections">
          {/* Separate LOST Section */}
          <section
            className="board-section board-section-lost"
            aria-labelledby="lost-section-heading"
          >
            <div className="section-header">
              <div>
                <h2 id="lost-section-heading">
                  <span className="badge badge-lost">LOST</span>
                  <span>Lost Items ({lostTotal})</span>
                </h2>
                <p className="page-subtitle">
                  Missing items reported by students.
                </p>
              </div>
              <div className="section-actions">
                <Link to="/posts/new?type=LOST" className="btn btn-sm btn-danger">
                  + Report Lost
                </Link>
                <Link to="/lost" className="btn btn-sm">
                  View all →
                </Link>
              </div>
            </div>

            {lostPosts.length === 0 ? (
              <div className="empty-state">
                <p>No matching lost items found.</p>
              </div>
            ) : (
              <div className="posts-grid">
                {lostPosts.map((post, idx) => (
                  <PostCard key={post._id} post={post} index={idx} />
                ))}
              </div>
            )}
          </section>

          {/* Separate FOUND Section */}
          <section
            className="board-section board-section-found"
            aria-labelledby="found-section-heading"
          >
            <div className="section-header">
              <div>
                <h2 id="found-section-heading">
                  <span className="badge badge-found">FOUND</span>
                  <span>Found Items ({foundTotal})</span>
                </h2>
                <p className="page-subtitle">
                  Items picked up on campus awaiting their owners.
                </p>
              </div>
              <div className="section-actions">
                <Link
                  to="/posts/new?type=FOUND"
                  className="btn btn-sm btn-primary"
                >
                  + Report Found
                </Link>
                <Link to="/found" className="btn btn-sm">
                  View all →
                </Link>
              </div>
            </div>

            {foundPosts.length === 0 ? (
              <div className="empty-state">
                <p>No matching found items reported.</p>
              </div>
            ) : (
              <div className="posts-grid">
                {foundPosts.map((post, idx) => (
                  <PostCard key={post._id} post={post} index={idx} />
                ))}
              </div>
            )}
          </section>
        </div>
      ) : posts.length === 0 ? (
        <div className="empty-state">
          <h2>No items found</h2>
          <p>Try clearing your search or filters, or post a new report.</p>
        </div>
      ) : (
        <>
          <div className="posts-grid">
            {posts.map((post, idx) => (
              <PostCard key={post._id} post={post} index={idx} />
            ))}
          </div>

          <div className="load-more-wrap">
            <span className="form-hint">
              Showing {posts.length} of {total}{" "}
              {total === 1 ? "item" : "items"}
            </span>
            {page < totalPages && (
              <button
                type="button"
                className="btn"
                disabled={loadingMore}
                onClick={handleLoadMore}
              >
                {loadingMore ? "Loading..." : "Load more"}
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
