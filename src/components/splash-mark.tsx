/** Opening chi-rho. Strokes only — same paper as the tree, so the mark can become it. */
export function SplashMark() {
  return (
    <svg viewBox="0 0 64 64" className="faith-boot-svg" aria-hidden>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 22.5 44 41.5" stroke="#C4A35A" strokeWidth="3" pathLength="1" />
        <path d="M44 22.5 20 41.5" stroke="#C4A35A" strokeWidth="3" pathLength="1" />
        <path d="M32 12.5v39" stroke="#2F4A6B" strokeWidth="3.1" pathLength="1" />
        <path d="M32 14.2c8.2 0 13.6 4.6 13.6 11.1 0 6.4-5.2 11-13.6 11" stroke="#2F4A6B" strokeWidth="3.1" pathLength="1" />
      </g>
    </svg>
  );
}
