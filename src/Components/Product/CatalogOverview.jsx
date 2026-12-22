import { useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import { catalogAuthors, catalogProductTypes } from "../../../redux/products/selectors.js";
import { getUserImage } from "../../../redux/users/selectors.js";
import css from "../../Pages/CatalogPage/CatalogPage.module.css";

export default function CatalogOverview({ compact = false, onSelect }) {
  const authors = useSelector(catalogAuthors);
  const types = useSelector(catalogProductTypes);
  const location = useLocation();
  const navigate = useNavigate();
  const here = location.pathname === "/catalog";
  const params = new URLSearchParams(here ? location.search : "");
  const cards = [
    ...authors.map((author) => ({
      field: "author", name: author.username, image: getUserImage(author.avatar, 2),
    })),
    ...types.map(({ name }) => ({ field: "productType", name })),
    { name: "All products" },
  ];

  function choose(field, name) {
    const next = new URLSearchParams(params);
    next.delete("type");
    if (!field) {
      for (const key of ["author", "productType", "collection", "search", "sale"]) next.delete(key);
    } else if (next.get(field) === name) next.delete(field);
    else next.set(field, name);
    navigate({ pathname: "/catalog", search: next.toString() }, { replace: here });
    onSelect?.();
  }

  return (
    <ul className={compact ? css.compactGrid : css.catalogGrid} aria-label="Browse artists and product types">
      {cards.map(({ field, name, image }) => (
        <li key={field + ":" + name}>
          <button type="button" className={css.catalogCard}
            aria-pressed={field ? params.get(field) === name : undefined}
            onClick={() => choose(field, name)}>
            {image && <img src={image} alt="" className={css.catalogCardImage} loading="lazy" />}
            <span className={css.catalogCardTitle}>{name}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
