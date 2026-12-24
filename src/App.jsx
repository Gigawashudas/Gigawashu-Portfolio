import { useEffect } from 'react'
import { RouterProvider } from 'react-router-dom'
import router from './app/router.jsx'

function App() {
  useEffect(() => {
    const handlePointerMove = (event) => {
      if (event.pointerType !== 'mouse') return

      const x = (event.clientX / window.innerWidth) * 100
      const y = (event.clientY / window.innerHeight) * 100

      document.documentElement.style.setProperty('--pointer-x', `${x}%`)
      document.documentElement.style.setProperty('--pointer-y', `${y}%`)
    }

    window.addEventListener('pointermove', handlePointerMove, { passive: true })

    return () => {
      window.removeEventListener('pointermove', handlePointerMove)
    }
  }, [])

  return <RouterProvider router={router} />
}

export default App
