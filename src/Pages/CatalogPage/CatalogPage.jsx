import * as Popover from "@radix-ui/react-popover";
import CatalogOverview from "../../Components/Product/CatalogOverview.jsx";
import ProductList from "../../Components/Product/ProductList.jsx";
import { useEffect, useMemo, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useDispatch, useSelector } from "react-redux";
import { Link, useLocation, useSearchParams } from "react-router-dom";

import SearchBar from "../../Components/SearchBar/SearchBar.jsx";
import { fetchProducts } from "../../../redux/products/operations.js";
import {
  catalogProducts,
  catalogProductGroups,
  fetchedProducts,

  productsLoading,
  productsRejected,
} from "../../../redux/products/selectors.js";
import { getUserImage } from "../../../redux/users/selectors.js";
import css from "./CatalogPage.module.css";

const catalogTitles = {
  overview: "Catalog",
  all: "All MoonFox works",
  popular: "Popular",
  collections: "Collections",
  authors: "Artists",
};

function getCatalogPageType(searchParams) {
  const requestedType = searchParams.get("type");
  if (["popular", "collections", "authors", "all"].includes(requestedType)) {
    return requestedType;
  }

  return "overview";
}

function CatalogGroup({ group, type, location }) {
  const isAuthor = type === "authors";
  const name = isAuthor ? group.username : group.name;
  const profilePhoto = getUserImage(group.avatar);
  const banner = isAuthor ? getUserImage(group.avatar, 1) : group.coverImg;
  const destination = isAuthor
    ? `/profile/${encodeURIComponent(group.username)}`
    : `/catalog?collection=${encodeURIComponent(group.name)}`;
  const workLabel =
    group.products.length === 1 ? "1 work" : `${group.products.length} works`;

  return (
    <section className={css.catalogGroup}>
      <Link
        to={destination}
        state={{ from: location }}
        className={`${css.groupBanner} ${
          isAuthor ? css.authorBanner : css.collectionBanner
        }`}
      >
        {banner && <img src={banner} alt="" className={css.groupCover} />}
        {isAuthor &&
          (profilePhoto ? (
            <img src={profilePhoto} alt="" className={css.groupAvatar} />
          ) : (
            <span className={css.groupAvatarFallback} aria-hidden="true">
              {name.charAt(0).toUpperCase()}
            </span>
          ))}

        <div className={css.groupHeading}>
          <p>{isAuthor ? "Artist" : "Collection"}</p>
          <h2>{name}</h2>
        </div>
        <span className={css.groupCount}>{workLabel}</span>
      </Link>

      <ProductList products={group.products} location={location} grouped />
    </section>
  );
}

const sortOptions = [
  { value: "", label: "Most popular" },
  { value: "asc", label: "Price: low to high" },
  { value: "desc", label: "Price: high to low" },
];

function CatalogControls({ sort, sale, changeFilter }) {
  const selected = sortOptions.find((option) => option.value === sort);
  return (
    <Popover.Root>
      <Popover.Trigger className={css.sortTrigger}>
        {selected.label}{sale && " · On sale"}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content className={css.sortPanel} align="end" sideOffset={6}
          collisionPadding={12} aria-label="Sort and filter products">
          {sortOptions.map(({ value, label }) => (
            <Popover.Close key={value} className={css.sortOption}
              aria-pressed={sort === value} onClick={() => changeFilter("sort", value)}>
              {label}
            </Popover.Close>
          ))}
          <div className={css.saleRow}>
            <button type="button" className={css.sortOption} aria-pressed={sale}
              onClick={() => changeFilter("sale", sale ? "" : "1")}>
              On sale
            </button>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

function CatalogPage() {
  const dispatch = useDispatch();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const products = useSelector(fetchedProducts);
  const isLoading = useSelector(productsLoading);
  const isRejected = useSelector(productsRejected);
  const sort = ["asc", "desc"].includes(searchParams.get("sort")) ? searchParams.get("sort") : "";
  const sale = searchParams.get("sale") === "1";
  function changeFilter(key, value) {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  }
  const searchTerm = searchParams.get("search") || "";
  const [pagination, setPagination] = useState({ key: "", count: 20 });
  const loadMoreRef = useRef(null);
  const pageType = getCatalogPageType(searchParams);
  const isOverview = pageType === "overview";
  const isGroupedCatalog = pageType === "authors" || pageType === "collections";
  const collectionFilter = searchParams.get("collection") || "";
  const authorFilter = searchParams.get("author") || "";
  const productTypeFilter = searchParams.get("productType") || "";

  useEffect(() => {
    dispatch(fetchProducts());
  }, [dispatch]);

  const normalizedFilters = useMemo(
    () => ({
      sort, sale,
      search: searchTerm.trim().toLowerCase(),
      collection: collectionFilter.trim().toLowerCase(),
      author: authorFilter.trim().toLowerCase(),
      productType: productTypeFilter.trim().toLowerCase(),
    }),
    [authorFilter, collectionFilter, productTypeFilter, searchTerm, sort, sale],
  );

  const filteredProducts = useSelector((state) =>
    catalogProducts(state, normalizedFilters),
  );
  const catalogGroups = useSelector((state) =>
    catalogProductGroups(state, normalizedFilters, pageType),
  );

  const paginationKey = [
    pageType, sort, sale,
    normalizedFilters.search,
    normalizedFilters.collection,
    normalizedFilters.author,
    normalizedFilters.productType,
  ].join("|");
  const visibleCount = pagination.key === paginationKey ? pagination.count : 20;

  const visibleProducts = useMemo(
    () => filteredProducts.slice(0, visibleCount),
    [filteredProducts, visibleCount],
  );
  const hasMoreProducts =
    !isGroupedCatalog && visibleCount < filteredProducts.length;

  const handleSearchChange = (term) => changeFilter("search", term.trim() ? term : "");

  useEffect(() => {
    const loadMoreElement = loadMoreRef.current;

    if (!loadMoreElement || !hasMoreProducts || isRejected) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;

        setPagination((currentPagination) => {
          const currentCount =
            currentPagination.key === paginationKey
              ? currentPagination.count
              : 20;

          return {
            key: paginationKey,
            count: Math.min(currentCount + 20, filteredProducts.length),
          };
        });
      },
      { rootMargin: "240px" },
    );

    observer.observe(loadMoreElement);

    return () => observer.disconnect();
  }, [filteredProducts.length, hasMoreProducts, isRejected, paginationKey]);

  const isEmpty = isGroupedCatalog
    ? catalogGroups.length === 0
    : filteredProducts.length === 0;
  const activeFilters = [
    ["author", authorFilter],
    ["collection", collectionFilter],
    ["productType", productTypeFilter],
  ].filter(([, value]) => value);
  const title =
    !isOverview && activeFilters.length === 1 ? activeFilters[0][1] : catalogTitles[pageType];

  return (
    <section className={css.page}>
      <Helmet>
        <title>{`MoonFox | ${title}`}</title>
      </Helmet>

      <div className={css.header}>
        <div>
          <p className={css.eyebrow}>Catalog</p>
          {!isOverview && (
            <Link to="/catalog" className={css.backLink}>
              ← Catalog
            </Link>
          )}
          <h1 className={css.title}>{title}</h1>
          {isOverview && (
            <p className={css.intro}>
              Discover artists, find your favourite merch, and explore their
              works.
            </p>
          )}
        </div>

        <SearchBar value={searchTerm} onChange={handleSearchChange} />
      </div>

      {isOverview && <CatalogOverview />}
      {activeFilters.length > 0 && (
        <div className={css.activeFilters} aria-label="Active filters">
          {activeFilters.map(([key, value]) => {
            const nextParams = new URLSearchParams(searchParams);
            nextParams.delete(key);
            return (
              <Link
                key={key}
                to={`/catalog?${nextParams}`}
                className={css.filterChip}
                aria-label={`Remove ${value} filter`}
              >
                {value} <span aria-hidden="true">×</span>
              </Link>
            );
          })}
          <Link to="/catalog" className={css.backLink}>
            Clear filters
          </Link>
        </div>
      )}

      {isLoading && products.length === 0 ? (
        <p className={css.catalogState}>Loading works...</p>
      ) : isRejected ? (
        <p className={css.catalogState}>The catalog could not be loaded.</p>
      ) : isGroupedCatalog && isEmpty ? (
        <p className={css.catalogState}>No works match these filters.</p>
      ) : isGroupedCatalog ? (
        <div className={css.catalogGroups}>
          {catalogGroups.map((group) => (
            <CatalogGroup
              key={group._id}
              group={group}
              type={pageType}
              location={location}
            />
          ))}
        </div>
      ) : (
        <section aria-labelledby="catalog-products-title">
          <div className={css.sectionHeading}>
            <h2 id="catalog-products-title">Products ({filteredProducts.length})</h2>
            <CatalogControls sort={sort} sale={sale} changeFilter={changeFilter} />
          </div>
          {isEmpty ? <p className={css.catalogState}>No works match these filters.</p>
            : <ProductList products={visibleProducts} location={location} />}
        </section>
      )}

      {hasMoreProducts && !isRejected && (
        <div className={css.loadMoreTrigger} ref={loadMoreRef}>
          Loading more works...
        </div>
      )}
    </section>
  );
}

export default CatalogPage;
