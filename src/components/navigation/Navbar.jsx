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

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background">
      <nav
        aria-label="Main navigation"
        className="page-container relative flex min-h-20 items-center justify-center"
      >
        <div className="flex items-center justify-center gap-8">
          {navigation.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `relative py-2 font-body text-xs transition-colors
 after:absolute after:bottom-0 after:left-0 after:h-px after:w-full
 after:origin-left after:bg-text-primary after:transition-transform
 after:duration-300 ${
   isActive ? "text-text-primary" : "text-text-muted hover:text-text-primary"
 }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </div>

        <div className="absolute right-0 flex items-center gap-3">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
            className="interactive-transition p-2 text-text-secondary hover:text-text-primary"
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
            {navigation.map((item, index) => (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={closeMenu}
                className={({ isActive }) =>
                  `flex items-center justify-between font-heading text-2xl ${
                    isActive ? "text-text-primary" : "text-text-muted"
                  }`
                }
                style={{ transitionDelay: `${index * 35}ms` }}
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
