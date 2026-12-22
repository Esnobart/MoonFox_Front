import { ProductPhoto, ProductPrice } from "../../Components/Product/ProductDisplay.jsx";
import { useEffect, useMemo } from "react";
import { Helmet } from "react-helmet-async";
import { useDispatch, useSelector } from "react-redux";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";

import { fetchProducts } from "../../../redux/products/operations.js";
import {
  fetchedProducts,
  productsLoading,
  productsRejected,
} from "../../../redux/products/selectors.js";
import { fetchUserProfile } from "../../../redux/profile/operations.js";
import {
  profileError,
  profileLoading,
  viewedProfile,
} from "../../../redux/profile/selectors.js";
import { clearProfile } from "../../../redux/profile/slice.js";
import { logOut } from "../../../redux/users/operations.js";
import {
  isRefreshing,
  isUserLogged,
  userData,
} from "../../../redux/users/selectors.js";
import { getUserImage } from "../../../redux/users/selectors.js";
import css from "./ProfilePage.module.css";

const normalizeUsername = (username = "") => username.trim().toLowerCase();

function ProductGrid({ products, location, emptyMessage }) {
  if (products.length === 0) {
    return <p className={css.emptyState}>{emptyMessage}</p>;
  }

  return (
    <ul className={css.productsList}>
      {products.map((product) => (
        <li data-product-card key={product._id} className={css.productCard}>
          <Link
            to={`/products/${product._id}`}
            state={{ from: location }}
            className={css.productLink}
          >
            <ProductPhoto product={product} />
            <div className={css.productInfo}>
              <div>
                <h3>{product.name}</h3>
                <p>{product.collectionName?.name || "Independent work"}</p>
              </div>
              <strong><ProductPrice product={product} /></strong>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function ProfilePage() {
  const dispatch = useDispatch();
  const location = useLocation();
  const navigate = useNavigate();
  const { username } = useParams();
  const publicProfile = useSelector(viewedProfile);
  const isPublicProfileLoading = useSelector(profileLoading);
  const publicProfileError = useSelector(profileError);
  const currentUser = useSelector(userData);
  const isLogged = useSelector(isUserLogged);
  const isAuthRefreshing = useSelector(isRefreshing);
  const allProducts = useSelector(fetchedProducts);
  const areProductsLoading = useSelector(productsLoading);
  const productsError = useSelector(productsRejected);
  const isOwnProfile =
    !isAuthRefreshing &&
    isLogged &&
    normalizeUsername(currentUser.username) === normalizeUsername(username);
  const profile = isOwnProfile ? currentUser : publicProfile;
  const isCreator = profile?.role === "Creator";
  const isAdmin = profile?.role === "Admin";

  const products = useMemo(() => {
    if (!profile || !isCreator) {
      return [];
    }

    if (!isOwnProfile) {
      return profile.products || [];
    }

    return allProducts.filter(
      (product) => product.author?._id === currentUser._id,
    );
  }, [allProducts, currentUser._id, isCreator, isOwnProfile, profile]);

  const wishlist = useMemo(
    () =>
      isOwnProfile
        ? (currentUser.wishlist || []).filter(
            (product) => typeof product === "object" && product?._id,
          )
        : [],
    [currentUser.wishlist, isOwnProfile],
  );

  useEffect(() => {
    if (isAuthRefreshing) {
      return;
    }

    if (isOwnProfile) {
      dispatch(clearProfile());

      if (currentUser.role === "Creator") {
        dispatch(fetchProducts());
      }

      return;
    }

    dispatch(fetchUserProfile(username));

    return () => {
      dispatch(clearProfile());
    };
  }, [currentUser.role, dispatch, isAuthRefreshing, isOwnProfile, username]);

  const handleLogout = async () => {
    try {
      await dispatch(logOut()).unwrap();
      navigate("/");
    } catch (error) {
      toast.error(error || "Could not sign out.");
    }
  };

  if (isAuthRefreshing || (!isOwnProfile && isPublicProfileLoading)) {
    return <div className={css.state}>Loading profile...</div>;
  }

  if (!profile || (!isOwnProfile && publicProfileError)) {
    return (
      <section className={css.state}>
        <h1>Profile not found</h1>
        <p>{publicProfileError || "This profile is not available."}</p>
        <Link to="/catalog" className={css.outlineButton}>
          Browse catalog
        </Link>
      </section>
    );
  }

  const banner = (isCreator || isAdmin) && getUserImage(profile.avatar, 3);
  const x = isCreator && profile.socials?.x;
  const handle = x && x.isViewing !== false && /^[a-zA-Z0-9_]{1,15}$/.test(x.username || "") && x.username;
  const profilePhoto = getUserImage(profile.avatar);
  const initial = profile.username.charAt(0).toUpperCase();
  const displayRole = isCreator ? "Artist" : profile.role;

  return (
    <section className={banner ? `${css.page} ${css.withBanner}` : css.page}>
      <Helmet>
        <title>{`MoonFox | ${profile.username}`}</title>
      </Helmet>

      <header className={css.profileHeader}>
        {banner && <img src={banner} className={css.profileBanner} alt="" />}
        <div className={css.profileIdentity}>
          {isOwnProfile ? (
            <Link
              to={`/profile/${encodeURIComponent(currentUser.username)}/edit`}
              className={`${css.avatar} ${css.editableAvatar}`}
              aria-label="Edit profile avatar"
            >
              {profilePhoto ? (
                <img src={profilePhoto} alt={`${profile.username} avatar`} />
              ) : (
                <span aria-hidden="true">{initial}</span>
              )}
              <span className={css.avatarOverlay} aria-hidden="true">
                Edit
              </span>
            </Link>
          ) : (
            <div className={css.avatar}>
              {profilePhoto ? (
                <img src={profilePhoto} alt={`${profile.username} avatar`} />
              ) : (
                <span aria-hidden="true">{initial}</span>
              )}
            </div>
          )}

          <div className={css.identity}>
            <p className={css.role}>{displayRole}</p>
            <h1>{profile.username}</h1>
            {handle && (
              <a className={css.social} href={"https://x.com/" + handle}
                target="_blank" rel="noopener noreferrer" aria-label={"Follow @" + handle + " on X"}>
                𝕏 {"@" + handle} ↗
              </a>
            )}
            {isOwnProfile && (
              <p className={css.privateDetail}>{currentUser.email}</p>
            )}
          </div>
        </div>

        {isOwnProfile && (
          <div className={css.profileActions}>
            <Link
              to={`/profile/${encodeURIComponent(currentUser.username)}/edit`}
              className={css.outlineButton}
            >
              Edit profile
            </Link>
            {(isCreator || isAdmin) && (
              <Link
                to={isAdmin ? "/admin/submissions" : "/submissions"}
                state={{ from: location }}
                className={css.primaryButton}
              >
                Submissions
              </Link>
            )}
            <button
              type="button"
              className={css.outlineButton}
              onClick={handleLogout}
            >
              Sign out
            </button>
          </div>
        )}
      </header>

      {isCreator && (
        <section className={css.profileSection}>
          <div className={css.sectionHeader}>
            <div>
              <p className={css.eyebrow}>Published works</p>
              <h2>
                {products.length === 1 ? "1 work" : `${products.length} works`}
              </h2>
            </div>
            <Link to="/catalog" className={css.textLink}>
              Browse catalog
            </Link>
          </div>

          {isOwnProfile && areProductsLoading && products.length === 0 ? (
            <p className={css.emptyState}>Loading published works...</p>
          ) : isOwnProfile && productsError ? (
            <p className={css.emptyState}>
              Published works could not be loaded.
            </p>
          ) : (
            <ProductGrid
              products={products}
              location={location}
              emptyMessage="No published works yet."
            />
          )}
        </section>
      )}

      {isOwnProfile && wishlist.length > 0 && (
        <section className={css.profileSection}>
          <div className={css.sectionHeader}>
            <div>
              <p className={css.eyebrow}>Saved for later</p>
              <h2>Wishlist</h2>
            </div>
          </div>

          <ProductGrid
            products={wishlist}
            location={location}
            emptyMessage="Your wishlist is empty."
          />
        </section>
      )}

      {!isCreator && !isOwnProfile && (
        <p className={css.memberNote}>MoonFox community member.</p>
      )}
    </section>
  );
}

export default ProfilePage;
