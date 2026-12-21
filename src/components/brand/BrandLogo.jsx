import { Link } from "react-router-dom";

function BrandLogo({ className = "", markSize = 48, showWordmark = true }) {
  return (
    <Link
      to="/"
      aria-label="Gigawashu — Home"
      className={`inline-flex items-center gap-3 ${className}`}
    >
      <svg
        width={markSize}
        height={markSize}
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0 text-accent"
      >
        <path
          d="M78.28 21.72 A40 40 0 1 0 78.28 78.28"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M50 50 H78 V65"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {showWordmark && (
        <span className="font-heading text-sm font-semibold tracking-[0.19em] text-text-primary">
          GIGAWASHU
        </span>
      )}
    </Link>
  );
}

export default BrandLogo;
