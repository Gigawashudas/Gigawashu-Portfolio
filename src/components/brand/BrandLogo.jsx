import { Link } from 'react-router-dom'

function BrandLogo({
  className = '',
  markSize = 48,
  showWordmark = true,
}) {
  return (
    <Link
      to="/"
      aria-label="Gigawashu Das — Home"
      className={`inline-flex items-center gap-3 ${className}`}
    >
      <svg
        width={markSize}
        height={markSize}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M39 14H33C21 14 12 21 12 32C12 43 21 50 33 50C38 50 43 48 47 44V33H32"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />

        <path
          d="M34 14H39C51 14 57 21 57 32C57 43 51 50 39 50H34V14Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="square"
          strokeLinejoin="miter"
          strokeOpacity="0.72"
        />

        <path
          d="M34 14V50"
          stroke="currentColor"
          strokeWidth="1"
          strokeOpacity="0.5"
        />
      </svg>

      {showWordmark && (
        <span className="flex flex-col leading-none">
          <span className="font-heading text-sm font-semibold tracking-[0.19em] text-text-primary">
            GIGAWASHU
          </span>

          <span className="mt-1 font-technical text-[9px] tracking-[0.36em] text-text-muted">
            DAS
          </span>
        </span>
      )}
    </Link>
  )
}

export default BrandLogo
