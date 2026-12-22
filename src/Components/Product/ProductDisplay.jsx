import { useState } from "react";
import { discountOf, formatCents, priceCents } from "../../../redux/products/pricing.js";
import css from "./ProductDisplay.module.css";

export function ProductPrice({ product, quantity = 1 }) {
  const discount = discountOf(product);
  return (
    <span className={css.price}>
      {discount > 0 && <del>{formatCents(Math.round(product.price * 100) * quantity)}</del>}
      <span>{formatCents(priceCents(product) * quantity)}</span>
      {discount > 0 && <small>−{discount}%</small>}
    </span>
  );
}

export function ProductPhoto({ product }) {
  const [loaded, setLoaded] = useState(null);
  const [first, second] = product.images || [];
  const discount = discountOf(product);
  return (
    <span className={css.photo}>
      <img src={first || "/images/product-placeholder.svg"} alt={product.name} loading="lazy" />
      {second && second !== first && (
        <img key={second} className={css.next} data-ready={loaded === second}
          src={second} alt="" loading="lazy" onLoad={() => setLoaded(second)}
          onError={() => setLoaded(null)} />
      )}
      {discount > 0 && <span className={css.badge}>−{discount}%</span>}
    </span>
  );
}
