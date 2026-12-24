// Permiso del micrófono para hablarle a Estoky (Frank, 24-dic-2026, desde su iPhone). Lógica pura, se prueba con node.
// La web NO puede concederse el permiso: lo da el navegador. Lo que sí hacemos es avisar antes con un modal nuestro
// y, si está bloqueado, enseñar los pasos del equipo de la persona.

/** 'ios' | 'android' | 'desktop', a partir del user agent (los iPad modernos se presentan como Mac con pantalla táctil). */
export function micDevice(userAgent = '', maxTouchPoints = 0) {
  const ua = String(userAgent)
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && maxTouchPoints > 1)) return 'ios'
  if (/Android/i.test(ua)) return 'android'
  return 'desktop'
}

/**
 * Pasos para permitir el micrófono, en español (llave de i18n). `reason`: 'blocked' (permiso negado al sitio) o
 * 'service' (el reconocimiento de voz del equipo está apagado: en iPhone, el Dictado).
 */
export function micSteps(device, reason = 'blocked') {
  if (device === 'ios') {
    return [
      ...(reason === 'service' ? ['Abre Ajustes del iPhone › General › Teclado y enciende «Activar dictado».'] : []),
      'En Safari, toca el botón de la barra de direcciones (el de «aA» o el de la página) y entra en «Configuración del sitio web».',
      'En «Micrófono» elige «Permitir».',
      'Si no aparece: Ajustes del iPhone › Apps › Safari › Micrófono › «Permitir» (o «Preguntar»).',
      ...(reason === 'service' ? [] : ['Si sigue sin oírte: Ajustes del iPhone › General › Teclado › «Activar dictado».']),
      'Vuelve aquí y toca «Probar de nuevo».',
    ]
  }
  if (device === 'android') {
    return [
      'Toca el candado (o el icono de ajustes) a la izquierda de la dirección de la página.',
      'Entra en «Permisos» y pon «Micrófono» en «Permitir».',
      'Si no aparece: Ajustes del teléfono › Apps › Chrome › Permisos › Micrófono › «Permitir».',
      'Vuelve aquí y toca «Probar de nuevo».',
    ]
  }
  return [
    'Haz clic en el candado (o el icono de ajustes) a la izquierda de la dirección de la página.',
    'Pon «Micrófono» en «Permitir».',
    'Comprueba que tu equipo tiene un micrófono conectado y encendido.',
    'Vuelve aquí y haz clic en «Probar de nuevo».',
  ]
}

/** Qué hacer con un error del reconocimiento de voz: abrir la ayuda ('blocked' | 'service' | 'unsupported'), avisar ('silence') o nada. */
export function micErrorKind(error) {
  if (error === 'not-allowed') return 'blocked'
  if (error === 'service-not-allowed') return 'service'
  if (error === 'audio-capture') return 'blocked'
  if (error === 'no-speech') return 'silence'
  // 'network': el navegador tiene la función pero no el servicio que convierte la voz (Brave, Opera, Vivaldi…).
  if (error === 'network' || error === 'language-not-supported') return 'unsupported'
  return null
}

/** Pulsación del micrófono: menos de esto es un toque (enciende o apaga); más, «mantener pulsado» (al soltar, envía). */
export const HOLD_MS = 450
export const isHold = (downAt, upAt) => upAt - downAt >= HOLD_MS

/**
 * Qué modal abrir ante un fallo del micrófono. En Brave (Frank, 24-dic-2026) el permiso no es el problema: trae
 * apagado el servicio que convierte la voz en texto, así que cualquier fallo ahí es «este navegador no puede oírte».
 */
export function micModalFor(errorKind, isBrave) {
  if (!['blocked', 'service', 'unsupported'].includes(errorKind)) return null
  return isBrave ? 'unsupported' : errorKind
}
