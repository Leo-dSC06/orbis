function Avatar({ user, size = 'medium' }) {
  const label = user?.displayName || user?.email || 'Usuario';
  const initial = label.charAt(0).toUpperCase();

  return (
    <div className={`avatar avatar--${size}`}>
      {user?.avatarUrl ? <img src={user.avatarUrl} alt={label} /> : <span>{initial}</span>}
    </div>
  );
}

export default Avatar;
