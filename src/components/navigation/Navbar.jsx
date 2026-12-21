import { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { Menu, X, Sun, Moon, ArrowUpRight } from "lucide-react";
import { useTheme } from "../../context/ThemeContext.jsx";

const navigation = [
  { label: "Home", path: "/" },
  { label: "About", path: "/about" },
];

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();

  const isAboutActive = location.pathname.startsWith("/about");

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background">
      <nav
        aria-label="Main navigation"
        className="page-container relative flex min-h-20 items-center justify-center"
      >
        {/* Desktop Navigation */}
        <div className="relative hidden w-40 grid-cols-2 items-center md:grid">
          {navigation.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/"}
              className={({ isActive }) =>
                `group relative z-10 flex justify-center py-3 font-body text-sm font-medium tracking-wide transition-all duration-300 ease-out hover:-translate-y-0.5 active:scale-95 ${
                  isActive
                    ? "text-text-primary"
                    : "text-text-muted hover:text-accent"
                }`
              }
            >
              {({ isActive }) => (
                <span className="relative px-1">
                  {item.label}

                  {/* Hover Indicator */}
                  <span
                    className={`absolute -bottom-1 left-0 h-px w-full origin-left bg-accent transition-transform duration-300 ease-out ${
                      isActive
                        ? "scale-x-0"
                        : "scale-x-0 group-hover:scale-x-100"
                    }`}
                  />
                </span>
              )}
            </NavLink>
          ))}

          {/* Active Sliding Indicator */}
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute bottom-0 left-0 h-[2px] w-1/2 rounded-full bg-accent transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isAboutActive ? "translate-x-full" : "translate-x-0"
            }`}
          />
        </div>

        {/* Theme and Mobile Controls */}
        <div className="absolute right-0 flex items-center gap-3">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
            className="interactive-transition p-2 text-text-secondary hover:text-text-primary active:scale-90"
          >
            {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            className="p-2 text-text-primary transition-transform duration-200 active:scale-90 md:hidden"
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </nav>

      {/* Mobile Navigation */}
      {menuOpen && (
        <div
          id="mobile-navigation"
          className="motion-menu-in absolute inset-x-0 top-full border-b border-border bg-background px-6 py-8 shadow-lg md:hidden"
        >
          <div className="flex flex-col gap-6">
            {navigation.map((item, index) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/"}
                onClick={closeMenu}
                className={({ isActive }) =>
                  `group flex items-center justify-between border-l-2 pl-4 font-heading text-base font-medium transition-all duration-300 active:scale-[0.98] ${
                    isActive
                      ? "border-accent text-text-primary"
                      : "border-transparent text-text-muted hover:border-accent hover:text-accent"
                  }`
                }
                style={{ transitionDelay: `${index * 35}ms` }}
              >
                {item.label}
                <ArrowUpRight
                  size={17}
                  className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                />
              </NavLink>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}

export default Navbar;
