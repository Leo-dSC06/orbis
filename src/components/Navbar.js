import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Avatar from './Avatar';

function Navbar() {
  const { user, logout } = useAuth();

  return (
    <header className="navbar">
      <div className="navbar__brand">
        <NavLink to="/">Orbis</NavLink>
        <span>Diario social de viagens</span>
      </div>

      <nav className="navbar__links">
        <NavLink to="/">Home</NavLink>
        <NavLink to="/explore">Explorar</NavLink>
        {user && <NavLink to="/create">Criar</NavLink>}
        {user && <NavLink to="/profile">Perfil</NavLink>}
        {!user && <NavLink to="/auth">Login/Registro</NavLink>}
        {user && (
          <div className="navbar__user">
            <Avatar user={user} size="small" />
            <span>{user.displayName}</span>
          </div>
        )}
        {user && (
          <button type="button" className="button button--ghost" onClick={logout}>
            Sair
          </button>
        )}
      </nav>
    </header>
  );
}

export default Navbar;
