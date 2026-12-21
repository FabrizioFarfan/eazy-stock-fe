/**
 * Estoky: la IA de Eazy Stock (Fabrizio, 21-dic-2026: «una caja con ojos… Estoky, la E de Eazy»).
 * Es la caja del logo, viva: isométrica, de cartón, con su cinta, el sello azul con la E en un lado y la cara en el otro.
 *
 * mood: 'hola' (mira de frente) · 'lee' (mira hacia abajo, se balancea: mientras lee las fotos) · 'feliz' (ojos ^^, salta)
 * La cara se dibuja en coordenadas de 0–100 y se proyecta en la cara derecha con una matriz, como el texto del logo.
 * Parpadea sola cada pocos segundos (sin animación si el sistema pide menos movimiento).
 */
const INK = '#8F5A2B'
const FACE_INK = '#5B3A1E'

function Eyes({ mood }) {
  if (mood === 'feliz') {
    return (
      <g stroke={FACE_INK} strokeWidth="4.5" strokeLinecap="round" fill="none">
        <path d="M22 44 Q32 30 42 44" />
        <path d="M58 44 Q68 30 78 44" />
      </g>
    )
  }
  const dy = mood === 'lee' ? 6 : 3.5
  const dx = mood === 'lee' ? -1.5 : 2.5
  return (
    <g className="estoky-blink">
      <ellipse cx="32" cy="40" rx="11.5" ry="14.5" fill="#fff" stroke={FACE_INK} strokeWidth="2.5" />
      <ellipse cx="68" cy="40" rx="11.5" ry="14.5" fill="#fff" stroke={FACE_INK} strokeWidth="2.5" />
      <circle cx={32 + dx} cy={40 + dy} r="7" fill="#1F2937" />
      <circle cx={68 + dx} cy={40 + dy} r="7" fill="#1F2937" />
      <circle cx={34.5 + dx} cy={36.5 + dy} r="2.6" fill="#fff" />
      <circle cx={70.5 + dx} cy={36.5 + dy} r="2.6" fill="#fff" />
    </g>
  )
}

function Mouth({ mood }) {
  if (mood === 'feliz') return <path d="M38 63 Q50 80 62 63 Z" fill={FACE_INK} stroke={FACE_INK} strokeWidth="2.5" strokeLinejoin="round" />
  if (mood === 'lee') return <path d="M44 68 Q50 71 56 68" stroke={FACE_INK} strokeWidth="3.5" strokeLinecap="round" fill="none" />
  return <path d="M41 66 Q50 76 59 66" stroke={FACE_INK} strokeWidth="3.5" strokeLinecap="round" fill="none" />
}

export default function Estoky({ size = 64, mood = 'hola', animated = true, className = '', title = 'Estoky' }) {
  const motion = animated ? (mood === 'lee' ? 'estoky-read' : mood === 'feliz' ? 'estoky-hop' : 'estoky-idle') : ''
  return (
    <svg viewBox="20 14 146 164" width={size} height={(size * 164) / 146} role="img" aria-label={title}
      className={`shrink-0 overflow-visible ${className}`}>
      <title>{title}</title>
      <ellipse cx="94" cy="166" rx="62" ry="8" fill="#000" opacity=".10" />
      <g className={motion} style={{ transformOrigin: '94px 162px', transformBox: 'view-box' }}>
        <g stroke={INK} strokeWidth="3" strokeLinejoin="round">
          <polygon points="36,62 76,84 76,162 36,140" fill="#C68848" />
          <polygon points="76,84 148,54 148,132 76,162" fill="#DCA265" />
          <polygon points="36,62 76,84 148,54 108,32" fill="#E8B77F" />
        </g>
        <polygon points="51.6,70.6 60.4,75.4 132.4,45.4 123.6,40.6" fill="#F3D7A6" opacity=".9" />
        <polygon points="51.6,70.6 60.4,75.4 60.4,101 51.6,96.2" fill="#E9C48E" opacity=".9" />
        <path d="M36 62 L76 84 L148 54" stroke={INK} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <g transform="matrix(0.40,0.22,0,0.78,36,62)">
          <rect x="22" y="48" width="56" height="34" rx="7" fill="#2563EB" />
          <path d="M42 56 h17 M42 65 h13 M42 74 h17 M42 56 v18" stroke="#fff" strokeWidth="5.5" strokeLinecap="round" fill="none" />
        </g>
        <g transform="matrix(0.72,-0.30,0,0.78,76,84)">
          <ellipse cx="20" cy="60" rx="7" ry="4" fill="#F0806A" opacity=".45" />
          <ellipse cx="82" cy="60" rx="7" ry="4" fill="#F0806A" opacity=".45" />
          <Eyes mood={mood} />
          <Mouth mood={mood} />
        </g>
      </g>
    </svg>
  )
}
