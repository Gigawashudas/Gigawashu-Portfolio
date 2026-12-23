import { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { Menu, X, Sun, Moon, ArrowUpRight } from "lucide-react";
import { useTheme } from "../../context/ThemeContext.jsx";

const navigation = [
  { label: "Home", path: "/" },
  { label: "Journey", path: "/journey" },
  { label: "Projects", path: "/projects" },
  { label: "Academic Events", path: "/academic-events" },
  { label: "About", path: "/about" },
];

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();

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
        <div className="hidden items-center gap-10 md:flex">
          {navigation.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/"}
              className={({ isActive }) =>
                `group relative py-2 font-body text-sm tracking-wide transition-colors duration-200 ${
                  isActive
                    ? "font-semibold text-text-primary"
                    : "font-medium text-text-muted hover:text-text-primary"
                }`
              }
            >
              {item.label}
              <span
                aria-hidden="true"
                className={`absolute bottom-0 left-1/2 h-[2px] w-full -translate-x-1/2 rounded-full bg-accent transition-transform duration-300 ease-out ${
                  item.path === "/"
                    ? location.pathname === "/"
                      ? "scale-x-100"
                      : "scale-x-0 group-hover:scale-x-100"
                    : location.pathname.startsWith(item.path)
                      ? "scale-x-100"
                      : "scale-x-0 group-hover:scale-x-100"
                }`}
              />
            </NavLink>
          ))}
        </div>

        <div className="absolute right-0 flex items-center gap-3">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
            className="p-2 text-text-secondary transition-colors hover:text-text-primary"
          >
            {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            className="p-2 text-text-primary md:hidden"
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </nav>

      {menuOpen && (
        <div
          id="mobile-navigation"
          className="motion-menu-in absolute inset-x-0 top-full border-b border-border bg-background px-6 py-8 shadow-lg md:hidden"
        >
          <div className="flex flex-col gap-6">
            {navigation.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/"}
                onClick={closeMenu}
                className={({ isActive }) =>
                  `flex items-center justify-between font-body text-base transition-colors ${
                    isActive
                      ? "font-semibold text-text-primary"
                      : "font-medium text-text-muted hover:text-text-primary"
                  }`
                }
              >
                {item.label}
                <ArrowUpRight size={17} />
              </NavLink>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}

export default Navbar;
