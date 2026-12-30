import CustomProjectCover from './CustomProjectCover.jsx'

const RED = '#E32636'

function getVisualType(project = {}) {
  const text = [
    project.title,
    project.summary,
    project.description,
    ...(Array.isArray(project.technologies) ? project.technologies : []),
  ].filter(Boolean).join(' ').toLowerCase()

  if (/machine learning|deep learning|\bai\b|artificial intelligence|neural|llm|generative|computer vision/.test(text)) {
    return 'intelligence'
  }

  if (/data|pipeline|stream|analytics|processing|database|etl|parquet/.test(text)) {
    return 'data'
  }

  if (/dashboard|admin|management|platform|web app|application|saas/.test(text)) {
    return 'product'
  }

  if (/api|backend|server|microservice|architecture|framework|library/.test(text)) {
    return 'engineering'
  }

  return 'product'
}

function IntelligenceVisual() {
  return (
    <svg viewBox="0 0 620 330" fill="none" className="h-full w-full" aria-hidden="true">
      <circle cx="310" cy="165" r="115" stroke="white" strokeOpacity=".07" />
      <circle cx="310" cy="165" r="82" stroke="white" strokeOpacity=".10" strokeDasharray="3 7" />
      <circle cx="310" cy="165" r="48" stroke={RED} strokeOpacity=".35" />
      <path d="M310 117V213M262 165H358M276 131L344 199M344 131L276 199" stroke="white" strokeOpacity=".24" />
      <circle cx="310" cy="165" r="23" fill="#E32636" fillOpacity=".13" stroke={RED} strokeOpacity=".7" />
      <circle cx="310" cy="165" r="6" fill={RED} />
      {[
        [310, 50], [425, 165], [310, 280], [195, 165],
        [229, 84], [391, 84], [391, 246], [229, 246],
      ].map(([x, y], i) => (
        <g key={i}>
          <path d={`M310 165L${x} ${y}`} stroke="white" strokeOpacity=".17" />
          <circle cx={x} cy={y} r="7" fill="#17191B" stroke={i % 2 ? RED : '#85888D'} strokeOpacity=".8" />
        </g>
      ))}
      <path d="M310 50L310 23M425 165H465M310 280V305M195 165H155" stroke={RED} strokeOpacity=".5" />
      <circle cx="310" cy="23" r="2" fill={RED} />
      <circle cx="465" cy="165" r="2" fill={RED} />
      <circle cx="310" cy="305" r="2" fill={RED} />
      <circle cx="155" cy="165" r="2" fill={RED} />
    </svg>
  )
}

function DataVisual() {
  const bars = [52, 88, 67, 118, 96, 146, 112, 174, 139, 198, 163, 220]

  return (
    <svg viewBox="0 0 620 330" fill="none" className="h-full w-full" aria-hidden="true">
      <path d="M34 278H586M34 224H586M34 170H586M34 116H586" stroke="white" strokeOpacity=".07" strokeDasharray="3 7" />
      {bars.map((height, i) => (
        <rect
          key={i}
          x={43 + i * 44}
          y={278 - height}
          width="23"
          height={height}
          rx="3"
          fill={i > 8 ? RED : '#A5A7AB'}
          fillOpacity={i > 8 ? '.8' : '.32'}
        />
      ))}
      <path d="M43 218C92 206 113 192 154 198S220 151 263 160S331 119 373 128S449 84 483 91S535 57 571 48" stroke={RED} strokeWidth="2.5" />
      <path d="M43 218C92 206 113 192 154 198S220 151 263 160S331 119 373 128S449 84 483 91S535 57 571 48V278H43V218Z" fill={RED} fillOpacity=".06" />
      <circle cx="571" cy="48" r="5" fill={RED} />
      <circle cx="571" cy="48" r="11" stroke={RED} strokeOpacity=".3" />
      <path d="M43 290H577" stroke="white" strokeOpacity=".15" />
    </svg>
  )
}

function EngineeringVisual() {
  const nodes = [
    { x: 45, y: 65, w: 142, label: 'INPUT' },
    { x: 239, y: 65, w: 142, label: 'PROCESS' },
    { x: 433, y: 65, w: 142, label: 'OUTPUT' },
    { x: 239, y: 218, w: 142, label: 'VALIDATION' },
  ]

  return (
    <svg viewBox="0 0 620 330" fill="none" className="h-full w-full" aria-hidden="true">
      <path d="M187 105H239M381 105H433M310 145V218" stroke={RED} strokeOpacity=".65" strokeWidth="1.5" />
      <path d="M310 218H116V145" stroke="white" strokeOpacity=".2" strokeDasharray="4 5" />
      {nodes.map((node) => (
        <g key={node.label}>
          <rect x={node.x} y={node.y} width={node.w} height="80" rx="5" fill="#141619" stroke="white" strokeOpacity=".16" />
          <rect x={node.x} y={node.y} width="3" height="80" rx="1" fill={RED} />
          <circle cx={node.x + 19} cy={node.y + 22} r="4" fill={RED} />
          <text x={node.x + 16} y={node.y + 49} fill="#F0F0F0" fontSize="11" letterSpacing="2">{node.label}</text>
          <path d={`M${node.x + 16} ${node.y + 61}H${node.x + node.w - 16}`} stroke="white" strokeOpacity=".14" />
        </g>
      ))}
      <circle cx="213" cy="105" r="3" fill={RED} />
      <circle cx="407" cy="105" r="3" fill={RED} />
      <circle cx="310" cy="181" r="3" fill={RED} />
      <circle cx="116" cy="181" r="3" fill="white" fillOpacity=".5" />
    </svg>
  )
}

function ProductVisual() {
  return (
    <svg viewBox="0 0 620 330" fill="none" className="h-full w-full" aria-hidden="true">
      <rect x="83" y="31" width="454" height="268" rx="8" fill="#111315" stroke="white" strokeOpacity=".17" />
      <path d="M83 69H537" stroke="white" strokeOpacity=".12" />
      <circle cx="104" cy="50" r="3" fill={RED} />
      <circle cx="118" cy="50" r="3" fill="white" fillOpacity=".22" />
      <circle cx="132" cy="50" r="3" fill="white" fillOpacity=".22" />
      <rect x="104" y="87" width="105" height="194" rx="3" fill="#191C1F" />
      <rect x="119" y="105" width="52" height="5" rx="2" fill="white" fillOpacity=".55" />
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i}>
          <rect x="119" y={129 + i * 27} width={i === 1 ? 70 : 58} height="5" rx="2" fill="white" fillOpacity={i === 1 ? '.42' : '.15'} />
          {i === 1 && <rect x="112" y="121" width="3" height="20" rx="1" fill={RED} />}
        </g>
      ))}
      <rect x="227" y="87" width="292" height="81" rx="3" fill="#191C1F" />
      <rect x="244" y="104" width="92" height="5" rx="2" fill="white" fillOpacity=".65" />
      <rect x="244" y="120" width="153" height="4" rx="2" fill="white" fillOpacity=".16" />
      <rect x="244" y="143" width="57" height="14" rx="2" fill={RED} fillOpacity=".8" />
      <rect x="227" y="184" width="138" height="97" rx="3" fill="#191C1F" />
      <rect x="381" y="184" width="138" height="97" rx="3" fill="#191C1F" />
      <path d="M244 254L269 230L289 239L316 209L347 222" stroke={RED} strokeWidth="2" />
      <path d="M397 255H502M397 238H480M397 221H491" stroke="white" strokeOpacity=".18" strokeWidth="5" strokeLinecap="round" />
      <circle cx="347" cy="222" r="3" fill={RED} />
    </svg>
  )
}


function getProjectVariant(project = {}) {
  const identity = `${project.slug || ''}-${project.title || ''}-${project.category || ''}`
  let hash = 0

  for (let i = 0; i < identity.length; i += 1) {
    hash = (hash * 31 + identity.charCodeAt(i)) | 0
  }

  return Math.abs(hash) % 4
}

export default function ProjectCover({ project, compact = false, visualOnly = false }) {
  const type = getVisualType(project)
  const Visual = {
    intelligence: IntelligenceVisual,
    data: DataVisual,
    engineering: EngineeringVisual,
    product: ProductVisual,
  }[type]

  const variant = getProjectVariant(project)
  const technologies = Array.isArray(project?.technologies)
    ? project.technologies.slice(0, compact ? 2 : 3)
    : []

  const rotations = [-3, 0, 2, -1]
  const scales = [0.94, 1.04, 0.98, 1.08]
  if (project?.cover_jsx?.trim()) {
    return (
      <CustomProjectCover
        source={project.cover_jsx}
        title={`${project?.title || 'Project'} custom cover`}
      />
    )
  }

  const glowPositions = [
    '35% 38%',
    '72% 32%',
    '55% 70%',
    '25% 65%',
  ]

  return (
    <section
      aria-label={`${project?.title || 'Project'} visual cover`}
      className="group relative isolate aspect-square w-full overflow-hidden border border-white/[0.09] bg-[#090A0C]"
    >
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-500 group-hover:opacity-100"
        style={{
          background: `radial-gradient(ellipse at ${glowPositions[variant]}, rgba(227,38,54,0.17), transparent 52%), linear-gradient(145deg, #151719 0%, #090A0C 58%, #111315 100%)`,
        }}
      />

      <div
        className="pointer-events-none absolute inset-0 opacity-[0.12]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.12) 1px, transparent 1px)',
          backgroundSize: `${38 + variant * 8}px ${38 + variant * 8}px`,
          maskImage: 'linear-gradient(135deg, transparent, black 45%, transparent)',
        }}
      />

      <div className="relative z-10 flex h-full flex-col justify-between p-4 sm:p-5 md:p-6">
        <div className={`${visualOnly ? "hidden" : "flex"} items-center justify-between gap-2`}>
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#E32636]" />
            <span className="font-mono text-[8px] uppercase tracking-[0.22em] text-white/55 sm:text-[9px]">
              Selected work
            </span>
          </div>

          <span className="font-mono text-[8px] uppercase tracking-[0.18em] text-white/35">
            {type}
          </span>
        </div>

        <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden">
          <div
            className="pointer-events-none absolute h-[78%] w-[78%] rounded-full bg-[#E32636]/[0.07] blur-3xl"
          />

          <div
            className="relative h-[88%] w-[96%] transition-transform duration-700 ease-out group-hover:scale-[1.04]"
            style={{
              transform: `rotate(${rotations[variant]}deg) scale(${scales[variant]})`,
            }}
          >
            <Visual />
          </div>

          <span className="pointer-events-none absolute bottom-2 right-1 font-mono text-[7px] tracking-[0.2em] text-white/20">
            0{variant + 1} / 04
          </span>
        </div>

        <div className={`${visualOnly ? "hidden" : "block"} border-t border-white/10 pt-3`}>
          <p className="mb-1 font-mono text-[8px] uppercase tracking-[0.2em] text-[#E32636]">
            Project / {String(project?.status || 'Development').replaceAll('_', ' ')}
          </p>

          <h2 className="line-clamp-2 break-words font-display text-base font-normal leading-tight tracking-tight text-white sm:text-lg md:text-xl">
            {project?.title || 'Untitled Project'}
          </h2>

          {!compact && project?.summary && (
            <p className="mt-2 line-clamp-2 text-[10px] leading-5 text-white/45 sm:text-xs">
              {project.summary}
            </p>
          )}

          {technologies.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {technologies.map((technology) => (
                <span
                  key={technology}
                  className="border border-white/10 px-2 py-1 font-mono text-[7px] uppercase tracking-wider text-white/45"
                >
                  {technology}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="pointer-events-none absolute bottom-0 left-0 h-px w-1/2 bg-gradient-to-r from-[#E32636]/80 to-transparent" />
    </section>
  )
}
