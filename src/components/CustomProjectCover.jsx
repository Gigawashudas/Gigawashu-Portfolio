import { useMemo } from 'react'
import * as Babel from '@babel/standalone'

export default function CustomProjectCover({ source, title = 'Project cover' }) {
  const srcDoc = useMemo(() => {
    try {
      if (!source?.trim()) return ''

      if (/\bimport\s+(?!\()/m.test(source)) {
        throw new Error('Import statements are not supported in custom covers.')
      }

      const normalizedSource = source.replace(
        /^\s*export\s+default\s+/m,
        ''
      )

      if (normalizedSource === source) {
        throw new Error('Expected: export default function Cover()')
      }

      const compiled = Babel.transform(normalizedSource, {
        filename: 'ProjectCover.jsx',
        sourceType: 'script',
        presets: [['react', { runtime: 'classic' }]],
      }).code

      const executableCode = compiled + '\nexports.default = Cover;'

      const encodedCode = encodeURIComponent(executableCode)

      return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' https://cdnjs.cloudflare.com https://cdn.tailwindcss.com; style-src 'unsafe-inline' https:; img-src https: data: blob:; font-src https: data:; connect-src 'none';">
<script src="https://cdnjs.cloudflare.com/ajax/libs/react/18.3.1/umd/react.production.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/react-dom/18.3.1/umd/react-dom.production.min.js"></script>
<script src="https://cdn.tailwindcss.com"></script>
<style>
html,body,#root{width:100%;height:100%;margin:0;overflow:hidden;background:#090A0C}
*{box-sizing:border-box}
</style>
</head>
<body>
<div id="root"></div>
<script>
(function () {
  const root = document.getElementById('root')
  try {
    const code = decodeURIComponent("${encodedCode}")
    const exports = {}
    const execute = new Function('React', 'ReactDOM', 'exports', code + '\\n;return exports.default || exports.Cover')
    const Cover = execute(React, ReactDOM, exports)

    if (typeof Cover !== 'function') {
      throw new Error('The JSX source must export a default Cover component.')
    }

    ReactDOM.createRoot(root).render(React.createElement(Cover))
  } catch (error) {
    root.innerHTML = ''
    const message = document.createElement('pre')
    message.textContent = 'Cover rendering error: ' + (error?.message || String(error))
    message.style.cssText = 'padding:20px;color:#ff7b86;font:12px/1.6 monospace;white-space:pre-wrap'
    root.appendChild(message)
  }
})()
</script>
</body>
</html>`
    } catch (error) {
      return `<!doctype html><html><body style="margin:0;background:#090A0C;color:#ff7b86;font:12px monospace;padding:20px">JSX compilation error: ${String(error.message || error).replace(/[<>&"]/g, '')}</body></html>`
    }
  }, [source])

  return (
    <div className="relative aspect-square w-full overflow-hidden bg-[#090A0C]">
      <iframe
        title={title}
        srcDoc={srcDoc}
        sandbox="allow-scripts"
        referrerPolicy="no-referrer"
        className="absolute inset-0 h-full w-full border-0"
      />
    </div>
  )
}
