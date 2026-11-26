import { useSelector } from 'react-redux';
import { Navigate } from 'react-router-dom';
import { isRefreshing, isUserLogged, userData } from '../../../redux/users/selectors.js';
import css from './Workspace.module.css';

export default function WorkspaceAccess({ roles = ['Creator', 'Admin'], children }) {
  const refreshing = useSelector(isRefreshing);
  const logged = useSelector(isUserLogged);
  const user = useSelector(userData);
  if (refreshing) return <p className={css.page} role="status">Checking access…</p>;
  if (!logged || !roles.includes(user.role)) return <Navigate to="/" replace />;
  return <div key={user._id}>{children}</div>;
}
