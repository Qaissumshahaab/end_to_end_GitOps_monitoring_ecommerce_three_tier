import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FiSearch, FiSliders, FiX, FiChevronLeft, FiChevronRight, FiGrid, FiAlertTriangle, FiRefreshCw } from 'react-icons/fi';
import api from '../utils/api';
import ProductCard from '../components/ProductCard';
import LoadingSpinner from '../components/LoadingSpinner';

// Must stay in sync with the `category` enum defined in backend/models/Product.js
const categoriesList = ['All', 'Electronics', 'Clothing', 'Books', 'Home & Kitchen', 'Sports', 'Toys'];

const ProductsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  // Filter & Sort state
  const initialCategory = searchParams.get('category') || 'All';
  const initialSearch = searchParams.get('search') || '';
  const initialSort = searchParams.get('sort') || 'newest';

  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [sortBy, setSortBy] = useState(initialSort);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Sync state with URL params
  useEffect(() => {
    const cat = searchParams.get('category');
    if (cat) setSelectedCategory(cat);
    const q = searchParams.get('search');
    if (q) setSearchQuery(q);
    const s = searchParams.get('sort');
    if (s) setSortBy(s);
  }, [searchParams]);

  // Fetch the full catalog once. Category/search/sort are all applied
  // client-side below (see `filteredProducts`), so a single request with a
  // generous limit avoids both unnecessary round-trips and the previous bug
  // where only the backend's default page size (10 items) was ever fetched,
  // silently hiding any products beyond that from every filter and page.
  useEffect(() => {
    let cancelled = false;

    const fetchProducts = async () => {
      setLoading(true);
      setLoadError(false);
      try {
        const data = await api.get('/products?limit=1000');
        const list = Array.isArray(data)
          ? data
          : Array.isArray(data.products)
          ? data.products
          : [];

        if (cancelled) return;
        setProducts(list);
        if (list.length === 0) {
          // A genuinely empty catalog is not an error state.
          setLoadError(false);
        }
      } catch (err) {
        if (cancelled) return;
        console.error('Failed to load products:', err.message);
        setProducts([]);
        setLoadError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchProducts();
    return () => {
      cancelled = true;
    };
  }, []);

  // Handle Category Filter change
  const handleCategoryChange = (category) => {
    setSelectedCategory(category);
    setCurrentPage(1);
    const newParams = new URLSearchParams(searchParams);
    if (category === 'All') {
      newParams.delete('category');
    } else {
      newParams.set('category', category);
    }
    setSearchParams(newParams);
  };

  // Handle Search Input
  const handleSearchChange = (e) => {
    const val = e.target.value;
    setSearchQuery(val);
    setCurrentPage(1);
    const newParams = new URLSearchParams(searchParams);
    if (!val) {
      newParams.delete('search');
    } else {
      newParams.set('search', val);
    }
    setSearchParams(newParams);
  };

  // Handle Sort
  const handleSortChange = (e) => {
    const val = e.target.value;
    setSortBy(val);
    setCurrentPage(1);
    const newParams = new URLSearchParams(searchParams);
    newParams.set('sort', val);
    setSearchParams(newParams);
  };

  const clearAllFilters = () => {
    setSelectedCategory('All');
    setSearchQuery('');
    setSortBy('newest');
    setCurrentPage(1);
    setSearchParams({});
  };

  // Client-side filtering & sorting over the full fetched catalog
  const filteredProducts = useMemo(() => {
    let result = [...products];

    // Category
    if (selectedCategory && selectedCategory !== 'All') {
      result = result.filter(
        (p) => (p.category || '').toLowerCase() === selectedCategory.toLowerCase()
      );
    }

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (p) =>
          (p.name || '').toLowerCase().includes(q) ||
          (p.description || '').toLowerCase().includes(q) ||
          (p.category || '').toLowerCase().includes(q)
      );
    }

    // Sorting
    if (sortBy === 'price-low') {
      result.sort((a, b) => (Number(a.price) || 0) - (Number(b.price) || 0));
    } else if (sortBy === 'price-high') {
      result.sort((a, b) => (Number(b.price) || 0) - (Number(a.price) || 0));
    } else if (sortBy === 'rating') {
      result.sort((a, b) => {
        const rateA = typeof a.rating === 'object' ? a.rating?.rate : a.rating;
        const rateB = typeof b.rating === 'object' ? b.rating?.rate : b.rating;
        return (Number(rateB) || 0) - (Number(rateA) || 0);
      });
    } else {
      // Newest
      result.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    }

    return result;
  }, [products, selectedCategory, searchQuery, sortBy]);

  // Pagination calculation
  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage) || 1;

  // Keep currentPage valid whenever the filtered result set shrinks (e.g. a
  // new search or category removes enough items that the page you were on
  // no longer exists) instead of silently rendering a blank grid.
  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredProducts.slice(start, start + itemsPerPage);
  }, [filteredProducts, currentPage, itemsPerPage]);

  // Windowed page numbers so a very large catalog doesn't render hundreds
  // of pagination buttons.
  const visiblePageNumbers = useMemo(() => {
    const maxVisible = 7;
    if (totalPages <= maxVisible) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const pages = new Set([1, totalPages, currentPage]);
    for (let offset = 1; offset <= 2; offset++) {
      if (currentPage - offset > 1) pages.add(currentPage - offset);
      if (currentPage + offset < totalPages) pages.add(currentPage + offset);
    }
    return Array.from(pages).sort((a, b) => a - b);
  }, [totalPages, currentPage]);

  return (
    <div className="products-page">
      <div className="container">
        {/* Page Header */}
        <div className="page-header">
          <div>
            <h1 className="page-title">Curated Collection</h1>
            <p className="page-subtitle">
              Showing {filteredProducts.length} premium products crafted for excellence
            </p>
          </div>
        </div>

        {/* Filter and Search Bar */}
        <div className="filter-bar">
          <div className="search-input-wrapper">
            <FiSearch className="search-icon" />
            <input
              type="text"
              placeholder="Search products, categories, features..."
              value={searchQuery}
              onChange={handleSearchChange}
              className="search-input"
            />
            {searchQuery && (
              <button
                className="search-clear-btn"
                onClick={() => handleSearchChange({ target: { value: '' } })}
                aria-label="Clear search"
              >
                <FiX />
              </button>
            )}
          </div>

          <div className="filter-controls">
            <div className="sort-wrapper">
              <label htmlFor="sort-select" className="sort-label">
                <FiSliders className="sort-icon" /> Sort by:
              </label>
              <select
                id="sort-select"
                value={sortBy}
                onChange={handleSortChange}
                className="sort-select"
              >
                <option value="newest">Newest Arrivals</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="rating">Top Customer Rated</option>
              </select>
            </div>
          </div>
        </div>

        {/* Category Pills */}
        <div className="category-pills">
          {categoriesList.map((category) => (
            <button
              key={category}
              className={`pill-btn ${selectedCategory === category ? 'pill-active' : ''}`}
              onClick={() => handleCategoryChange(category)}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Main Products Grid */}
        {loading ? (
          <LoadingSpinner message="Searching our catalog..." />
        ) : loadError ? (
          <div className="empty-state">
            <div className="empty-icon-box" style={{ color: 'var(--danger)' }}>
              <FiAlertTriangle size={48} />
            </div>
            <h3 className="empty-title">Unable to load products</h3>
            <p className="empty-description">
              We couldn't reach the store right now. Please check your connection and try again.
            </p>
            <button onClick={() => window.location.reload()} className="btn btn-primary">
              <FiRefreshCw className="btn-icon" /> Retry
            </button>
          </div>
        ) : paginatedProducts.length > 0 ? (
          <>
            <div className="product-grid">
              {paginatedProducts.map((product) => (
                <ProductCard key={product._id || product.id} product={product} />
              ))}
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="pagination">
                <button
                  className="pagination-btn"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  aria-label="Previous page"
                >
                  <FiChevronLeft /> Previous
                </button>

                <div className="pagination-pages">
                  {visiblePageNumbers.map((pageNumber, idx) => {
                    const prevPage = visiblePageNumbers[idx - 1];
                    const showEllipsis = prevPage && pageNumber - prevPage > 1;
                    return (
                      <React.Fragment key={pageNumber}>
                        {showEllipsis && <span className="page-num-ellipsis">&hellip;</span>}
                        <button
                          className={`page-num-btn ${currentPage === pageNumber ? 'active' : ''}`}
                          onClick={() => setCurrentPage(pageNumber)}
                        >
                          {pageNumber}
                        </button>
                      </React.Fragment>
                    );
                  })}
                </div>

                <button
                  className="pagination-btn"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  aria-label="Next page"
                >
                  Next <FiChevronRight />
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="empty-state">
            <div className="empty-icon-box">
              <FiGrid size={48} />
            </div>
            <h3 className="empty-title">No matching products found</h3>
            <p className="empty-description">
              We couldn't find any products matching your current filters. Try relaxing your
              search criteria or category selection.
            </p>
            <button onClick={clearAllFilters} className="btn btn-primary">
              Clear All Filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProductsPage;
