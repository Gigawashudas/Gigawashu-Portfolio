function BrandLogo({
  className = '',
  markSize = 48,
  showWordmark = true,
}) {
  return (
    <a
      href="/"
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
        <rect
          x="1"
          y="1"
          width="62"
          height="62"
          stroke="currentColor"
          strokeOpacity="0.28"
        />

        <path
          d="M34 13C22 10 12 18 12 31C12 43 20 51 31 51C38 51 44 48 48 42V32H32"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />

        <path
          d="M35 13H42C52 13 57 21 57 32C57 43 51 51 41 51H35V13Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />

        <path
          d="M32 32H48"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeOpacity="0.65"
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
    </a>
  )
}

export default BrandLogo
