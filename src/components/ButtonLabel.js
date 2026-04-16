function ButtonLabel({ icon, children, count }) {
  return (
    <span className="button-label">
      {icon}
      <span>{children}</span>
      {typeof count === 'number' && <span className="button-label__count">{count}</span>}
    </span>
  );
}

export default ButtonLabel;
