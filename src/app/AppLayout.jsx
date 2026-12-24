import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Navbar from '../components/navigation/Navbar.jsx'
import Footer from '../components/layout/Footer.jsx'

const pageTitles = {
  '/': 'Home',
  '/about': 'About',
  '/projects': 'Projects',
  '/research': 'Research',
  '/journey': 'Journey',
  '/journal': 'Journal',
  '/contact': 'Contact',
}

function AppLayout() {
  const location = useLocation()

  useEffect(() => {
    const pageTitle = pageTitles[location.pathname] ?? 'Page Not Found'

    document.title = `${pageTitle} — Gigawashu Das`

    window.scrollTo({
      top: 0,
      left: 0,
      behavior: 'instant',
    })
  }, [location.pathname])

  return (
    <div id="top" className="flex min-h-screen flex-col">
      <a
        href="#main-content"
        className="sr-only fixed left-4 top-4 z-[100] bg-text-primary px-5 py-3 text-xs font-semibold text-background focus:not-sr-only"
      >
        Skip to content
      </a>

      <Navbar />

      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 outline-none"
        key={location.pathname}
      >
        <div className="motion-fade-in min-h-full">
          <Outlet />
        </div>
      </main>

      {location.pathname !== '/projects' && <Footer />}
    </div>
  )
}

export default AppLayout
