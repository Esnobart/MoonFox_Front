import { priceCents, discountOf } from "./pricing.js";
import { createSelector } from "@reduxjs/toolkit";

// Keep these values aligned with the product type enum in the API.
export const PRODUCT_TYPES = [
  "Polaroids",
  "Stickers",
  "Sticker Packs",
  "Bundles",
  "Pins",
  "Keychains",
  "Posters",
  "Other",
];

export const getProductType = (product) => product.type || "Other";

const normalize = (value = "") => value.trim().toLowerCase();
const sortByPopularity = (products) =>
  [...products].sort((first, second) => (second.popular || 0) - (first.popular || 0));

const filterCatalogProducts = (products, filters = {}) => {
  const search = normalize(filters.search);
  const author = normalize(filters.author);
  const collection = normalize(filters.collection);
  const productType = normalize(filters.productType);

  const result = sortByPopularity(
    products.filter((product) => {
      const authorName = product.author?.username || "Unknown artist";
      const collectionName = product.collectionName?.name || "Independent work";
      const type = getProductType(product);
      const searchableText = normalize(
        [product.name, authorName, collectionName, type].join(" "),
      );

      return (
        (!filters.sale || discountOf(product) > 0) &&
        (!search || searchableText.includes(search)) &&
        (!author || normalize(authorName) === author) &&
        (!collection || normalize(collectionName) === collection) &&
        (!productType || normalize(type) === productType)
      );
    }),
  );
  if (filters.sort === "asc") result.sort((a, b) => priceCents(a) - priceCents(b));
  if (filters.sort === "desc") result.sort((a, b) => priceCents(b) - priceCents(a));
  return result;
};

const rankCatalogGroups = (groups) =>
  groups
    .map((group) => ({
      ...group,
      products: sortByPopularity(group.products),
      popularity: group.products.reduce(
        (total, product) => total + (Number(product.popular) || 0),
        0,
      ),
    }))
    .sort((first, second) =>
      second.popularity - first.popularity ||
      (first.username || first.name).localeCompare(second.username || second.name),
    );

export const fetchedProducts = (state) => state.products.products;

export const fetchedTempProduct = (state) => state.products.tempProduct;

export const productsLoading = (state) => state.products.loading;

export const productsRejected = (state) => state.products.rejected;
export const productLoading = (state) => state.products.productLoading;
export const productRejected = (state) => state.products.productRejected;

export const productsByPopularity = createSelector(
  [fetchedProducts],
  (products) => sortByPopularity(products).slice(0, 20),
);

export const fetchedAuthors = createSelector([fetchedProducts], (products) => {
  const authors = new Map();

  products.forEach((product) => {
    const author = product.author;

    if (!author?._id) return;

    const currentAuthor = authors.get(author._id) || {
      ...author,
      products: [],
    };

    currentAuthor.products.push(product);
    authors.set(author._id, currentAuthor);
  });

  return [...authors.values()].sort((firstAuthor, secondAuthor) =>
    firstAuthor.username.localeCompare(secondAuthor.username),
  );
});

export const fetchedCollections = createSelector(
  [fetchedProducts],
  (products) => {
    const collections = new Map();

    products.forEach((product) => {
      const collection = product.collectionName;

      if (!collection?._id) return;

      const currentCollection = collections.get(collection._id) || {
        ...collection,
        products: [],
      };

      currentCollection.products.push(product);
      collections.set(collection._id, currentCollection);
    });

    return [...collections.values()].sort((firstCollection, secondCollection) =>
      firstCollection.name.localeCompare(secondCollection.name),
    );
  },
);

export const catalogAuthors = createSelector([fetchedAuthors], rankCatalogGroups);

export const catalogProductTypes = createSelector([fetchedProducts], (products) => {
  const types = [...new Set([...PRODUCT_TYPES, ...products.map(getProductType)])];
  return rankCatalogGroups(
    types.map((name) => ({
      name,
      products: products.filter((product) => getProductType(product) === name),
    })),
  );
});

const catalogFilters = (_state, filters) => filters;
const catalogPageType = (_state, _filters, pageType) => pageType;

export const catalogProducts = createSelector(
  [fetchedProducts, catalogFilters],
  filterCatalogProducts,
);

export const catalogProductGroups = createSelector(
  [fetchedAuthors, fetchedCollections, catalogFilters, catalogPageType],
  (authors, collections, filters, pageType) => {
    if (pageType !== "authors" && pageType !== "collections") return [];

    const groups = pageType === "authors" ? authors : collections;
    return rankCatalogGroups(
      groups
        .map((group) => ({
          ...group,
          products: filterCatalogProducts(group.products, filters),
        }))
        .filter((group) => group.products.length > 0),
    );
  },
);

// Prefer the same collection, then artist, product type and similar prices.
export const relatedProducts = createSelector(
  [fetchedProducts, fetchedTempProduct],
  (products, current) => {
    if (!current) return [];
    const price = priceCents(current);
    return products
      .filter((item) => item._id !== current._id && item.inStock > 0)
      .map((item) => {
        const collection = current.collectionName?._id;
        const artist = current.author?._id;
        const type = getProductType(current);
        const distance = Math.abs(priceCents(item) - price);
        const score =
          (collection && collection === item.collectionName?._id ? 8 : 0) +
          (artist && artist === item.author?._id ? 4 : 0) +
          (type !== "Other" && type === getProductType(item) ? 2 : 0);
        return { item, score, distance };
      })
      .filter(({ score }) => score > 0)
      .sort((a, b) => b.score - a.score || a.distance - b.distance ||
        (b.item.popular || 0) - (a.item.popular || 0))
      .slice(0, 4)
      .map(({ item }) => item);
  },
);
