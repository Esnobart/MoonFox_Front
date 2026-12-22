import { Link } from "react-router-dom";
import { getProductType } from "../../../redux/products/selectors.js";
import { ProductPhoto, ProductPrice } from "./ProductDisplay.jsx";
import css from "../../Pages/CatalogPage/CatalogPage.module.css";

function ProductCard({ product, location }) {
  return (
    <li data-product-card className={css.productCard}>
      <Link
        to={`/products/${product._id}`}
        state={{ from: location }}
        className={css.productImageLink}
      >
        <ProductPhoto product={product} />
      </Link>

      <div className={css.productInfo}>
        <Link
          to={`/catalog?${new URLSearchParams({ productType: getProductType(product) })}`}
          state={{ from: location }}
          className={css.productType}
        >
          {getProductType(product)}
        </Link>
        <Link
          to={`/products/${product._id}`}
          state={{ from: location }}
          className={css.productNameLink}
        >
          <h2 className={css.productName}>{product.name}</h2>
        </Link>

        <div className={css.productMeta}>
          <Link
            to={`/profile/${encodeURIComponent(product.author?.username || "")}`}
            state={{ from: location }}
          >
            {product.author?.username || "Unknown artist"}
          </Link>
          <Link
            to={`/catalog?collection=${encodeURIComponent(product.collectionName?.name || "")}`}
            state={{ from: location }}
          >
            {product.collectionName?.name || "Independent work"}
          </Link>
        </div>
        <div className={css.cardPrice}><ProductPrice product={product} /></div>
      </div>
    </li>
  );
}

export default function ProductList({ products, location, grouped = false }) {
  return (
    <ul
      className={`${css.productsList} ${grouped ? css.groupProductsList : ""}`}
    >
      {products.map((product) => (
        <ProductCard key={product._id} product={product} location={location} />
      ))}
    </ul>
  );
}

