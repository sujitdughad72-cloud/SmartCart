export default function FilterBar({ categories, category, onCategory, sort, onSort, inStockOnly, onInStockOnly, total }) {
  return (
    <div className="filters">
      <div className="chips" role="tablist" aria-label="Categories">
        {['All', ...categories].map((c) => {
          const active = (c === 'All' && !category) || c === category;
          return (
            <button key={c} role="tab" aria-selected={active} className={`chip ${active ? 'active' : ''}`}
              onClick={() => onCategory(c === 'All' ? '' : c)}>
              {c}
            </button>
          );
        })}
      </div>
      <div className="filter-controls">
        <span className="result-count">{total} {total === 1 ? 'result' : 'results'}</span>
        <label className="check">
          <input type="checkbox" checked={inStockOnly} onChange={(e) => onInStockOnly(e.target.checked)} />
          In stock only
        </label>
        <label className="select-wrap">
          <span className="sr-only">Sort by</span>
          <select value={sort} onChange={(e) => onSort(e.target.value)}>
            <option value="">Sort: Featured</option>
            <option value="asc">Price: Low to high</option>
            <option value="desc">Price: High to low</option>
          </select>
        </label>
      </div>
    </div>
  );
}
