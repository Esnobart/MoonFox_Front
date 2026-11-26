import { useSelector } from "react-redux";
import { Link, NavLink, useLocation } from "react-router-dom";

import AuthModal from "../Modals/Auth/AuthModal.jsx";
import Basket from "../Modals/Basket/Basket.jsx";
import ThemeSwitcher from "../Popovers/ThemeSwitcher/ThemeSwitcher.jsx";
import NotificationsPopover from '../Popovers/Notifications/NotificationsPopover.jsx';
import HeaderIcon from "./HeaderIcon.jsx";
import iconCss from "./HeaderIconButton.module.css";
import {
  isRefreshing,
  isUserLogged,
  userData,
} from "../../../redux/users/selectors.js";
import css from "./Header.module.css";

function Header({ resetToken, onResetPasswordSuccess }) {
  const location = useLocation();
  const user = useSelector(userData);
  const isLogged = useSelector(isUserLogged);
  const authIsRefreshing = useSelector(isRefreshing);

  return (
    <header className={css.headerContainer}>
      <Link to="/" className={css.headerLogoContainer}>
        <img src="/icons/logo3.png" alt="Logo" className={css.headerLogo} />
        <h1 className={css.headerTitle}>
          Moon<span className={css.headerText}>Fox</span>
        </h1>
      </Link>

      <nav className={css.headerLinks} aria-label="Main navigation">
        <NavLink to="/" end state={{ from: location }} className={css.headerLink}>
          Home
        </NavLink>
        <NavLink
          to="/catalog"
          state={{ from: location }}
          className={css.headerLink}
        >
          Catalog
        </NavLink>
        <NavLink to="/about" state={{ from: location }} className={css.headerLink}>
          About
        </NavLink>
        <NavLink
          to="/contact"
          state={{ from: location }}
          className={css.headerLink}
        >
          Contact
        </NavLink>
      </nav>

      <div className={css.headerButtons}>
        <ThemeSwitcher />
        {!authIsRefreshing && isLogged && ['Creator', 'Admin'].includes(user.role) && <NotificationsPopover key={user._id} />}
        {authIsRefreshing && !resetToken ? (
          <button
            type="button"
            className={iconCss.button}
            aria-label="Checking account"
            disabled
          >
            <HeaderIcon name="user" />
          </button>
        ) : isLogged && !resetToken ? (
          <Link
            to={`/profile/${encodeURIComponent(user.username)}`}
            state={{ from: location }}
            className={iconCss.button}
            aria-label="Open your profile"
          >
            <HeaderIcon name="user" />
          </Link>
        ) : (
          <AuthModal
            resetToken={resetToken}
            onResetPasswordSuccess={onResetPasswordSuccess}
          />
        )}
        <Basket />
      </div>
    </header>
  );
}

export default Header;
