/**
 * Logos de las fuentes de evidencia (GitHub, Notion, Google Drive) dibujados en SVG.
 * Son decorativos: el nombre de la fuente siempre va escrito al lado.
 */
export function LogoGithub({ size = 16 }) {
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} aria-hidden="true" fill="currentColor">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  )
}

export function LogoNotion({ size = 16 }) {
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} aria-hidden="true">
      <rect x="1.5" y="1.5" width="13" height="13" rx="2.5" fill="#fff" stroke="currentColor" strokeWidth="1.4" />
      <path d="M5.2 11.2V4.8h1.1l3.3 4.6V4.8h1.2v6.4H9.7L6.4 6.6v4.6z" fill="currentColor" />
    </svg>
  )
}

export function LogoDrive({ size = 16 }) {
  return (
    <svg viewBox="0 0 16 14" width={size} height={size} aria-hidden="true">
      <path d="M5.3 0h5.4l5.3 9.2h-5.4z" fill="#ffba00" />
      <path d="M5.3 0L0 9.2l2.7 4.6L8 4.6z" fill="#0f9d58" />
      <path d="M2.7 13.8h10.6L16 9.2H5.4z" fill="#2f7bff" />
    </svg>
  )
}

const LOGOS = { github: LogoGithub, notion: LogoNotion, drive: LogoDrive }
const NOMBRES = { github: 'GitHub', notion: 'Notion', drive: 'Google Drive' }

/** Chip con el logo y el nombre de la fuente. */
export function ChipFuente({ fuente }) {
  const Logo = LOGOS[fuente]
  return (
    <span className="chip-fuente">
      <Logo size={14} />
      {NOMBRES[fuente]}
    </span>
  )
}

/** Marca de la app: el trazo amarillo y azul del logotipo. */
export function MarcaApp({ size = 28 }) {
  return (
    <svg viewBox="0 0 28 28" width={size} height={size} aria-hidden="true">
      <defs>
        <linearGradient id="marca-a" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffd23f" />
          <stop offset="1" stopColor="#ff9f1c" />
        </linearGradient>
        <linearGradient id="marca-b" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5aa2ff" />
          <stop offset="1" stopColor="#1f5fff" />
        </linearGradient>
      </defs>
      <path d="M15.5 2.5 6 15.5h6.2" fill="none" stroke="url(#marca-a)" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12.5 25.5 22 12.5h-6.2" fill="none" stroke="url(#marca-b)" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** Logotipo de la fuente por su identificador (github, notion o drive). */
export function LogoFuente({ fuente, size = 22 }) {
  const Logo = { github: LogoGithub, notion: LogoNotion, drive: LogoDrive }[fuente]
  return Logo ? <span className="logo-fuente" aria-hidden="true"><Logo size={size} /></span> : null
}
