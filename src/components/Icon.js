function Icon({ name, className = '', filled = false }) {
  const icons = {
    heart: (
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
    ),
    comment: (
      <path d="M4 4h16v12H7l-3 3V4zm2 2v8.17L6.17 14H18V6H6z" />
    ),
    map: (
      <path d="M15 5.5l-6-2-6 2v15l6-2 6 2 6-2v-15l-6 2zm0 2.12l4-1.33v10.69l-4 1.33V7.62zM9 5.69l4 1.33v10.69l-4-1.33V5.69zM5 6.29l2-.67v10.69l-2 .67V6.29z" />
    ),
    edit: (
      <path d="M3 17.25V21h3.75L17.8 9.94l-3.75-3.75L3 17.25zm2.92 1.83H5v-.92l8.06-8.06.92.92L5.92 19.08zM20.71 7.04a1.003 1.003 0 000-1.42L18.37 3.29a1.003 1.003 0 00-1.42 0L15.13 5.1l3.75 3.75 1.83-1.81z" />
    ),
    trash: (
      <path d="M6 7h12l-1 14H7L6 7zm3-3h6l1 2h4v2H4V6h4l1-2zm1.8 5v9h2v-9h-2zm4.4 0v9h2v-9h-2z" />
    ),
    send: (
      <path d="M2.01 21 23 12 2.01 3 2 10l15 2-15 2z" />
    ),
    reply: (
      <path d="M10 9V5l-7 7 7 7v-4.1c5 0 8.5 1.6 11 5.1-.8-5.5-4-11-11-11z" />
    ),
    'chevron-left': (
      <path d="M15 18l-6-6 6-6" />
    ),
    'chevron-right': (
      <path d="M9 18l6-6-6-6" />
    ),
  };

  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={filled ? '0' : '1.8'}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {icons[name]}
    </svg>
  );
}

export default Icon;
