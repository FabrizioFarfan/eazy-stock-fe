# Changelog — Eazy Stock (app web)

Versionado semántico desde el 3-oct-2026 (regla de Frank: cada tanda desplegada sube la versión y la app la muestra).


## 1.71.2 — 2026-12-29 (cinta de características más grande y carrusel de negocios al revés)

- Inicio: la cinta de características se lee mejor (letra de 20 px en PC y 16 px en el celular, antes 12 px; iconos y pastillas más grandes) y pasa algo más despacio.
- Inicio: el carrusel de negocios de debajo se mueve hacia la derecha, en sentido contrario a la cinta.

## 1.71.1 — 2026-12-29 (Estoky también en «Para quién» y en las páginas por rubro)

- /para-quien enseña la sección «Él es Estoky» y lo nombra en su descripción para buscadores (ES, EN e IT).
- /sistema-para/ferreterias, bodegas, farmacias y minimarkets: bloque «Y además, Estoky trabaja contigo» con tres usos propios de cada rubro (factura con una foto, preguntas del negocio, Excel para el contador, inventario desde fotos, venta preparada), y Estoky y la recepción con foto en «También tienes».

## 1.71.0 — 2026-12-29 (lo nuevo, en los planes y en la landing)

- Planes (/planes, Inicio y Ajustes › Tu plan): Estoky, la recepción con foto de la factura, «Para mi contador» y la carga de inventario con fotos salen en Basic y Pro con sus cupos reales (los de EstokyChatPolicy y PhotoLoadPolicy de la API); filas nuevas en la tabla comparativa, nota «Nuevo» sobre las tarjetas y dos preguntas sobre la IA.
- Landing: sección «Él es Estoky» en el Inicio y en /funciones (maqueta del chat y de la factura leída), grupo «Con IA» en «Todas las funciones», y «Para etiquetar», vencimiento al recibir, stock con factura y corregir una venta en sus grupos. Menú, cinta, portada, preguntas y textos para buscadores al día. ES, EN e IT.

## 1.70.0 — 2026-12-24 (Estoky: ganancia, mejor día, comparar, vencimientos)

- Estoky ya contesta en qué producto se gana más, mejor día y hora, cómo va contra el período anterior y las preguntas de fechas de vencimiento (API 1.52.0). Ejemplos nuevos en el chat y paso «Fechas de vencimiento» en su tutorial.

## 1.69.0 — 2026-12-24 (Estoky contesta preguntas del negocio)

- El chat con Estoky ya contesta «¿cuál es mi mejor producto?», «¿cuánto vendí hoy?», «¿qué no se mueve?», «¿quién es mi mejor cliente?», «¿quién me debe?», «¿qué vendedor vende más?»… (API 1.51.0). Botón «Ver más en Reportes» bajo esas respuestas.
- Ejemplos nuevos al abrir el chat y un paso nuevo en su tutorial. El chat manda la fecha del usuario para que «hoy» sea su hoy.

## 1.68.1 — 2026-12-24 (micrófono de Estoky en Brave)

- En **Brave** el micrófono no puede funcionar (trae apagado el servicio de voz a texto): ahora lo dice claro y recomienda Chrome, Edge o Safari, en vez de enseñar pasos de permisos que ahí no arreglan nada.

## 1.68.0 — 2026-12-24 (micrófono de Estoky: se cortaba solo; permiso explicado; mantener pulsado)

- **Arreglo: el micrófono se apagaba solo al instante** («un clic y se deja»). El chat cortaba la escucha cada vez que la barra de arriba se redibujaba. Ya solo se corta al cerrar el chat.
- **Mantener pulsado**: además del toque (un toque enciende, otro envía), se puede mantener pulsado mientras se habla y soltar para enviar.
- **Permiso del micrófono con modales propios**: la primera vez, un aviso antes de que pregunte el navegador («toca Permitir»). Si el permiso está bloqueado, un modal con los pasos según el equipo (iPhone, Android o PC) y «Probar de nuevo»; en iPhone avisa también si el Dictado está apagado. Si el navegador no tiene servicio de voz (Brave, Opera, Firefox), lo dice y recomienda Chrome, Edge o Safari.
- Si la escucha termina sin oír nada, lo dice en vez de apagarse callada.

## 1.67.0 — 2026-12-24 (panel de plataforma: quién puso tarjeta y cómo paga)

- **Panel Boss**: cada tarjeta de negocio enseña su plan y estado, si la cuenta tiene tarjeta («Con tarjeta», «Tarjeta guardada», «Paga a mano» o «Sin tarjeta»), el período elegido (mes a mes, cada 3 meses, cada 6 meses, una vez al año), el próximo cobro o hasta cuándo está pagado, y el precio especial si lo tiene.
- **Suscripciones**: la misma línea en cada cuenta, contadores «Con tarjeta» y «Sin tarjeta» arriba (de las cuentas en prueba, activas o con pago vencido) y un filtro por forma de pago.

## 1.66.0 — 2026-12-24 (falta tu tarjeta en el Dashboard; mensaje de voz a Estoky)

- **Dashboard del dueño: «Aún no has puesto tu tarjeta»**. Con el plan activo o en prueba y sin forma de pago guardada (ni pago a mano registrado), el dueño lo ve arriba del todo, con el botón «Poner mi tarjeta» que lleva a Ajustes › Mi plan. Desaparece solo al poner la forma de pago. Los vendedores no lo ven.
- **Mensaje de voz a Estoky**: tocas el micrófono, hablas y al terminar se envía solo; lo que se oye se va escribiendo. Tocar de nuevo termina y envía; la X lo descarta. Avisa si falta el permiso del micrófono. (Usa el reconocimiento de voz del navegador: Chrome, Edge, Safari.)

## 1.65.0 — 2026-12-24 (Estoky: tutorial, ventas y compras preparadas)

- **Botón «Tutorial» dentro del chat** y su tutorial de 8 pasos (qué es, qué se le puede pedir, que nada se registra sin confirmar). Sale solo la primera vez que alguien abre el chat y queda también en Ajustes › Ayuda.
- **Venta preparada**: «véndeme 3 F1523 y un martillo» → tarjeta con los renglones y «Abrir la venta para cobrar», que pasa a Nueva venta con todo en el carrito (sin tocar lo que ya había).
- **Compra preparada**: «llegaron 20 focos a 3.50» → «Abrir la recepción para registrar» abre la recepción de mercadería con productos, cantidades y costo; el proveedor es el que se dijo o, si todos los productos comparten uno, ése.
- Las listas de «en cero» y «se está acabando» traen un enlace a la lista completa en Stock.

## 1.64.0 — 2026-12-24 (chat con Estoky)

- **«Pregúntale a Estoky»** en la barra de arriba (dueño y vendedores): se abre un panel a la derecha (pantalla completa en el celular) para preguntar por el stock con el código o el nombre del producto, o qué se está acabando. Contesta en texto y enseña los productos con su stock. Se puede dictar con el micrófono donde el navegador lo permite. Muestra cuántas preguntas quedan hoy. Sólo consulta: no cambia nada.

## 1.63.1 — 2026-12-24 (el final de la página en el celular)

- **En el celular no se llegaba al final de la página**: la app medía la pantalla contando la barra de direcciones del navegador, así que el último trozo quedaba fuera. Ahora mide lo que de verdad se ve.
- **Los botones del pie ya no tapan la última línea** en «Leer la factura con una foto», «Para mi contador» y «Carga tu inventario con fotos»: van pegados al fondo de la zona que se desplaza en vez de fijos sobre la pantalla (en el celular ocupan dos renglones y el hueco reservado no alcanzaba).

## 1.63.0 — 2026-12-24 (recepción con foto de la factura, 2.ª tanda)

- **El impuesto en los costos**: la factura electrónica trae el valor unitario sin IGV, pero el dueño paga el total; con el costo sin impuesto la ganancia de cada producto salía inflada. Cuando los renglones cuadran con la base, los costos se llevan solos al precio pagado (+18 % en Perú, el porcentaje sale de la propia factura) y debajo de cada costo queda «En la factura: …». Un botón lo deshace («Dejarlos sin impuesto») o lo vuelve a aplicar, y la elección se recuerda en ese navegador para las siguientes facturas.
- **PDF de hasta 5 MB** al leer la factura (antes 850 KB).
- **«Para mi contador» acepta PDF** además de fotos («Elegir fotos o PDF»).
- **«Lo que Estoky ya aprendió»**: pantalla para ver, proveedor por proveedor, cómo llama cada uno a tus productos y **olvidar** lo que aprendió mal. Se abre desde «Leer la factura con una foto» y desde la ficha de cada proveedor («Cómo llama a tus productos»).

## 1.62.0 — 2026-12-23 (nota 306, parte B: recepción con foto de la factura)

- **«Leer la factura con una foto»** dentro de «Nueva recepción» (dueño, y sólo si la lectura está disponible). Hasta **5 fotos por factura**, o el **PDF de la factura electrónica** (hasta 850 KB). Mismo cupo y contador que las demás lecturas de recepción.
- **Cabecera leída**: proveedor, RUC, serie y número, fecha, base, impuesto y total. El proveedor se reconoce por su RUC o por su nombre; si no existe, «Crearlo como proveedor nuevo» lo crea ya con su RUC.
- **Tres estados a la vista en cada renglón**: «Seguro» (verde; dice si fue por su código, por el nombre o porque así lo llamó antes ese proveedor), «Revisa» (amarillo: 2–3 parecidos para elegir) y «No lo tengo» (se crea ahí mismo con lo leído, o se busca a mano). Contadores arriba.
- **Aprende**: al registrar la recepción se guarda cómo llamó ese proveedor a cada producto que quedó (también el que se corrigió con «Cambiar»). La siguiente factura del mismo proveedor empareja sola.
- **El cuadre**: compara la suma de los renglones con el total de la factura, en la revisión y en la recepción: «Cuadra con la factura», «Cuadra sin el impuesto: los costos van sin los S/ X de impuesto» o «A la factura le faltan S/ 12.40: revisa si se leyó un renglón de menos».
- **«Guardar también en Para mi contador»** al registrar: la factura queda en los comprobantes del mes con esos mismos datos, sin duplicarse si ya estaba.
- Una factura (serie F o E) con RUC llega con «Esta compra vino con factura» marcada.
- Probado con lectura real: factura de 30 renglones, la misma torcida, su PDF, una de dos hojas (45 renglones) y dos facturas seguidas del mismo proveedor; es/en/it, 1440 y 390 px.

## 1.61.0 — 2026-12-23 (nota 306, parte A: «Para etiquetar», la hoja de la recepción sin costos)

- **«Para etiquetar»** en cada recepción (al terminar de registrarla, en el aviso de «Recepción registrada», y en su detalle). Saca toda la recepción, una fila por producto: nombre · código · cuántas llegaron («2 unidades») · precio de venta. **Nada de costos, márgenes, proveedor ni total de la factura** (la API 1.46.0 ni los manda).
- **Lista para el trabajador**: PDF de una hoja con esa tabla y una casilla por producto para ir marcando; encabezado «Recepción #…» y fecha, sin proveedor ni importes. «Enviar por WhatsApp»: en el teléfono viaja el PDF por la hoja de compartir; en la PC se descarga y se abre WhatsApp con la lista ya escrita.
- **Imprimir las etiquetas de esta recepción**: nombre, código y precio de venta, tantas como unidades llegaron de cada producto, todas de un tirón, con la cantidad editable por producto y tres tamaños (5, 3 o 2 por fila en A4). Hasta ahora Eazy Stock no imprimía etiquetas: es nuevo.
- **Formas de venta**: si el producto se vende por unidad, ciento o caja, la hoja muestra el precio de la unidad en que llegó y deja elegir cuál imprimir («S/ 12.00 por ciento»; de 300 clavos salen 3 etiquetas de ciento).
- **Permiso nuevo en Empleados: «Etiquetar recepciones»** (apagado de serie). Con él, el vendedor tiene en el menú **«Por etiquetar»** (`/etiquetar`): las recepciones de los últimos 45 días, sin proveedor ni importes; abre una, imprime y toca «Marcar como etiquetada». Sin el permiso no ve nada de esto.
- El dueño ve en cada recepción si ya está etiquetada y por quién (chip «Etiquetada» en la lista y línea en el detalle).
- En español, inglés e italiano. `src/utils/receiptLabels.test.mjs` (6).

## 1.60.0 — 2026-12-23 (William: en la recepción elegí un producto que no era)

- **Nueva recepción › «Cambiar»** en cada producto ya puesto: abre un buscador en la misma línea («¿No era este?») y el producto correcto entra en lugar del equivocado, en su sitio. Se quedan la cantidad y el vencimiento tecleados; el costo pasa a ser el del producto correcto y el cursor cae en la cantidad para corregirla. Vale buscar por nombre o código, pasar el lector de barras, o «Es un producto nuevo: crearlo» (el creado entra en esa línea). Si el producto correcto ya estaba en la recepción, no se duplica: avisa y lo enseña.
- **«Quitar»** ahora se lee: el icono gris de la papelera pasa a botón con su palabra, al lado de «Cambiar».
- También en «Anotar lo que llegó» (la entrada simple del vendedor). Solo web; no toca la API.
- En el móvil el nombre del producto de la línea ya no se corta: baja a dos renglones.
- En español, inglés e italiano. Probado en Chromium contra la API local, escritorio 1440 y móvil 390 px: 15 comprobaciones cada uno, sin errores de JavaScript ni desborde horizontal.

## 1.59.0 — 2026-12-23 (notas 300 y 301: «Para mi contador», fotos de facturas → Excel)

- **Sección nueva «Para mi contador»** (menú del dueño, `/comprobantes`). Tres pasos siempre a la vista: **1 Toma las fotos · 2 Revisa · 3 Descarga**, y un botón principal por pantalla.
- **Fotos** (`/comprobantes/fotos`): hasta 10 fotos de facturas, boletas y notas de crédito, o de la hoja del cuaderno donde se anotan; se pueden mezclar. Mismo recorrido que «Cargar con fotos» (Estoky leyendo, la lectura se retoma si se cierra la pantalla).
- **Revisión**: tabla editable, una fila por comprobante, con su foto al lado (en el móvil, una tarjeta por comprobante y la foto a un toque). En amarillo lo vacío y lo que Estoky leyó con dudas. Avisos en claro: «La base más el IGV no da el total», «El RUC no tiene 11 dígitos», «Revisa la fecha», «Está repetido en esta lista», «Ya lo tenías guardado». Nada se completa solo y nada se guarda sin confirmar.
- **Columna vacía en todos**: antes de guardar pregunta «En estas fotos no encontré «Forma de pago». ¿Qué hacemos?» → «Quitarla de mi Excel» / «Dejarla vacía» / «La lleno yo». **Dato nuevo**: «Vi este dato en tus facturas: «Guía de remisión». ¿Lo quieres como columna?», una sola vez.
- **«Tu Excel»**, el rompecabezas: cada columna es una pieza que se arrastra (ratón o dedo) o se mueve con flechas, se enciende o se apaga y se renombra; piezas extra (moneda, tipo de cambio, otros cargos, forma de pago, observaciones) y columnas propias con texto fijo o vacías; vista previa en vivo con tres filas de ejemplo; una configuración para compras y otra para ventas. Arranca con la plantilla genérica: Fecha · Tipo · Serie y número · RUC · Proveedor o cliente · Base · IGV · Total.
- **El mes**: comprobantes de compra guardados (corregir o quitar), ventas registradas en Eazy Stock y ventas anotadas a mano; «Descargar todo el mes» (un archivo con dos hojas, Compras y Ventas), «Solo las compras» y «Descargar ventas del mes». La nota de crédito resta.
- **«Enviar a mi contador»**: en el teléfono comparte el archivo (WhatsApp, correo…); en la PC lo descarga y abre el chat o el correo del contador. El contacto se pide la primera vez y queda guardado.
- En español, inglés e italiano. Probado en Chromium contra la API local: escritorio 1440 y móvil 390 px, 31 comprobaciones cada uno, sin errores de JavaScript ni desborde horizontal. `src/utils/vouchers.test.mjs` (11).

## 1.58.1 — 2026-12-21 (Frank: en modo oscuro, fondo blanco con letra blanca)

- **Modo oscuro**: la barra fija de abajo de «Cargar con fotos» y de «Recibir mercadería con fotos» («Descartar», «Siguiente: ¿cuántos tienes?»…) y el botón de quitar una foto salían BLANCOS con la letra clara. Causa: `bg-white/95` y `bg-white/90` son otra clase que `bg-white` y no tenían su línea `html.dark` en `index.css`. Se mapean de una vez todas las opacidades altas del blanco (/50 a /95) y `hover:bg-violet-200`.
- **Para que no vuelva a pasar**: test nuevo `src/utils/darkMode.test.mjs` (entra en `npm test`): falla si en la app se usa un fondo claro de Tailwind (blanco, tonos 50/100/200, con o sin opacidad, también en hover) que no tenga su color en modo oscuro.
- **Cargar con fotos**: «Mira cómo funciona» (el vídeo de 40 s) también en la cabecera cuando no se está en la presentación; antes, al volver con una lista a medio revisar, el botón no aparecía.
- Probado en Chromium en modo oscuro contra una API simulada (escritorio y 390 px), con auditoría de contraste: 0 textos por debajo de 3:1.

## 1.58.0 — 2026-12-21 (Fabrizio: las fotos son para cuando el negocio es nuevo; después, 10 fotos al mes)

- **Productos › Cargar con fotos** (API 1.44.0): el primer mes el aviso dice «Aprovecha ahora que tu negocio es nuevo»: hasta 10 cargas al día para montar todo el inventario y, después, 10 fotos al mes. Pasado el primer mes: «Para los productos nuevos que te lleguen», «Te quedan N fotos este mes», y no deja elegir más fotos de las que quedan. Si se acaban: «Ya usaste tus fotos de este mes» (vuelven a los 30 días de usarlas). Fuera «Hazlo bien, es una sola vez» y el enlace a subir de plan (el límite es el mismo en todos los planes). Textos en es/en/it.
- **Paso nuevo «¿Cuántos tienes?»** (Fabrizio, 21-dic): en la foto va uno de muestra de cada producto, así que la IA no puede contar. Tras revisar la lista (nombre, categoría, precio), «Siguiente: ¿cuántos tienes?» pregunta producto por producto: foto, nombre, cantidad grande con − / +, la unidad en palabras y el precio (opcional). Enter pasa al siguiente; en el último, «Crear N productos». La columna «Stock inicial» sale de la lista. Si solo hay precios por actualizar, se confirma directo como antes.
- Tutorial con la fórmula: «Pon uno de cada producto» (un taladro, un martillo, un kit de clavos…, unos 30 por foto), «La IA reconoce tus productos», «Te pregunta cuántos tienes». Consejos: separados y sin taparse, buena luz, que se lean etiquetas y medidas.
- **Tu cuaderno u hoja** (Fabrizio, 21-dic): el tutorial ofrece dos fórmulas: la hoja o el cuaderno por bloques de proveedor («La IA lo lee mejor», con el ejemplo del formato y «Descargar la hoja para imprimir» → `/hoja-inventario.pdf`, generada con `node scripts/hoja-inventario.mjs`), o uno de cada producto en la mesa. En la revisión cada fila lleva su proveedor (el que ya existe, «Nuevo: …» con lo escrito, o «El de toda la carga»); el proveedor general solo se exige si alguna fila no tiene. «¿Cuántos tienes?» enseña el proveedor y pregunta también «¿Cuánto te cuesta?» (opcional). Probado en el navegador contra la API local: 6 productos de dos bloques, proveedor emparejado, proveedor nuevo creado y el general para el que no tenía.
- **Estoky, la IA de Eazy Stock** (Fabrizio, 21-dic): la caja del logo, viva (cartón isométrico, cinta, sello azul con la E de Eazy y cara). `components/ui/Estoky.jsx` con tres caras (`hola`, `lee`, `feliz`), parpadeo y movimiento en CSS (`index.css`, sin animación con «reducir movimiento»). Se presenta en «Carga tu inventario con fotos» («Hola, soy Estoky»), lee mientras se procesan las fotos («Estoky está leyendo…»), salta de contento en «Listo» y firma la cabecera («Con Estoky, la IA de Eazy Stock») también en «Recibir mercadería con fotos». Los textos de las fotos dicen Estoky en vez de «la IA»; los planes y la landing no se tocan (el plan sigue llamándose AI).
- **Tutorial en vídeo** (Fabrizio, 21-dic): «▶ Mira cómo funciona · 40 s» en la tarjeta de Estoky abre el reel «Tu cuaderno ya es tu inventario» (`public/tutoriales/tu-cuaderno.mp4`, 7 MB, con portada `tu-cuaderno.jpg`) en grande, con sonido; se cierra con la X, tocando fuera o con Esc. El vídeo solo se descarga al abrirlo. La app lo abre desde la misma URL.

## 1.57.0 — 2026-12-20 (Fabrizio: en la prueba gratis, la carga con fotos ya no es una sola vez)

- **Productos › Cargar con fotos**: en la prueba gratis y en Pro hay hasta 10 cargas al día (API 1.43.0). El aviso «Hazlo bien, es una sola vez» solo sale cuando de verdad es una sola (Basic, o la prueba ya terminada); con cargas por día dice «Para que la lectura salga bien» y «Puedes hacer varias cargas, una zona de tu negocio por carga».
- El aviso de «ya usaste tu carga gratis» dice «hasta 10 cargas al día» con Pro (decía 3). Textos en es/en/it.

## 1.56.2 — 2026-12-12 (Frank: elegir plan tocando la tarjeta)

- **Ajustes › Tu plan**: toda la tarjeta del plan lo elige, no solo el botón «Elegir Basic / Elegir Pro» de abajo.

## 1.56.1 — 2026-12-12 (Frank: contacto nuevo)

- **WhatsApp y correo de contacto nuevos en toda la web**: WhatsApp **+39 350 588 6661** y **eazylifehq@gmail.com** (antes +49 155 11384643 y kontakt.eazylife@gmail.com). Cambia en «Cómo activar tu plan», la landing, Preguntas, Bienvenida, importar productos, eliminar cuenta, el Impressum/Datenschutz y el JSON-LD de `index.html`.

## 1.56.0 — 2026-12-11 (William/Frank: «Con factura» en Excel)

- **Stock › Con factura › «Excel»**: descargar el listado (solo los que tienen factura, o todos los productos para rellenar) y, el dueño, subir el Excel con la columna «Con factura» rellenada. Antes de guardar se ve qué cambia, qué queda igual y qué filas tienen problema; nada se guarda hasta confirmar. Requiere API 1.42.0.
- **Exportar productos**: columna nueva «Stock con factura».

## 1.55.0 — 2026-12-11 (Frank: precio especial, aviso del menú, «Con factura» desde un parámetro y para varios, sin Sí/No en la venta, modo oscuro)

- **Cuenta con precio especial: solo ve su plan.** En Ajustes › Tu plan, una cuenta con precio especial (William, Pro) ya no ve los otros planes: solo el suyo, con su precio y el de lista tachado, y una línea que lo explica.
- **Fuera el aviso del menú** «Elige cómo pagar y ahorra hasta 20 %» (era demasiado). La línea de estado de Tu plan sigue.
- **Stock › Con factura › «Cargar desde un parámetro Sí/No»** (solo el dueño, API 1.41.0): si el negocio ya marcaba qué productos tienen factura en un parámetro suyo (William: «FAC»), se elige el parámetro, se ve cuántos productos y unidades entrarían y, al confirmar, cada producto con «Sí», con stock y sin nada con factura queda con todo su stock de hoy con factura. Los que ya tenían algo no se tocan. es/en/it.
- **Stock › Con factura › «Poner factura a varios»** (solo el dueño): la lista pasa a «Todos los productos» y en cada fila se escribe cuánto tiene con factura (o «Todo» = su stock; también «Todo el stock a los N de esta página»). Lo escrito se conserva al buscar, filtrar o cambiar de página, y «Guardar N cambios» lo guarda todo junto (cada uno queda en el kardex). Para el que ya tenía muchos productos y recupera las facturas de una parte.
- **El Sí/No «de cada venta» ya no sale al vender** (ni su filtro en Ventas, ni la casilla «Se marca en cada venta» al crear un parámetro, ni su ayuda): la factura por venta la lleva ahora «Facturar esta venta». Los parámetros siguen en el producto y en la recepción. Es un interruptor (`SALE_MARKS_ENABLED` en `utils/saleMarks.js`); lo ya marcado se conserva.
- **Modo oscuro**: la cabecera de «Con factura», la fila elegida y el recuadro «Facturar esta venta» de Nueva venta usaban un fondo celeste con opacidad que no tenía versión oscura (quedaba claro con letra clara). Arreglado, y de paso otros tres fondos del mismo tipo (lotes en Nueva venta, corregir venta, recepción).

## 1.54.0 — 2026-12-11 (nota 276: PRECIOS NUEVOS DE LISTA)

- **Precios nuevos de Basic y Pro** en los cuatro períodos, en toda la web (franja de precios del Inicio, /planes, registro, comparativa y datos para buscadores). Soles: Basic 29.90 · 80.90 · 152.90 · 286.90; Pro 63.90 · 172.90 · 325.90 · 613.90. Dólares: Basic 8.90 · 23.90 · 45.90 · 85.90; Pro 18.90 · 50.90 · 96.90 · 181.90. «Ahorras…» y «equivale a… al mes» se calculan con estos importes. El plan AI no cambia.
- Dentro del panel («Tu plan», aviso del menú, Boss) los importes vienen de la API 1.40.0. Una cuenta con precio especial sigue pagando lo mismo: solo cambia el precio tachado.

## 1.53.0 — 2026-12-10 (William, nota 274: PAGAR POR PERÍODO CON DESCUENTO, QUE SE ENTIENDA SOLO)

- **Cuatro formas de pagar, todas a la vista** (ya no hay interruptor ni pestañas): tarjetas grandes «Mes a mes», «Cada 3 meses» (−10 %), **«Cada 6 meses» (−15 %, nueva)** y «Una vez al año» (−20 %). Cada una dice lo que se paga HOY en grande, «equivale a S/ … al mes», el ahorro en dinero («Ahorras S/ … al año») y cuándo vuelve a cobrarse, con la fecha entera. La anual lleva «La que más ahorra». Se toca y queda elegida. En el celular van una debajo de otra.
- **El precio que se ve es el que se cobra.** Los importes de Ajustes › Tu plan vienen del API (`GET /billing/options`) con el precio especial o el cupón ya aplicados: el de lista sale tachado con «Tu precio especial», y el botón dice el importe exacto, siempre con céntimos («Pagar S/ 191.00 · una vez al año»). Las tarjetas de planes y «Precio al mes» también enseñan lo que paga esa cuenta.
- **Precio especial en un solo plan**: si elige otro plan, un aviso lo dice antes de cambiar («Tu precio especial vale solo en el plan Pro. En el plan Basic pagarías el precio normal…»).
- **Línea de estado** arriba de Tu plan, en simple («Estás en el plan Pro. Aún no has puesto tu forma de pago»), con el botón «Elegir cómo pagar» o «Cambiar cómo pagas».
- **Resumen de una pantalla antes de Stripe**: plan, cómo pagas, cada cobro, cuánto hoy y el siguiente cobro, y «puedes cambiar o cancelar cuando quieras». Recién al confirmar se va a Stripe.
- **Al volver de Stripe**: «Listo, pago recibido: S/ …» con el botón «Ver tu recibo» y el siguiente cobro; si el pago no se completó, el motivo en simple y «Intentar de nuevo». Mientras Stripe confirma, la pantalla se actualiza sola.
- **«Cambiar cómo pagas»**: quien ya paga con tarjeta ve, antes de confirmar, cuánto se cobra hoy y cuánto se descuenta de lo ya pagado.
- **Aviso discreto en el menú del dueño** mientras no tiene forma de pago: «Elige cómo pagar y ahorra hasta 20 %». Desaparece al pagar. Sin ventanas emergentes.
- **/planes**: las tarjetas de planes sin interruptor y, debajo, «Cuatro formas de pagar» con las cuatro tarjetas de cada plan a precio de lista. La pregunta «¿Cómo se paga?» explica las cuatro formas. El registro no enseña precios, así que no cambia.
- **Super admin › Suscripciones**: campo «Precio especial» (plan + un importe por cada forma de pago).
- Español, inglés e italiano. 7 tests nuevos (`billingPeriods`), 309 en total.

## 1.52.0 — 2026-12-09 (William: STOCK CON FACTURA, saber qué se puede facturar)

- **Stock › pestaña «Con factura»**: la planilla de los productos que se compraron con factura y cuánto queda de cada uno. Buscador, proveedor, categoría y orden; columnas «Con factura», «Stock» y «Se puede facturar» (lo menor de los dos); aviso cuando hay más con factura que en stock. «Solo con factura» / «Todos los productos» (para la carga inicial). En el celular, tarjetas.
  - Se marcan productos y **«Facturar seleccionados»** abre Nueva venta con ellos y la venta ya marcada para facturar.
  - **«Movimientos»**: el kardex del stock con factura de cada producto (qué, cuándo, quién, documento y cuánto queda).
  - **«Ajustar»** (solo el dueño): fija cuántas tiene con factura; para lo que ya había en la tienda.
- **Registrar recepción** (también la entrada simple del vendedor): casilla **«Esta compra vino con factura»**; recuerda la última elección. En el detalle de la recepción, el dueño la marca o desmarca después; burbuja «Con factura» en la lista y el detalle.
- **Nueva venta**: **«Facturar esta venta»** con el número de factura (opcional). Cada línea dice cuánto hay con factura y, si de algún producto no alcanza, se lista y no deja cobrar.
- **Detalle de venta**: «Facturar esta venta» para una venta ya hecha, cambiar el número o «Quitar la factura». **Ventas**: burbuja «Factura» y filtro «Con factura».
- Ayudas de Stock y Nueva venta; diccionario `i18n/dict/invoiceStock.js` (en/it); `utils/invoiceStock.js` con 6 tests (302 en total). API 1.38.0.

## 1.51.0 — 2026-12-09 (William, nota 273: «Vence» al registrar una recepción)

- Cada línea de la recepción lleva su fecha de vencimiento (o «no vence»), con lo que el producto ya tenía como punto de partida; se puede poner o cambiar después desde el detalle de la recepción. API 1.37.0. (Entrada añadida el mismo día junto con la 1.52.0: se había quedado sin anotar.)

## 1.50.0 — 2026-12-02 (importar: stock mínimo, unidad y categoría; qué hacer si la lista está en PDF)

- **Importar productos › Mapear columnas**: tres campos nuevos, «Stock mínimo», «Unidad» y «Categoría» (o sistema, familia, rubro). Se reconocen solos por el encabezado y en «Revisar» salen debajo del nombre de cada fila. Sirve para listas de almacén (refacciones, repuestos) que no traen precios ni proveedor.
- **Si sueltas un PDF** (o un .xls viejo, una foto…): en vez de un aviso que desaparecía («Formato no soportado») queda una tarjeta que explica qué hacer: subir el Excel original, que no hacen falta precios ni proveedor, y el botón de WhatsApp para que lo carguemos nosotros. El selector de archivos ahora deja elegir el PDF para poder explicarlo.
- Textos en es/en/it (`i18n/dict/imports3.js`).

## 1.49.0 — 2026-12-02 (William: corregir una venta ya hecha)

- **Detalle de venta › «Editar descuento»**: junto a la línea del descuento (o «Poner descuento» si no tenía). Se elige Monto fijo o Porcentaje y el valor, se ve el total nuevo antes de guardar y, si cambia, cómo se arregla la diferencia. No toca el stock. Es el caso de William: puso 0.6 % queriendo S/ 0.60.
- **Detalle de venta › «Corregir venta»**: abre la venta en las mismas pantallas de Nueva venta (`/sales/:id/corregir`): cantidades, precios, quitar o añadir productos, formas de venta y grupos. Los topes de cantidad cuentan lo que hay hoy más lo que la venta ya se llevó. Antes de guardar, un resumen dice qué se quita, qué se añade y qué cambia, «Antes → Ahora» con la diferencia, y pregunta por dónde se devuelve o con qué se cobra (al fiado, cuánto sube o baja la deuda). Una venta de otro día avisa que la caja de ese día ya está cerrada.
- La venta conserva su número y su fecha y queda marcada **«Corregida»** (burbuja en la lista de Ventas y en el detalle) con el **historial de cambios**: quién, cuándo, antes y después.
- **Stock › Movimientos**: tipo nuevo «Corrección de venta», con su signo y su color, y su filtro.
- **Empleados**: permiso nuevo «Corregir sus ventas del día», apagado de serie. El dueño puede siempre; el vendedor, solo sus ventas y solo el mismo día.
- Ayuda de Ventas al día; diccionario `i18n/dict/saleCorrection.js` (en/it); `utils/saleCorrection.js` con 7 tests (289 en total). API 1.35.0.

## 1.48.0 — 2026-12-01 (William: eliminar clientes, con todas las precauciones)

- **Clientes**: «Eliminar cliente» en el ⋯ de cada fila y en la ficha (solo dueño o quien gestiona clientes). El modal pregunta antes a la API qué pasa: sin historial se elimina; con ventas, cotizaciones o pagos se elimina y explica que el historial se conserva; con deuda queda bloqueado y ofrece «Registrar pago», «Ver estado de cuenta» o, solo el dueño, «Perdonar la deuda y eliminar» escribiendo el nombre.
- **Varios a la vez**: casillas en la lista y «Eliminar seleccionados», con el resumen de eliminados, con historial y bloqueados por deuda.
- **«Clientes eliminados»**: papelera de 30 días con «Restaurar» (acceso en Clientes y aviso en la ficha del eliminado).
- Ayuda de Clientes al día; diccionario `i18n/dict/customerDelete.js` (en/it); `utils/customerTrash.js` con tests. API 1.34.0.

## 1.47.0 — 2026-12-01 (William: «Comisión socio», marcar algunas ventas y saber cuánto pagar)

- **Parámetros**: un Sí/No puede ser «Se marca en cada venta» (casilla nueva en el modal; la tarjeta lo dice con «🧾 En cada venta»). Lo que tenga el producto pasa a ser solo lo que sale marcado de serie.
- **Nueva venta**: cada línea del carrito trae su interruptor («Comisión socio: Sí/No»), que sale como lo tenga el producto y se cambia en esa línea sin tocar el producto. Viaja en `items[].marks` (API 1.33.0).
- **Ventas**: filtro «Solo «…: Sí»» y tarjeta con lo cobrado por las líneas marcadas en las fechas elegidas (con su parte del descuento al total y sin lo devuelto), cuántas ventas y líneas, y el desglose por producto.
- **Detalle de la venta**: cada línea enseña sus marcas y se pueden encender o apagar después de vender (el dueño en cualquier venta; el vendedor en las suyas).
- Ayudas de Parámetros y Ventas al día; `utils/saleMarks.js` con 5 tests.

## 1.46.1 — 2026-11-26 (William: al armar el pedido con lo vendido en unas fechas le salían los de stock bajo)

- **Stock › Movimientos › Ventas › «Armar pedido»** abre siempre con lo vendido en las fechas elegidas y nada más. Antes, si había un pedido a medias de ese proveedor hecho desde Stock bajo (basta abrirlo y cerrarlo sin enviar), ese pedido volvía a salir en lugar de lo vendido, con el título de las fechas encima.
- Causa: el borrador del pedido se guardaba solo por proveedor. Ahora cada borrador recuerda de dónde salió (Stock bajo, Resurtido o Ventas) y, en los dos últimos, las fechas: solo vuelve en ese mismo sitio y con esas mismas fechas. Con otras fechas se empieza de lo vendido en ellas.
- Stock bajo sigue siendo opcional dentro del pedido: el botón «Solo los que están bajo el mínimo» y el buscador para agregar productos.
- Lógica en `utils/orderDraft.js` (con tests). 272 tests.

## 1.46.0 — 2026-11-22 (Frank: «Recibir mercadería con fotos»)

- **Stock › Recibir con fotos** (`/stock/recepcion-fotos`, sólo el dueño y sólo si el servidor tiene la IA configurada): llegó mercadería y, en vez de teclear la factura, se le saca una foto. Vale la factura, la guía, la nota de pedido o la hoja del cuaderno escrita a mano; hasta 6 fotos por documento.
- La IA copia cada línea y reconoce los productos que ya existen. En la revisión, por línea: «es este producto» (con «Cambiar»), «¿cuál de tus productos es?» cuando hay varios parecidos, «es un producto nuevo» (nombre y unidad editables) o «saltar». Cantidad y costo editables; se ve la suma y, si el documento dice otro total, el aviso (impuestos o flete).
- El proveedor sale ya elegido si el del documento existe; si no, «Crearlo como proveedor nuevo».
- «Pasar a la recepción» crea los productos nuevos (nacen con «Precio variable») y abre **Nueva recepción ya llena**: ahí siguen valiendo el pago, el aviso de cambio de precio, la pregunta de cambio de proveedor, los lotes y el aviso de costo más alto. Nada entra al stock hasta «Registrar recepción».
- La lectura queda guardada: si se cierra la pantalla, se retoma. Lecturas que quedan a la vista (al mes o al día según el plan).
- Lógica en `utils/receiptPhoto.js` (con tests). Necesita la API 1.32.0. 267 tests.

## 1.45.0 — 2026-11-22 (la cotización dice de cuál grupo; aviso al comprar más caro; ayudas al día)

- **Cotización: «¿De cuál?»** Si el producto tiene el stock repartido en grupos (martillos con agarre y sin agarre), cada línea deja elegir de cuál es lo cotizado, o no decirlo. Con «Otro grupo» el mismo producto va en dos líneas. El grupo sale en el resumen, el detalle, el PDF y la impresión. Al duplicar se conserva, y al «vender estos productos» la venta sale de ese mismo grupo (si ya no le queda stock, se pregunta al vender). Necesita la API 1.31.0.
- **Nueva recepción: aviso si lo compras más caro.** Al escribir el costo de una línea, si la última vez otro proveedor lo dio más barato, sale «Ojo: a X se lo compraste a … el … (… menos por unidad)». No bloquea nada; sale de las compras registradas. La entrada simple del vendedor no lo muestra.
- **Ayudas «¿Cómo funciona?»**: Nueva venta explica «De cuál», Reportes explica la comparación de proveedores y Cotización explica el grupo.
- Lógica en `utils/quoteLots.js` (con tests), `cheaperThanCost` en `utils/supplierCompare.js` y el grupo en `cartLineFromQuoteItem`. 263 tests.

## 1.44.0 — 2026-11-21 (Frank: «Carga tu inventario con fotos», la primera función con IA)

- **Productos › Cargar con fotos** (`/products/photos`): el dueño, o un vendedor con «Gestionar productos», sube hasta 10 fotos de sus estantes, su almacén, su cuaderno o la lista del proveedor, y la IA propone los productos. Nada se crea sin confirmar.
- Antes de empezar: tres pasos y el aviso «Hazlo bien, es una sola vez», con los consejos (buena luz, de frente, etiquetas y precios visibles, máximo 10 fotos).
- Las fotos se reducen en el navegador a ~1500 px y se suben de una en una. La lectura tarda uno a tres minutos; si se cierra la pantalla, la lista espera y se retoma al volver.
- Revisión: tabla editable con casilla por fila (tarjetas en el móvil), proveedor elegido una vez para todos, sin precio queda «Precio variable», stock inicial 0 si no se contó. Lo que ya existe sale como «Ya lo tienes»: sin marcar se salta, marcado actualiza su precio. Botón «Crear N productos» siempre a la vista.
- Al final: resumen de lo creado, lo que no se pudo crear con su motivo (se puede corregir) y enlace a Productos.
- Límites: 1 carga gratis por negocio; Pro pagando, 3 cada 24 horas. Sin cargas se explica y se ofrece ver los planes.
- El acceso sólo aparece si el servidor tiene la IA configurada (sin clave no se anuncia).
- Boss: cada negocio muestra sus cargas con IA y el costo estimado.
- Privacidad (de/es/en): apartado 11a con Anthropic como encargado; las fotos no se guardan.
- `pages/ProductPhotoLoadPage.jsx`, `utils/photoLoad.js` (+6 tests), `services/endpoints/photoLoads.js`, `i18n/dict/photoLoad.js`. Pide API 1.30.0.

## 1.43.1 — 2026-11-20 (William: el nuevo precio de venta en la recepción solo dejaba 2 decimales)
- En «Registrar recepción», el campo «Nuevo precio de venta» de cada producto cortaba a 2 decimales, cuando el costo de esa misma línea y el precio de venta en el resto de la app (producto, Nueva venta, aviso de cambio de precio) admiten hasta 6. Un tornillo a 0.0357 no se podía poner ahí. Ahora admite hasta 6.

## 1.43.0 — 2026-11-20 (William: comparar proveedores por producto y elegir el grupo al vender)
- William: el mismo producto se lo traen dos o tres proveedores y el precio va cambiando; quiere saber quién lo tiene más barato. Al armar el pedido de un proveedor, un aviso dice qué productos compró más barato a otro la última vez (los dos precios, las fechas, el % y cuánto se ahorraría con las cantidades del pedido) y cada uno se puede pasar al pedido del otro («Pasar al pedido de X», o todos de una vez). Lo pasado espera en el pedido de ese proveedor y se puede abrir ahí mismo; el pedido actual se guarda.
- Ficha del producto: «Quién te lo trae y a cuánto», la última compra a cada proveedor del más barato al más caro, con el de siempre y el más barato marcados. Solo sale si lo trajeron dos o más; el vendedor que no ve costos no lo ve.
- Nada que mantener a mano: sale de las compras registradas. Solo lo ve el negocio; el PDF del pedido no cambia.
- William: 10 martillos, 5 con agarre adherente y 5 sin, y quiere facturar solo los de un grupo. En Nueva venta la tarjeta del producto ya deja elegir «De cuál» antes de agregar (con lo que queda de cada grupo), y buscar «martillo agarre» encuentra el producto y trae ese grupo marcado. Antes el grupo solo se elegía ya dentro del carrito y el buscador no miraba los lotes.
- Resurtido: «Armar pedido» sin nada que pedir en el período ahora lo dice (antes el botón no hacía nada).
- `version.json` en la raíz del sitio tras cada build, para comprobar en el dominio qué versión está puesta.
- `utils/supplierCompare.js` (con tests), `hooks/useSupplierPrices.js`, `components/products/SupplierOffers.jsx`, `SupplierOrderModal`, `lotMatching` en `utils/lots.js`, textos en `i18n/dict/supplierCompare.js`. Pide API 1.29.0.

## 1.42.0 — 2026-11-19 (William: «desde ahora me lo trae este proveedor»)
- William cambió de proveedor en un producto y su ficha seguía diciendo el viejo. Al guardar una compra con productos que eran de otro proveedor, se pregunta por cada uno: «Sí, desde ahora me lo trae X» o «No, solo esta compra». No hay respuesta marcada de antemano; con varios productos hay «Todos: …».
- Sale antes del aviso de cambio de precio, en «Registrar recepción» y al completar el costo de una entrada simple. Solo a quien puede gestionar productos.
- Cambiar de proveedor dentro de la recepción ya no vacía el carrito: desde la ficha del producto se entra con el proveedor viejo y ahora basta cambiarlo.
- Un producto «Sin proveedor asignado» se pregunta igual, con su propio texto.
- `SupplierChangeModal`, `utils/supplierChanges.js` (con tests), textos en `i18n/dict/supplierChange.js`. Pide API 1.28.0.

## 1.41.0 — 2026-11-16 (WhatsApp a la vista en la web pública)
- Frank: un mes de reels y nadie intenta registrarse; quien compra este sistema prefiere hablar con alguien antes. WhatsApp pasa de un enlace pequeño a segunda llamada de la portada.
- Portada: botón verde «Escríbenos por WhatsApp» con el número, al lado de «Crear mi cuenta gratis». «Ver cómo funciona» pasa a enlace de texto debajo.
- Botón flotante de WhatsApp abajo a la derecha en todas las páginas públicas (va con el pie), y el número en «Soporte» del pie.
- Se mide en Boss › Visitas: `hero_whatsapp`, `float_whatsapp` y `footer_whatsapp`.
- El número de la web pública vive en `pages/landing/contact.js`.
- Pie: «Inicio» salía dos veces en la columna Producto.

## 1.40.1 — 2026-11-15 (los ajustes de stock, siempre con su signo)
- William: «desde el ajuste no coinciden las cifras». Comprobado en una copia de su base: el stock cuadra fila a fila. Lo que fallaba era la pantalla: en Stock › Movimientos un ajuste de −1 salía como «1» sin signo, y en el historial de la ficha salía en verde como «+-1», así que parecía que entraba mercadería.
- Una sola regla para pintar la cantidad de un movimiento (`utils/movementSign.js`, 5 tests): lo que baja el stock lleva «−» en rojo y lo que lo sube «+» en verde. Usada en Stock › Movimientos, la ficha del producto, Reportes y el Dashboard (ahí las ventas salían como «+2» en verde).
- En los ajustes, debajo de la cantidad: «había 12 → quedó 11».

## 1.40.0 — 2026-11-15 (FORMAS DE VENTA: por unidad, por ciento, por caja… cada una con su precio)
- Lo que William quería cuando escribió «ciento → 12» en los atributos y vendió 100 esperando ese precio. Necesita la API 1.27.0.
- **Ficha del producto, hoja 1**: bloque «Formas de venta» (opcional). Cada forma lleva nombre, cuántas trae y su precio; debajo dice a cuánto sale cada unidad. Una forma a medio escribir no deja guardar y dice qué le falta. También se ven en la ficha de solo lectura.
- **Nueva venta**: «¿Cómo lo lleva?» en la tarjeta y en la línea del carrito (unidad · ciento · caja, con su precio). La cantidad y el precio de la línea van en esa forma y debajo dice cuánto gasta del stock («= 200 unidad del stock»).
- Si el vendedor escribe 100 unidades y existe «ciento», la línea ofrece «¿Es 1 ciento? Sale a S/ 12.00» y se acepta con un toque (no cambia nada sola).
- El mismo producto puede ir en dos líneas (1 caja y además 30 sueltos); el tope de stock suma las dos.
- **Detalle de venta y nota de pedido**: «2 ciento × 12.00», con lo que fue en unidades. Las devoluciones se siguen haciendo en la unidad del producto.
- **Cotización**: se elige la forma en cada línea; sale en el PDF y, al pasarla a venta o duplicarla, se conserva (si la forma ya no existe, pasa a unidades con el mismo total).
- Tutorial del formulario con el paso nuevo. Textos en español, inglés e italiano.
- Lógica en `utils/saleUnits.js` (16 tests); `SaleUnitPicker`, `SaleUnitsEditor`.

## 1.39.2 — 2026-11-14 (Impressum con la USt-IdNr.)
- El Impressum suma la línea «Umsatzsteuer-Identifikationsnummer gemäß § 27a UStG: DE466232832», con su traducción en español e inglés. La Steuernummer no se publica: va sólo en las facturas.

## 1.39.1 — 2026-11-14 (el tutorial del formulario de producto, rehecho)
- El tutorial que se abre con el botón «Tutorial» del modal de producto seguía el formulario viejo (marca, proveedor, categoría, atributos, precios). Ahora recorre el de hoy en el orden en que se ve, 14 pasos: foto · hoja 1 precios (precio variable, formato) y stock/vencimiento · hoja 2 nombre y unidad, código/presentación/descripción · hoja 3 códigos (barras con cámara, código proveedor) y parámetros · hoja 4 proveedor, marca, categoría, ubicación · guardar (lista de lo que falta, aviso de precio raro).
- Un paso puede señalar varios campos a la vez (el recuadro rojo los abarca) y el cartel se coloca con su alto real, así no tapa lo que señala; en el celular va al borde libre de la pantalla.
- Dice desde el principio qué es obligatorio: precio de compra, precio de venta, stock mínimo, nombre y proveedor. Textos en español, inglés e italiano.

## 1.39.0 — 2026-11-13 (William: fuera «Otros atributos»; todo vive en Parámetros)
- **Producto**: desaparece el bloque «Otros atributos» (texto libre de antes). Repetía a Parámetros y confundía. Lo que un producto ya tenía escrito ahí **no se pierde**: sigue en la ficha como un campo más dentro de Parámetros, con «Hacer parámetro» para poder filtrar por él (al crearlo vale para todos los productos que tenían ese dato).
- **Lo que propone la categoría pasa a Parámetros**: al elegir la categoría salen sus sugerencias en azul («Para esta categoría: + Color + Medida»). Un toque añade el parámetro; si el negocio aún no lo tiene, se crea ahí mismo con el nombre puesto.
- **Categorías**: «Atributos sugeridos» ahora es «Parámetros sugeridos» y se eligen de un toque entre los parámetros del negocio (o se escribe uno nuevo).
- **Tutorial del producto**: el paso 5 explica Parámetros y señala ese bloque.
- **Listas**: la columna «Atributos» se llama «Parámetros» (enseña lo mismo, también lo escrito antes). Igual en la ficha y en Borrados.
- **Arreglo**: crear un parámetro desde la ficha del producto guardaba y cerraba el producto (el envío del modal subía al formulario de abajo). Ya no.
- Al guardar ya no viajan datos vacíos, y al editar quitar el último parámetro sí lo quita (antes el API conservaba los que había).

## 1.38.0 — 2026-11-12 (la sesión aguanta las actualizaciones; el login recuerda el correo)
- **Una actualización ya no cierra sesiones.** Mientras se despliega, el API no contesta unos segundos (502, corte de red) y la web lo tomaba por «sesión vencida»: borraba la sesión y mandaba al login. Ahora la sesión solo se cierra si el API la rechaza de verdad (401 al refrescar). Si al abrir la app el API no contesta, sale «Reconectando…» y entra sola en cuanto vuelve (reintenta a los 2, 4, 8 s y luego cada 15 s; también al volver la red o la pestaña).
- **Varias pestañas**: solo una refresca la sesión a la vez y las demás usan su token (antes dos pestañas podían presentar el mismo refresh token y el API cerraba la sesión en todas).
- **Login › «Recordar mi correo»** (marcado por defecto): tras cerrar sesión el correo ya está puesto y el cursor va a la contraseña. Al desmarcarlo se borra en el momento. La contraseña nunca se guarda.

## 1.37.1 — 2026-11-11 (William: saber qué productos fueron en cada venta)
- **Reportes › tabla de ventas**: la columna Items era un número suelto («5»); ahora es el mismo botón azul «5 items ›» del historial de ventas y abre el detalle con los productos. La fila entera sigue abriendo lo mismo.
- **Ventas en el celular**: una venta sin cliente tenía por título «5 items»; ahora el título son sus productos («Martillo, Clavo +3») y el botón «5 items ›» sale en todas las ventas, con o sin cliente.
- Con un solo producto dice «1 item», no «1 items».

## 1.37.0 — 2026-11-07 (Lotes; sube junto al API 1.26.0)
- **Recepción**: «Esta compra viene distinta» en cada línea: entra como lote aparte, al mismo precio.
- **Nueva venta**: un producto con lotes pide de cuál das, y no deja cobrar sin elegir; el mismo producto puede ir en dos líneas, una por lote. La cantidad se limita a lo que queda en ese lote.
- **Ficha**: reparto del stock, separar en un lote y corregir sin cambiar el total. **Productos e Inventario**: etiqueta con cada lote y su cantidad.
- **Factura ya registrada**: «Venía distinta» por línea. **Historial de ventas y Movimientos** enseñan el lote.

## 1.36.1 — 2026-11-07 (URGENTE: el botón de crear producto)
- Desde 1.31.2 (4-nov) el pie del modal de producto estaba dentro del área deslizante: en PC quedaba tapado por la hoja 4 y en tablet y celular al final de todo. Ahora siempre está a la vista.
- Lo que impide guardar se dice en el pie, todo de una vez y con un toque lleva al campo. Los mensajes de número ya no salen en inglés (zod 4 ignoraba `invalid_type_error`; también en clientes).

## 1.36.0 — 2026-11-07 (parámetros desde la factura; sube junto al API 1.25.0)
- William: al registrar una recepción, «Parámetros de estos productos»: eliges parámetro y valor, marcas los productos y se guarda con la compra. En una factura ya registrada, «Poner parámetros a estos productos» en su detalle. Se puede crear un parámetro ahí mismo.

## 1.35.0 — 2026-11-07 (Visitas en vivo; sube junto al API 1.24.0)
- **Boss › Visitas › En vivo**: una fila por visita de las últimas 48 h (hace cuánto, país, dispositivo, de dónde y lo que hizo), refrescada cada 10 s, sin cookies. Dice quién no aparece. El resto de la página se refresca cada 20 s.
- Los eventos van por `/api/public/e`, sin la palabra «analytics».

## 1.34.5 — 2026-11-07 (los enlaces a secciones de la portada llevan a la sección)
- «Beneficios», «Precios» y demás del menú cambiaban la URL pero no bajaban a la sección.

## 1.34.4 — 2026-11-07 (la barra de la web pública siempre con su color)
- Al volver a una página a media altura, la barra se quedaba transparente sobre el fondo blanco hasta el primer scroll. Ahora lee la posición real al pintarse.
- Al pulsar un enlace a Inicio la portada abre arriba, no a la altura de la página anterior; con «atrás» vuelve a donde estaba.

## 1.34.3 — 2026-11-07 (beneficios: primero el problema, al bajar la solución)
- La hoja de cuaderno lleva su propio título del problema («La caja nunca cuadra») y la ficha el de la solución («La caja cuadra, todos los días»).
- Las tarjetas ya no giran solas a los 1,5 s: cada una se voltea al llegar su borde al 40 % de la pantalla y vuelve al subir. El interruptor y el toque siguen mandando.

## 1.34.2 — 2026-11-07 (vídeo de verdad en las apps; carrusel de negocios más rápido)
- La sección de apps enseña el promo de la web de la E.L.C., recortado a inventario, venta y reportes (`public/videos/app-preview.mp4`), en lugar del teléfono dibujado.
- Las fotos de los negocios pasan de 26 a 70 px/s.

## 1.34.1 — 2026-11-07 (el beneficio de los testers, en privado)
- Frank: el beneficio no se anuncia en la web. `/apps` y el Inicio dicen que hay un detalle que se cuenta por correo; el concreto va en el correo que llega al apuntarse.

## 1.34.0 — 2026-11-07 (el correo se confirma al terminar la prueba; sube junto al API 1.23.0)
- Al registrarse se entra directo. La pantalla del código sale al terminar la prueba o al ir a pagar, y al confirmar lleva a Tu plan.

## 1.33.2 — 2026-11-07 (fuera las líneas azules de la web pública)
- Frank: «quítalas de todos lados». Se quedan la malla y las esfumaturas; la única línea es `FooterLine`, fina y sutil, en el aire justo antes del footer.

## 1.33.1 — 2026-11-07 (/apps con su h1: sin él fallaba el prerender de toda la web pública)
- `/apps` no tenía `h1` y el prerender se paraba ahí: las páginas públicas se quedaban sin HTML estático para Google.

## 1.33.0 — 2026-11-07 (registro sin fricción, portada nueva, apps en prueba con lista de testers y aviso de cambio de precio; sube junto al API 1.22.0)
Pedidos de Frank: «tenemos visitas pero nadie se registra», «mal a penas mostramos las apps» y avisar cuando el proveedor cambia el precio.
- **Compra con precio distinto** (`components/stock/PriceChangeModal.jsx`, `utils/purchasePriceChanges.js`): al guardar sale «antes lo pagabas X, ahora Y», la ganancia por unidad, el total de más o de menos y «¿desde ahora cuesta siempre así?» por producto (sí, nuevo precio / no, solo en esta compra). También al poner el costo de una entrada simple. Desde el modal se cambia la venta. Sin cambios de precio no sale.
- **Registro en una pantalla**: negocio, país, correo y contraseña. El país se propone solo por la IP (`GET /api/public/geo`) o el navegador. Sin nombre, RUC, WhatsApp ni elegir plan: la prueba es de Pro y el plan se elige al terminar. Sin casilla de privacidad: queda la frase de aceptación de Términos y Privacidad.
- **RUC antes de pagar** (`components/subscription/TaxIdModal.jsx`): al ir a Stripe sin documento se pide una vez y sigue solo al pago.
- **Países**: Latinoamérica primero y debajo España, Francia, Italia y Estados Unidos.
- **Portada**: titular «Deja el cuaderno», CTA «Crear mi cuenta gratis», WhatsApp, acceso a las apps; en móvil se ve el producto en la primera pantalla.
- **Apps en fase de prueba** (`pages/landing/AppsTesters.jsx`, página `/apps`, enlace en el menú): correo + Android o iPhone para entrar como tester; 3 meses de Pro al salir. **Boss › Testers** (`/boss/testers`): lista, objetivo de 14, copiar correos y marcar acceso.
- **Páginas por rubro para Google** (`/sistema-para/ferreterias|bodegas|farmacias|minimarkets`, con prerender y sitemap).
- **Visitas**: paso nuevo «Empezaron a rellenarlo» y `register_error_*` en los clics.
- Privacidad de/es/en con la lista de testers. Inglés e italiano de lo nuevo, salvo las páginas por rubro (en español, para el mercado de Latinoamérica) y el panel Boss.

## 1.32.0 — 2026-11-04 (pedidos al proveedor por WhatsApp; «Armar pedido» desde Movimientos › Ventas y Resurtido; sube junto al API 1.21.4)
Pedidos de William (4-nov, 2.ª ronda):
- **Pedido al proveedor por WhatsApp / PDF real** (`utils/supplierOrderPdf.js`, `SupplierOrderModal`): el pedido ya no solo se imprime. En el celular el PDF viaja adjunto por la hoja de compartir; en la computadora se descarga y se abre el chat del proveedor con el pedido YA ESCRITO (código, producto, marca, cantidad). También «Descargar PDF» e «Imprimir». Si el proveedor no tiene teléfono, aviso y WhatsApp abre para elegir el contacto.
- **«Solo los que están bajo el mínimo»** en la previsual: quita de un toque los que todavía tienen stock (quedan en «Quitados» por si vuelve alguno); pista de stock/mínimo por fila que NUNCA sale en el documento.
- **Movimientos › Ventas → «Armar pedido»**: el Resumen de reposición del período se convierte en pedido (cantidades = lo vendido), por proveedor (selector si hay varios; los productos sin proveedor no entran), con la misma previsual editable.
- **Reportes › Resurtido**: columnas **Cód. proveedor** y **Marca** (en la tabla y en el impreso) + botón «Armar pedido» con lo sugerido.
- **Reportes › Stock bajo**: el botón pasa de «Generar PDF» a «Armar pedido».
- **Historial de ventas**: la pastilla «N items» se ve y se comporta como botón: abre el detalle con todos los productos de la venta (en PC y en el celular).
- Inglés e italiano de todo lo nuevo.

## 1.30.0 — 2026-10-30 (Panel Boss › Visitas: analítica propia sin cookies; sube junto al API 1.20.0)
- **Visitas** (`/boss/visitas`, en el menú y en las pestañas del Boss):
  - Visitantes del periodo (hoy, 7, 30 o 90 días) y cuántos hay en la web ahora mismo; páginas vistas, cuántos vieron precios, cuentas creadas y conversión.
  - **El embudo**: entraron → vieron los precios → abrieron el registro → enviaron el formulario → crearon su cuenta → hicieron su primera venta, con el porcentaje sobre el paso anterior.
  - **Visitantes por día**, con el detalle al pasar el ratón.
  - Países (con bandera), de dónde vienen, dispositivo, páginas más vistas, botones más pulsados y campañas (utm_campaign).
- **El rastreador** (`analytics/Tracker.jsx` + `analytics/track.js`, lógica en `utils/analytics.js`): solo en las páginas públicas; nunca para quien tiene la sesión abierta ni para quien pide «no me sigas». Sin cookies ni almacenamiento: cada evento va solo, con `fetch` keepalive y sin credenciales. Cuenta páginas vistas (de dónde viene, solo en la primera), clics en WhatsApp, registro, planes, entrar o lo marcado con `data-track`, si se llegan a ver los precios de la portada (#precios) y el envío del registro.
- **Privacidad** (de/es/en), punto 1 y punto 10: ahora explican estas estadísticas propias sin cookies (art. 6.1.f RGPD, borrado a los 13 meses). Fecha: 30-oct.
- Menú lateral: «Panel Boss» ya no se marca en sus subpáginas.
- Tests: `utils/analytics.test.mjs` (4) y `utils/visits.test.mjs` (4); 184 en verde.

## 1.29.1 — 2026-10-30 (siempre en Clientes; cuentas nuevas de 7 días; sube junto al API 1.19.1)
- Panel Boss, Negocios y Owners se abren **siempre en «Clientes»**.
- Desde el API 1.19.1, quien se registra entra como Cliente. El bloque azul pasa a ser **«Cuentas nuevas»**: los clientes que llegaron los últimos 7 días, con su etiqueta para pasarlos a Tester si son de prueba, y las cuentas antiguas que siguen sin revisar. La cifra de arriba se llama «Cuentas nuevas».
- `utils/accountKinds.newAccounts(businesses, now, days)` sustituye a `pendingAccounts` (tests al día, 176 en verde).

## 1.29.0 — 2026-10-30 (Negocios y Owners con Cliente / Tester / Socio; la ruta al día y al final)
- **Negocios y Owners** enseñan lo mismo que el Panel Boss (Frank: «quiero ver esta distinción: estos son testers, estos clientes, este socio»). Arriba están las pestañas Clientes / Nuevos / Testers / Socios / Todos, con su contador. En cada tarjeta, la etiqueta y los tres botones para cambiarla. Los datos salen de `/boss/activity`, así que no hay cambios en el API. Solo para BOSS; un owner sin negocio no tiene etiqueta.
- **«Equipo» pasa a llamarse «Socio»** en todas partes (Panel Boss, Negocios, Owners y Suscripciones).
- **La ruta a SaaS, al día y al final del panel**: Diseño nuevo, Pedidos de William, M1 (planes) y M2 (pagos con Stripe), hechos. **Lanzamiento**, en curso: gratis hasta el 15-dic, Panel Boss, marketing, encender Stripe y primeros clientes que pagan. M3 (apps), la siguiente, al 60 %.
- Las piezas compartidas viven en `components/boss/AccountKind.jsx` (etiqueta, botones, pestañas) y `accountKindData.js` (colores y el hook `useAccountKinds`). `utils/accountKinds.js` añade `matchesFilter` y `countKinds` (+1 test).

## 1.28.0 — 2026-10-30 (Panel Boss: clientes de verdad; sube junto al API 1.19.0)
- **Cada cuenta es Cliente, Tester o Equipo.** Frank: «la única que cuenta de verdad es la de William». En cada tarjeta de «¿Quién lo está usando?» hay tres botones (Cliente / Tester / Equipo); tocar el que ya está la devuelve a «sin revisar». La tarjeta de un cliente lleva un borde verde.
- **Cuentas nuevas por revisar**: un bloque azul arriba del todo enseña cada cuenta que se registró y nadie ha clasificado todavía (la más nueva primero, con su negocio y cuándo se registró). Así quien hace marketing ve quién va llegando.
- **Las cifras de arriba son de los clientes**: ventas de los clientes en 7 días, cuántos clientes, cuántas cuentas por revisar, clientes activos hoy y testers.
- **Pestañas**: Clientes / Nuevos / Testers / Equipo / Todos, con cuántas hay en cada una. Se abre en Clientes si ya hay alguno.
- Suscripciones: cada fila enseña también qué es la cuenta.
- Lógica en `utils/accountKinds.js`, con 4 tests.

## 1.27.1 — 2026-10-29 (sube junto al API 1.18.1)
- **Inicio**: la tarjeta azul pasa de «Ingresos de hoy» a **«Vendido hoy»** (como en Ventas) y muestra lo vendido menos las devoluciones del día (`netRevenue` del API 1.18.1; con un API anterior, `totalRevenue`), con «Devoluciones: −S/ x» si hubo. El ticket promedio sigue siendo por venta. «Este mes» también resta las devoluciones (`netSales − returns`). Ventas usa el mismo neto.
- **Ficha del producto**: el margen se calcula sobre la venta, (venta − costo) ÷ venta, como el Balance y la recepción (antes era sobre el costo y salía más alto).
- **Quitar producto**: sin elegir opción, el botón dice «Elige una opción» (antes decía «Ocultar producto» apagado).
- Landing: el ejemplo del panel dice «Vendido hoy». 171 tests, build OK.

## 1.27.0 — 2026-10-28 (cambiar el correo; sube junto al API 1.18.0)
- **Contrato: `eazy-stock-be/docs/EMAIL-CHANGE-SPEC.md`** (lo pedía como «web 1.26.0», pero la 1.26.x ya estaba usada: va como 1.27.0). El JWT lleva el correo, así que todo cambio devuelve una sesión nueva: `replaceSession(authResponse)` en el AuthContext guarda `accessToken` + `refreshToken` + usuario sin navegar (el token viejo da 401).
- **Pantalla del código (/confirmar-correo)**: debajo del correo, **«¿Correo equivocado? Cámbialo»** → «Cambiar correo» con «Correo nuevo» y «Tu contraseña», «Cancelar» / «Cambiar y enviar código» (`POST /auth/verify/change-email`). Al ir bien: el correo nuevo, casillas vacías, «Reenviar código» otra vez a 60 s y «Te mandamos un código a {email}.».
- **Ajustes › Mi perfil**: el correo ya no es un campo; se muestra con **«Cambiar correo»**. Paso 1 correo nuevo + contraseña → «Enviar código» (`POST /me/email/change`; el correo de la cuenta no cambia todavía). Paso 2: «Te mandamos un código a {nuevo}» + «Hasta que pongas el código, tu cuenta sigue con {actual}.», las 6 casillas (pegar rellena todo, la 6.ª envía sola), «Reenviar código» (repite el paso 1 con los mismos datos) y «Cancelar». Código bueno (`POST /me/email/confirm`) → sesión nueva y «Listo: tu correo ahora es {email}.». «Guardar cambios» manda solo el nombre a `PATCH /users/me`; fuera el «cambiaste el email → vuelve a entrar».
- Errores traducidos por `code`, bajo su campo o en un aviso: WRONG_PASSWORD, INVALID_EMAIL, EMAIL_DISPOSABLE, SAME_EMAIL, EMAIL_ALREADY_REGISTERED, TOO_MANY_EMAIL_CHANGES, TOO_MANY_REQUESTS, INVALID_CODE (con intentos), CODE_LOCKED, CODE_EXPIRED; USE_EMAIL_CHANGE en `handleApiError.js`. Textos es/en/it (`dict/emailChange.js`); fuera las llaves viejas del aviso de re-login.
- Las casillas del código pasan a `components/email/CodeBoxes.jsx` (las usan la pantalla del código y Ajustes); el diálogo es `components/email/ChangeEmailDialog.jsx` y la lógica, `utils/emailChange.js` con tests (171 tests).
- **Privacidad y Términos (es/en/de, 28-oct-2026)**: la cuenta se borra desde la app o la web (Ajustes › Eliminar mi cuenta), con 30 días de pausa y cancelación al volver a entrar; sección nueva «9. Notificaciones push (app móvil)» (token del teléfono, sistema, versión, zona horaria y último uso; Firebase Cloud Messaging de Google y el servicio de Apple; se borra al cerrar sesión o al pedir el borrado; las secciones siguientes pasan a 10–13); al borrar se conserva solo un identificador cifrado (HMAC-SHA256 con clave secreta) del documento fiscal y la fecha, para evitar abusos de la prueba gratis, durante 3 años desde el borrado (29-oct: después lo borra el job diario del API 1.18.0); el correo anterior tras un cambio de correo se guarda mientras exista la cuenta. La página «Cómo eliminar tu cuenta» dice también lo del documento fiscal.

## 1.26.5 / 1.26.4 / 1.26.3 — 2026-10-28 (lo que aún no existe no se enseña)
- **Frank: «son cosas que pondremos, pero ahora no están: que no lo vea la gente; poco a poco lo soltamos».** Interruptor `SHOW_UPCOMING = false` en `pages/landing/plans.js` y versiones para enseñar: `SHOWN_PLANS` (sin el plan AI «Llega pronto» y sin funciones `soon`), `SHOWN_COMPARE` (2 columnas, sin filas de apps, SUNAT, voz, consejos ni promociones con IA) y `SHOWN_PLAN_FAQS` (sin «¿La IA registra ventas sola?» ni «¿Cuándo llega el plan AI?»; «dos tiendas» habla solo de Pro). `PLANS` sigue completo para lo interno (nombres, panel del boss, plan contratado).
- Landing: la cabecera ya no dice «IA integrada: pronto…» ni «Apps … ya casi listas» (en su lugar, venta rápida con escáner y cierre de caja); el resumen de precios y las tarjetas de planes enseñan Basic y Pro (2 columnas centradas); la FAQ «¿Cuánto cuesta?» habla de dos planes. /preguntas sin la sección «Lo que viene». /planes: textos de la cabecera y de los pasos sin la IA. Registro: elegir Basic o Pro.
- `index.html` (JSON-LD para buscadores): fuera la oferta «AI · Pro + inteligencia artificial, llega pronto» (1.26.4); descripción meta de /planes sin «AI … con inteligencia artificial» (1.26.5).
- Para soltar algo: quitar `soon` a lo que ya exista, o `SHOW_UPCOMING = true` para pre-anunciarlo todo como antes. Textos nuevos en en/it (`dict/upcoming.js`).

## 1.26.2 — 2026-10-28 (bienvenida sin promesas de IA)
- **/bienvenida**: fuera la franja «Pronto: foto del cuaderno o PDF del proveedor y la inteligencia artificial arma los productos sola» (no existe todavía, task 941). En su lugar, una tarjeta verde «¿Ya tienes tus productos cargados?» con **«Listo, ya los tengo»**: marca el paso como hecho y lleva al panel, donde el «Primer paso» ya no vuelve a salir. «Lo cargamos nosotros» (por WhatsApp, a mano) se queda.

## 1.26.1 — 2026-10-28 («Primer paso» solo para quien de verdad no tiene productos)
- **Frank: a William, con su Excel cargado, le salía «Primer paso · Carga tu catálogo» en el Dashboard.** La condición contaba como «0 productos» también una consulta que fallaba o no llegaba. Ahora (`utils/catalogDone.js`, con tests): solo sale con 0 productos CONFIRMADOS por el servidor; en cuanto se ve que hay productos queda marcado como listo para ese negocio (`localStorage eazystock_catalog_done_<businessId>`) y no vuelve.
- **«Ya tengo mis productos»**: botón en el aviso del Dashboard y «Ya tengo mis productos · Ir al panel» en /bienvenida, para marcarlo como hecho a mano. Textos en/it (`dict/catalogDone.js`).

## 1.26.0 — 2026-10-28 (Balance con la ganancia real + dark mode de «Mis negocios»)
- **Balance (William):** la ganancia restaba solo la mercadería. Ahora, para el dueño, la franja dice «Ganancia real del período» = ganancia bruta − **otros gastos** de Compras y gastos (alquiler, luz, sueldos…), con «Otros gastos» entre sus cifras y **▲/▼ % frente al período anterior** del mismo largo. «Balance de ventas»: Ganancia bruta → Otros gastos (enlace a Compras y gastos) → **Ganancia real**; sin gastos anotados en el período, aviso «¿Pagaste alquiler, luz o sueldos…?» con enlace. «Ingresos y egresos»: + Otros gastos → **Lo que quedó**. Sale de `GET /api/reports/purchases` (ya existía, solo dueño): sin cambios en el API ni en lo que leen las apps. El vendedor con «Ver reportes» ve lo de antes. Ayuda actualizada; textos en/it (`dict/balance2.js`).
- **Reportes:** las 6 pestañas (Reportes, Balance, Vendedores, Análisis…, Compras y gastos) van en dos filas de 3 salvo en pantallas muy anchas: en una fila salían cortadas («Análisis de …»); al pasar el ratón, el nombre entero.
- **Dark mode (Frank):** la tarjeta punteada «Nuevo negocio» de Mis negocios salía gris claro con el texto casi invisible (`bg-white/60` sin regla). Nuevas reglas en `index.css` para `bg-white/60|70|80`, `active:bg-blue-50/60` (pulsar una fila en Productos/Cotizaciones), `text-amber-800/80` y `placeholder-gray-300`. La auditoría vieja se saltaba los blancos con opacidad.
- **Nuevo negocio:** País y Moneda a la misma altura (la explicación de la moneda va debajo).
- `utils/dateRanges.js`: `previousRange` y `changePercent`, con tests (`dateRanges.test.mjs`).

## 1.25.0 — 2026-10-27 (sin descuento de lanzamiento)
- **Decisión del dueño (27-oct-2026): nadie tiene descuento al registrarse.** Fuera el programa de fundadores («los primeros 50 negocios», 50 % × 6 meses, precio de lanzamiento bloqueado) y la regla post-promo «segundo mes al 50 %». Se quitan todos sus textos en es/en/it.
- **Landing e /planes**: fuera la ficha «Los primeros {n} negocios pagan la mitad…» de las ofertas (quedan la prueba gratis y el ahorro trimestral/anual, en 2 columnas), la FAQ «¿Qué ganan los primeros {n} negocios?», las coletillas «y el segundo mes a mitad de precio / al {apct} %» (FAQ, ficha post-promo, subtítulo de Precios, línea bajo el selector de período, meta description de /planes) y «Los primeros {n} pagan la mitad…» del Inicio, del chip de /planes y de la FAQ «¿Cuánto cuesta?».
- **Registro y login**: fuera la ventaja «Los primeros {n} negocios pagan la mitad…» (ahora «Eliges tu plan solo cuando termina la prueba»), el chip «Aún hay lugar entre los primeros {n}» / «Los primeros {n} ya entraron» (ya no se pide `foundersAvailable` de /api/plans) y la coletilla post-promo del login.
- **Tu plan**: el «Precio al mes» es el de lista; fuera el tachado y «{pct} % de descuento hasta el…», «Precio de lanzamiento, para siempre», la ficha «Primeros 50 · Sí/No · Fundador…» y «Cuenta de lanzamiento». `discountPercent`, `discountUntil`, `founder` y `launchPriceLocked` del API ya no se muestran; un cupón sigue viéndose como «Descuento: {couponName}».
- **Panel del boss › Suscripciones**: fuera del modal «Descuento %», «Descuento hasta», «Precio de lanzamiento bloqueado para siempre» y «Fundador (entre los primeros 50…)»; de la fila, los chips «Precio bloqueado» / «Fundador» y el «−50 % hasta…»; el precio de la fila es el de lista. Esos campos se reenvían en el PUT tal como llegan. Se queda el **«Cupón de Stripe»** (aplicar/quitar).
- **Términos (es/en/de)**: el punto 5 pasa a «Prueba gratis» / «Free trial» / «Kostenlose Testphase»: gratis hasta el 15-dic-2026 sin tarjeta y, después, 30 días gratis sin tarjeta; fuera la cláusula de fundadores y la del primer mes al 50 %. Fecha de los Términos: 27-oct-2026.
- `landing/plans.js`: fuera `LAUNCH_DISCOUNT_*`, `AFTER_PROMO_DISCOUNT_*`, `FOUNDERS_LIMIT` y `afterPromoLine`; `promoVars` ya no lleva `{n}`, `{pct}`, `{months}`, `{apct}`, `{amonths}`. Quitadas las llaves que quedaron sin uso (promo.js, promo2.js, subscription.js, plans.js, pricing2.js, landing*.js) y añadidas las frases nuevas en en/it.
- Se quedan: la prueba gratis, los −10 % / −20 % del trimestral y el anual (precios de lista), el «Código promocional» de Tu plan, los códigos promocionales de Stripe Checkout, «Descuento: {couponName}» y el «Cupón de Stripe» del boss. 154 tests.

## 1.24.0 — 2026-10-26 (pagos con Stripe en producción; sube junto al API 1.17.0)
- **Tu plan, en prueba** (STRIPE-SPEC.md §2, §8): el botón dice **«Guardar tarjeta»** y debajo «Primer cobro el {fecha}. Hasta entonces no pagas nada.» (fecha = `trialEndsAt`); Checkout en modo setup, no cobra. Campo opcional **«Código promocional»** que va como `promotionCode`; 400 `PROMO_CODE_INVALID` → «Ese código no es válido o ya caducó.» bajo el campo. Fuera los textos del «día 15» y de la parte proporcional.
- **Con la tarjeta guardada** (`cardOnFile`): «Tarjeta guardada · primer cobro el {firstChargeAt}»; elegir otro plan o período llama a `POST /api/billing/change-plan` («Hoy no se cobra nada: el primer cobro del {fecha} será con el plan nuevo.»).
- **Pagando con suscripción de Stripe activa**: las tarjetas y el selector de período siguen activos; otro plan/período → «Cambiar a {plan} · {período}» con el aviso **«Se cobra o abona la diferencia hoy.»** y change-plan (sin salir a Stripe). Bajar de plan con `downgrade-preview.needsSelection` abre «Elige qué queda activo» y manda `keep`; `KEEP_SELECTION_REQUIRED` también lo abre. 402 `PAYMENT_FAILED` → «No pudimos cobrar la diferencia. Revisa tu tarjeta en «Gestionar pago».». «Gestionar pago y facturas» sigue debajo. El período preseleccionado es el de la suscripción.
- Sin prueba vigente (vencida, cancelada): «Pagar {total} · {período}», cobra hoy (Stripe pide el código promocional en su página).
- **Cupón**: «Descuento: {couponName}» en Tu plan si el API lo manda.
- **Vuelta de Stripe** (`?checkout=success|cancel`) para los dos modos: con la prueba aún vigente dice «Tarjeta guardada: no se cobró nada» y la fecha del primer cobro; si no, «Pago recibido…». La suscripción se vuelve a pedir a los 3 y 8 s por si el webhook tarda.
- **Panel del boss › Suscripciones**: fuera el «Precio especial al mes» (y el «(especial)» de la fila); nuevo **«Cupón de Stripe»** (id) en el modal con «Aplicar» / «Quitar» al momento (`PUT /api/boss/subscriptions/{id}/coupon`, `{ couponId | null }`; 400 `COUPON_INVALID` bajo el campo). La fila muestra el cupón.
- Fuera todo uso de `customPriceMonthly` (Tu plan y boss). Errores nuevos `PROMO_CODE_INVALID`, `COUPON_INVALID`, `PAYMENT_FAILED` en `handleApiError`.
- Lógica pura y probada en `utils/billingFlow.js` (modo de pago, acción del botón, payloads de checkout/change-plan/cupón) + test: **154 tests**. Textos es/en/it (`dict/stripe.js`); quitadas las llaves del precio especial y del «día 15».

## 1.23.0 — 2026-10-25 (confirmar el correo con código y elegir plan; sube junto al API 1.16.0)
- **Confirmar el correo con un código de 6 dígitos** (EMAIL-CODE-SPEC.md): un dueño que se registró solo no entra a nada hasta ponerlo. Tras registrarse o entrar con `emailVerificationRequired: true`, y ante cualquier 403 `EMAIL_NOT_VERIFIED` (api.js avisa al AuthContext y `ProtectedRoute` lo manda allí), pantalla **/confirmar-correo**: «Te enviamos un código a tu correo», el email, 6 casillas (pegar el código entero rellena las 6, la 6.ª lo envía sola, borrar vuelve atrás, flechas), «Reenviar código» deshabilitado con cuenta atrás (`retryAfterSeconds`) y «Cerrar sesión». Errores traducidos por `code`: `INVALID_CODE` (con `attemptsLeft`), `CODE_LOCKED`, `CODE_EXPIRED`, `RESEND_TOO_SOON`, `TOO_MANY_REQUESTS`. Fuera del AppLayout: sin menú, sin tutorial, sin WebSocket; con el correo sin confirmar no se piden permisos ni tutoriales.
- Al abrir la pantalla no se pide otro código si login/registro ya mandaron uno hace menos de 15 min (se recuerda en localStorage; pedir uno nuevo anula el anterior); si no (sesión abierta antes del 1.16.0), se pide uno solo. Si confirma con el enlace en otra pestaña, al volver sigue sola.
- Al confirmar: el camino de siempre (`/bienvenida`, o Ajustes › Tu plan con `setupPending`); la pantalla del código ya no se adelanta al inicio del rol mientras llega esa navegación (`justVerified`, visto en el e2e: acababa en `/dashboard`). El enlace `/verificar?token=` sigue funcionando (y lleva por el mismo camino a un dueño bloqueado).
- Fuera la franja vieja «Confirma tu correo» que no bloqueaba (`EmailVerifyBanner`).
- `npm test` corre todos los `src/utils/*.test.mjs` (casillas, errores y reenvío en `utils/emailCode.test.mjs`).
- Textos es/en/it (`dict/emailCode.js`).
- **Registro: paso «Elige tu plan»** entre el país y los datos (PLANS-SPEC.md): Basic, **Pro preseleccionado** y AI con «Pronto» sin poder elegirlo; lo que incluye cada uno (de `landing/plans.js`), sus límites y el precio al mes en la moneda del país (PEN en Perú, USD el resto) y «Gratis hasta el {fecha}, sin tarjeta». Se manda `plan`; en los datos se ve el plan con «Cambiar». 400 `PLAN_NOT_AVAILABLE` → vuelve al paso del plan con el aviso.
- **Tu plan (Ajustes) y /planes con el plan de la cuenta preseleccionado**: las tarjetas eligen («Elegido» / «Elegir Basic»), el pago con tarjeta es del plan elegido («Plan elegido: Pro · Mensual» + «Pagar …») y el WhatsApp lleva ese plan. En /planes, un dueño con sesión ve su plan marcado y los botones van a Tu plan con `?plan=` (se puede cambiar allí).
- **Bajar de plan**: antes de abrir Checkout de un plan más pequeño se pide `GET /me/subscription/downgrade-preview`; con `needsSelection`, modal «Tu plan nuevo admite N negocio(s) y M trabajadores por negocio. Elige qué queda activo; el resto pasa a solo lectura y nada se borra.» con casillas (propuesta: negocios no bloqueados y trabajadores activos primero), validado como el API, y se manda `keep`. 400 `KEEP_SELECTION_REQUIRED` también abre el modal; `KEEP_SELECTION_INVALID` se muestra dentro. Con negocios bloqueados, Tu plan ofrece «Elegir qué queda activo» con el plan actual (`PUT /me/subscription/active-set`).
- **Negocios en solo lectura**: chip «Solo lectura» en Mis negocios (`planLocked`), franja dentro de uno con enlace a Tu plan (empleado: aviso sin enlace) y 402 `BUSINESS_LOCKED_BY_PLAN` con un solo toast y «Ver mi plan». **Trabajadores**: «Desactivado por el plan» (ámbar) y, en vez de «Reactivar», «Elegir en Tu plan». Login con 403 `USER_DEACTIVATED_BY_PLAN` → «Tu usuario está desactivado. Habla con el dueño del negocio.».
- **Hueco para el texto del dueño**: `PLANS_NEW_FEATURES_NOTE = ''` en `landing/plans.js`; /planes y Tu plan lo muestran solo si no está vacío.
- Lógica del modal pura y probada (`utils/planKeep.js` + test). Textos es/en/it (`dict/planLimits.js`).

## 1.22.0 — 2026-10-24 (documento fiscal validado por país; sube junto al API 1.15.0)
- **Documento repetido traducido**: el API responde `TAX_ID_ALREADY_REGISTERED` y la web muestra «Este RUC ya tiene una cuenta en Eazy Stock…» en es/en/it (registro, Ajustes y Nuevo negocio).
- **Sin tutorial con `setupPending`**: quien se registra con un documento que ya usó su prueba va a Tu plan sin el tour encima.
- **«Nuevo negocio» con documento fiscal opcional**: misma validación y texto del campo que el registro; inválido o de otra cuenta → bajo el campo; vacío → se crea sin documento.
- **MX RFC: el verificador ya no bloquea** (25-oct, igual que el API): formato, fecha y genéricos siguen obligatorios; un RFC con el verificador mal se envía y el API lo deja «no verificado» (Ajustes muestra «Sin verificar»). `checkDigitMismatch()` nuevo; el aviso de formato de MX ya no habla del verificador (es/en/it).
- **`utils/taxIds.js` = `TaxIds.java` del API 1.15.0**, misma normalización (sin espacios, puntos ni guiones, en mayúsculas; las letras, «&» y «Ñ» se quedan) y mismos algoritmos: PE RUC (módulo 11, prefijos **10, 15, 17, 20**: el 16 ya no), AR CUIT, CL RUT con K, CO NIT (pesos DIAN), EC RUC, UY RUT, ES NIF/NIE/CIF, MX RFC con homoclave (`MX_ENFORCE_CHECK_DIGIT`), VE RIF, GT NIT, PY RUC, DO RNC (con su lista de excepciones), SV NIT; solo formato BO, CR, PA, HN, NI y el resto. Sin imports, para probarlo con node. Los textos traducidos (etiqueta, ayuda, mensajes) pasan a `utils/taxIdText.js`.
- **`npm test`** (`node --test`, sin dependencias nuevas): recorre la tabla de casos del API (`src/utils/__fixtures__/tax-ids.json`, copia de `src/test/resources/tax-ids.json`) más los tests sueltos de `TaxIdsTest`: **131 casos, los mismos que en Java, todos en verde**.
- **Registro**: validación en el cliente con el algoritmo del país y su mensaje (el mismo que el 400 del API: «Este RUC no es válido: son 11 dígitos, empieza por 10, 15, 17 o 20…», «Este NIT no es válido: escríbelo con el dígito de verificación (DV)…»), el documento se manda normalizado y el texto del campo dice para qué es: «El RUC de tu negocio (11 dígitos). Lo usamos para identificar tu empresa.», «El NIT de tu negocio…», «El NIF de tu negocio…» (con la longitud cuando es fija: PE, AR, EC, UY, HN).
- **Documento repetido** (409 `DUPLICATE_TAX_ID`): el mensaje del API tal cual bajo el campo («Este RUC ya tiene una cuenta en Eazy Stock. Si es tuyo, inicia sesión o escríbenos.»), también en Ajustes.
- **Documento que ya usó su prueba** (`setupPending: true` en el AuthResponse): tras registrarse va a **Ajustes › Tu plan** con el aviso «Este RUC/NIT/NIF ya usó su periodo gratis. Elige tu plan para continuar.»; la franja de arriba dice lo mismo en lugar de «Tu prueba terminó». El aviso se guarda por negocio y desaparece cuando el plan deja de estar en solo lectura.
- **Ajustes › Mi negocio**: el campo se rotula con el documento del país (sin el «Tipo de doc.» de texto libre: el tipo sale del país), se valida como el API (solo si cambian el documento o el país) y se guarda normalizado. Bajo el número, discreto: «Verificado con SUNAT: RAZÓN SOCIAL · ACTIVO / HABIDO» o «Sin verificar · Tu cuenta funciona igual.» (hoy siempre lo segundo: no hay proveedor conectado).
- **Super admin › Negocios**: misma validación por país y documento normalizado; al cambiar el país se propone su tipo (NIF, RIF, RNC, RTN añadidos a la lista).
- Textos es/en/it (`dict/taxIds.js`); fuera las llaves viejas del RUC de 11 dígitos «empieza por 10 o 20».

## 1.21.0 — 2026-10-24 (borrado de cuenta; sube junto al API 1.14.0)
- **Ajustes › Eliminar mi cuenta** (dueño y empleado; BOSS/SUPER_ADMIN no la ven): confirmación escribiendo la contraseña (400 `WRONG_PASSWORD` → «La contraseña no es correcta.») y el aviso de los **30 días** (en ese tiempo nadie usa la cuenta; volver a entrar la reactiva). Textos distintos: el dueño borra su cuenta, su(s) negocio(s) y todos los datos, y su suscripción se cancela al momento; el empleado solo su usuario (sus ventas se quedan en el negocio). Con su ayuda (HelpDrawer). `POST /api/me/account/deletion` → la sesión se cierra en local (`endSessionLocally`: el API ya revocó los tokens, no se llama a `/auth/logout`) y el login muestra «Pediste eliminar tu cuenta» con la fecha de `deletionScheduledAt` (va en sessionStorage, sobrevive a una recarga).
- **Login**: si el AuthResponse trae `accountReactivated: true`, aviso «Cancelamos el borrado de tu cuenta. ¡Qué bueno verte de nuevo!»; un empleado con 403 `BUSINESS_PENDING_DELETION` ve «Este negocio está en proceso de baja.». `login()` del AuthContext devuelve ahora el AuthResponse.
- **Página pública `/eliminar-cuenta`** (alias `/delete-account`) para Google Play: cómo pedirlo (app, web o kontakt.eazylife@gmail.com), qué se borra (dueño / empleado), en cuánto tiempo (30 días) y cómo cancelarlo (volver a entrar). Prerenderizada, en `sitemap.xml` y en la lista de páginas públicas de `index.html`; enlazada desde el pie de la web, la Política de privacidad y Preguntas.
- Textos es/en/it (`dict/accountDeletion.js`).

## 1.20.1 — 2026-10-24 (sube junto al API 1.13.1)
- **Brasil fuera** de «¿Dónde está tu negocio?» y de la lista de países del negocio (por ahora la app es en español). Los teléfonos de clientes siguen aceptando +55.

## 1.20.0 — 2026-10-24 (multi-país LatAm + España y medios de pago por negocio; sube junto al API 1.13.0)
- **Registro por país**: primer paso «¿Dónde está tu negocio?» con los países de `GET /api/countries` (respaldo local en `utils/countries.js` si el API no responde), preseleccionado por `navigator.languages` (es-CO → Colombia, es-ES → España; sin región o no soportado → Perú). Luego el formulario con la moneda del país propuesta, la etiqueta del documento fiscal (RUC, NIF, NIT, CUIT…) y el prefijo de WhatsApp del país. Se ve qué medios de pago trae el país.
- **Formato del negocio en toda la app**: el AuthContext toma de `/auth/me` `currencySymbol`, `currencyDecimals`, `locale`, `dateFormat` y el país. `formatAmount` muestra los decimales del negocio (0 en CLP/COP/PYG) y `formatPrice` al menos esos y hasta 6 si el precio los tiene; las fechas usan el locale del negocio en español (es-ES, es-CO…) y día/mes en inglés (en-GB); `formatNumericDate` sigue el `dateFormat` (dd/MM/yyyy). Llega a los PDFs (cotización/presupuesto, nota de pedido, estado de cuenta, pedido al proveedor) y a los mensajes de WhatsApp (el prefijo del negocio si el número no lo trae, como ya hacía `phone.js`). El documento del proveedor se rotula con el del país (NIF en España) y el `TAX_ID` genérico del API se muestra con la etiqueta del país.
- **Nueva venta**: los botones de «¿Cómo pagó?» son los medios ACTIVOS del negocio (`GET /api/payment-methods`, en su orden) y la venta manda `paymentMethodId` (y el nombre, para un API anterior). Fuera los medios guardados en localStorage y el «Otro…» de texto libre; los borradores viejos con nombre se casan con el medio de ese nombre. Si el dueño lo desactivó mientras se cobraba (400 `PAYMENT_METHOD_INACTIVE`) se recarga la lista y se pide elegir otro. Si el API todavía no tiene medios, se usan los del país sin id.
- **Historial de ventas**: el filtro por medio de pago es la lista del negocio (también los desactivados, en gris) y filtra con `?paymentMethodId=`; «Fiado» sigue igual. Cierre de caja con el nombre actual que manda el API, el ícono del efectivo por `cash` y la clave por `paymentMethodId`.
- **Ajustes › Medios de pago** (solo el dueño, con su ayuda): renombrar, agregar, activar/desactivar, ordenar con flechas o arrastrando la fila y borrar los que nunca se usaron (409 `PAYMENT_METHOD_IN_USE` → «Ya se usó en ventas: desactívalo»); el efectivo no se desactiva ni se borra.
- **Español de España**: con un negocio de España (o sin sesión con el navegador en es-ES, y en el registro al elegir España) se dice «móvil», «ordenador» y «presupuesto(s)» en lugar de «celular», «computadora» y «cotización(es)». Capa `src/i18n/esES.js` sobre las llaves en español (reglas con artículo y concordancia + frases enteras donde cambian pronombres y adjetivos), sin duplicar diccionarios; `node scripts/es-es-review.mjs` vuelca los 102 textos afectados con su versión. La bandera del selector de idioma pasa a 🇪🇸.
- Sin «S/» ni «Yape/Plin» fijos fuera de textos de ayuda, landing y legales: el gasto «Yape / Plin» se lee «Billetera digital» fuera de Perú, «Yape y transferencias no están en el cajón» → «los demás medios», el total vacío del gasto con la moneda del negocio. Países nuevos en Ajustes: Costa Rica, Rep. Dominicana, El Salvador, Guatemala, Honduras, Nicaragua, Panamá. Textos es/en/it (`dict/countries.js`).

## 1.19.0 — 2026-10-24 (el vendedor anota lo que llega sin ver precios; sube junto al API 1.12.0)
- **«Anotar lo que llegó»** en Stock para el vendedor con «Recibir mercadería» (antes el permiso no le dejaba hacer nada): proveedor, productos (buscador o escáner) y cantidades; ni costo, ni total, ni contado/crédito, ni deuda del proveedor. `SupplierReceiptModal simple` → `POST /api/receipts/simple`. Crear un producto al vuelo solo con «Gestionar productos». Borrador propio en localStorage.
- **El dueño le pone el costo**: franja ámbar en Stock «N entradas esperan su costo» → Recepciones filtradas («Solo sin costo»), chip «falta el costo» en la lista y, en el detalle, «Ponerle el costo» (`ReceiptCostPanel`: costo por producto precargado con su precio de compra, total autocalculado y editable, contado/crédito, factura con el chequeo de repetidas) → `POST /api/receipts/{id}/cost`. Sin costo no se puede «Devolver productos». Aviso nuevo `RECEIPT_COST_PENDING` en la campana («Falta el costo»), que abre esa recepción (`/stock?tab=receipts&receipt=<id>`).
- **El vendedor no ve un solo importe en Recepciones**: sin columna Total ni Modalidad (ahora «Estado»), sin filtro de contado/crédito, sin P. unit./Subtotal ni total en el detalle. El API ya no se los manda (antes los veía en la web: «Casco · S/ 15»).
- Empleados: la ayuda de permisos explica la entrada simple. Textos es/en/it.

## 1.18.0 — 2026-10-23 (avisos al teléfono; sube junto al API 1.11.0)
- **El tiempo real va con sesión**: el API ya no deja escuchar el WebSocket sin token. `wsClient` manda `Authorization: Bearer` en el CONNECT de STOMP (lo lee de localStorage en cada reconexión) y `useBusinessSocket` reconecta en cuanto hay token nuevo (renovado en `api.js`, login o cambio de negocio, evento `eazystock:token`); si el API responde «SESSION_EXPIRED» al conectar, fuerza la renovación. **Sin esta versión la web pierde las ventas en vivo con el API 1.11.0.**
- **Token caducado → 401**: el API responde ahora 401 `{code: SESSION_EXPIRED}` (antes 403 vacío, y la web no renovaba la sesión: «Error al guardar» hasta recargar). `api.js` ya renovaba con 401; no hizo falta tocar la lógica.
- **Avisos nuevos en la campana y en Notificaciones**: «Stock bajo» (icono rojo, cuando un movimiento deja el producto bajo su mínimo) y «Por vencer» (morado, 9:00 del negocio: vence hoy, mañana o en 7 días). Título y cuerpo traducidos es/en/it.
- **Tocar un aviso abre su sitio**: venta → su detalle (`/sales?sale=<id>`), nuevo stock → movimientos del producto, stock bajo → ficha del producto (dueño) o Inventario › stock bajo, por vencer → ficha del producto o Reportes › Por vencer. Los avisos viejos sin `entityId` abren la lista. Productos abre `?edit=` también si ya estabas en la página.

## 1.17.0 — 2026-10-22 (listo para cobrar: cuentas y legales; task 1112)
- **¿Olvidaste tu contraseña?** en el login → `/olvide` (mensaje neutro) → correo → `/restablecer?token=` (nueva contraseña ×2 con ojito). Alias /forgot y /reset.
- **Confirma tu correo**: `/verificar?token=` y franja discreta en la app («Confirma tu correo… · Reenviar», se cierra por sesión) para cuentas sin verificar. Pagar con tarjeta exige el correo confirmado.
- **Términos y condiciones** en `/terminos` (alias /terms, /agb, /condiciones), español vinculante + inglés y alemán: renovación, cancelación, reembolsos, solo lectura al vencer, promo y fundadores, cobro el 15, sin factura SUNAT, borrado por correo, ley alemana. Prerenderizada y en el sitemap.
- **Privacidad**: sección «Pagos (Stripe)» en alemán, español e inglés; actualizada al 22-oct-2026.
- Enlace «Términos» en el pie de la landing, del registro y de Impressum/Privacidad; en el registro, «Al crear la cuenta aceptas los Términos y la Política de privacidad».

## 1.16.3 — 2026-10-21 (dark mode con contraste de verdad; Frank, task 1094)
- **Divisores**: en oscuro las líneas de TODAS las listas («Pide tu atención», «Stock bajo», movimientos, notificaciones, fondo de caja…) se quedaban casi blancas (#f3f4f6). Causa: el selector que genera Tailwind para `divide-*` (`> :not([hidden]) ~ :not([hidden])`) pesa más que el override viejo (`> * + *`), que nunca ganaba; `divide-gray-50` ni estaba mapeado. Ahora van en #374151 / #4B5563.
- **Caja «Debe haber en el cajón ahora»** (Dashboard): el fondo `bg-emerald-50/70` no tenía regla en oscuro → verde pastel con texto claro encima, invisible. Mapeadas todas las variantes con opacidad que faltaban (`bg-emerald-50/60|70`, `bg-amber-50/60`, `bg-orange-50/70`, `bg-gray-50/40|80`, `bg-gray-200/70`, `text-emerald-700/70`, `text-blue-700/70`).
- **Precio variable en Nueva venta**: la línea del carrito con precio por definir (`bg-orange-50/70` + `border-orange-300`) quedaba clara en oscuro → naranja oscuro translúcido con borde a juego. Bordes/rings 300 de «seleccionado» (`border-blue-300`, `border-emerald-300`, `ring-blue-300/60`, `ring-slate-200`) también.
- **Hover/focus**: `hover:bg-gray-200`, `hover:bg-blue-200`, `focus:bg-white`, `hover:text-gray-700`… ponían texto oscuro sobre oscuro o un parpadeo blanco al pasar el mouse. Mapeados todos.
- Auditoría automática de clases claras sin regla oscura: 0 pendientes.

## 1.16.2 — 2026-10-20
- La tarjeta de precios (con la cuenta regresiva) vuelve a la malla sola, sin corrientes (Frank).

## 1.16.1 — 2026-10-20
- Pie sin las corrientes (Frank: «too much, antes estaba bien»).

## 1.16.0 — 2026-10-20 (navbar con submenús, «Un día» en línea de tiempo, paso 2 concreto, cuenta regresiva, corrientes en todo lo oscuro; Frank, task 1042)
- **Navbar**: píldora con las páginas y **«Inicio» y «Funciones» despliegan un panel** (icono + nombre + una línea) con las secciones de cada página (Inicio: rubros, beneficios, un día, cómo empezar, de dónde sale, precios; Funciones: vender, caja, fiado, pedidos, importar, todas). Se abre al pasar el mouse o con un clic, se cierra con Escape, al navegar o al salir; en el celular, acordeón. «Probar gratis» en 3D. Anclas nuevas `#rubros`, `#un-dia`, `#precios`.
- **«Un día con Eazy Stock»**: sección oscura con **línea de tiempo del día** (8:00 vende · 12:30 fiado · 17:00 pedido · 20:00 cierre): el punto recorre las horas y la ficha de ese momento se enciende; con el mouse manda la señalada. Iconos **centrados** en baldosa clara.
- **«Cómo empezar»**: tres tarjetas con iconos propios centrados (fuera los degradados) y textos en cristiano («Pones el nombre de tu tienda y listo…»). **Paso 2 concreto**: «Trae tu lista de productos, como la tengas» + banda «Como la tengas» con Excel/CSV · Word/PDF · Foto del cuaderno · Por WhatsApp, «si no es Excel lo cargamos nosotros en 24–48 h, sin costo» y enlace a /funciones#importar.
- **Precios**: **cuenta regresiva** de lo gratis (días · horas · min · seg hasta la medianoche de Lima del 15-dic); desaparece sola al terminar la promo.
- **Corrientes del fondo** (`HeroBackdrop` con `id` y `paths`; trazados en `landing/streams.js`): en el CTA final pasan **por detrás de los botones**, no del texto (`STREAMS_CTA`); y van por los bordes (`STREAMS_EDGES`) en todas las zonas oscuras: «Un día», tarjeta de precios, pie, «Para quién», franja de Beneficios y cabecera de las páginas interiores.
- Diccionario `landing6.js` (en/it).

## 1.15.1 — 2026-10-20 (retoques de Frank)
- Carrusel: fichas más chicas (`clamp(260px, min(48vh, 80vw), 480px)` de alto) y fuera el chip «Aquí nació Eazy Stock».
- Beneficios: hoja de cuaderno sobria y más real (papel casi blanco con rayas grises, grano leve y sombra del lomo; sin margen rojo ni sello), los iconos van **sin baldosa** en las dos caras (azul noche sobre el papel, azul claro sobre la ficha), y la ficha de la app es un azul noche **un punto más claro con luz arriba y bisel** (`.lp-appcard`).
- Textos: la frase de la ferretería se dice una sola vez (en «De dónde sale»); «Para todo tipo de negocio» ahora dice «Vendas lo que vendas: aquí entra tu mercadería, salen tus ventas y queda claro cuánto ganas. Desde el primer día.» y Beneficios «Caja que cuadra, fiado que se cobra y stock que no se acaba. Así se nota Eazy Stock en el día a día.» (fuera «No es una lista de botones…»).

## 1.15.0 — 2026-10-20 (carrusel de borde a borde + Beneficios que giran; Frank, task 1040)
- **«Para todo tipo de negocio» v3**: las fotos ya no van centradas en un contenedor: un **carrusel lento de borde a borde** de la pantalla (Frank: «que las fotos toquen los lados»), que se mueve solo a 26 px/s, **se queda quieto al pasar el mouse o al tocar en el celular** y muestra la frase de la ficha; se puede arrastrar con el mouse o el dedo. El foco sigue pasando ficha por ficha, **sin la barrita de tiempo** (Frank no la quiso). Las 10 fotos (Celulares incluida). `prefers-reduced-motion` → carril nativo sin movimiento.
- **Beneficios con vuelta**: cada beneficio es una **tarjeta que gira en 3D**: por delante, una **hoja de cuaderno** (rayas, margen rojo, letra a mano Caveat autoalojada, sello «ANTES») con el problema; por detrás, la ficha oscura de la app con el icono **centrado**, el chip y lo que hace Eazy Stock. Entra en pantalla con el cuaderno y al segundo y medio **giran solas**; interruptor «Antes | Con Eazy Stock» arriba para girar todas, y clic/Enter en una tarjeta para girar solo esa. Fuera los bloques planos rojo/verde.
- `public/fonts/caveat-latin.woff2` (Google Fonts, autoalojada), `landing5.js` («Toca una tarjeta para darle la vuelta»).

## 1.14.0 — 2026-10-20 («Para todo tipo de negocio» v2: fotos de inventarios por rubro; Frank, task 1040)
- **Texto honesto**: ya no dice que «hoy ordena bodegas, farmacias, librerías…» (hoy solo la usa la ferretería; el marketing recién empieza). Ahora: «Lo construimos dentro de una ferretería de barrio en Perú y está hecho para bodegas, farmacias, librerías y lo que tú vendas».
- **Fuera los iconos simples**: un **mosaico grande** (`landing/BusinessTypes.jsx`, ancho `max-w-7xl`) con una **foto completa por rubro**, generadas con IA (FLUX.1-schnell): solo el inventario de cada negocio, sin personas ni letreros. Ferreterías y Bodegas ocupan el doble (2×2); en tablet dos columnas, en móvil un carril deslizable con fichas de 78 vw.
- **Vivo sin tocarlo**: cada foto respira (Ken Burns lento, 18 s, alternado), un foco recorre las fichas cada 2,6 s mostrando la frase de cada rubro (solo mientras la sección está en pantalla) y la barrita azul marca el tiempo; al pasar el mouse, la ficha en foco es la tuya. `prefers-reduced-motion` lo apaga. Chip «Aquí nació Eazy Stock» en Ferreterías.
- Frases por rubro con solo funciones reales (decimales, vencimiento, códigos, fiado, cierre de caja, cotización por WhatsApp, foto por producto). Se mantiene «¿Tu rubro no está?…».
- Fotos autoalojadas en `public/business/*.webp` (800×1000, ~150 KB cada una, `loading="lazy"` salvo las tres primeras). Diccionario `landing5.js` (en/it); fuera la frase vieja de `landing4.js`.

## 1.13.0 — 2026-10-20 (landing v2: iconos propios, para todo tipo de negocio, fondo liviano; Frank, task 1017)
- **Fuera la sección de números** («7 reportes · 14 permisos · 3 idiomas · 6 decimales»: no le decían nada a nadie y sonaban a ferretería). En su lugar, **«Para todo tipo de negocio»**: diez rubros con icono propio (ferreterías, bodegas, farmacias, abarrotes, librerías, repuestos, ropa, veterinarias, cafeterías, celulares) y «si anotas en un cuaderno, también es para ti».
- **Iconos propios de Eazy Stock** (`landing/icons.jsx`): un solo trazo redondeado y un punto de acento azul, siempre dentro de la baldosa azul noche `IconTile`. Reemplazan los cuadrados con degradado de colores en Beneficios, «Un día con Eazy Stock», Para quién y los rubros. El chip «Hasta 6 decimales» pasa a «Se corrige al vender».
- **Fondo del hero mucho más liviano** (iba lentísimo en PCs con muchas pestañas): las tres manchas `blur-[160px]` pasan a un solo div con degradados radiales, las corrientes ya no usan `feGaussianBlur` (el brillo es un segundo trazo ancho y tenue) y hay 6 partículas en vez de 9. Mismo aspecto.
- Diccionario `landing4.js` (en/it).
- **Regla post-promo** (task 1018): tras el 15 de diciembre la web dice «1 mes gratis, sin tarjeta» y «el segundo mes a mitad de precio» (FAQ, ofertas, registro, login, precios y SEO); durante la promo no cambia nada. Constantes `TRIAL_DAYS = 30`, `AFTER_PROMO_DISCOUNT_PERCENT/MONTHS` en `plans.js`, `afterPromoLine()`, diccionario `promo2.js` (en/it). Arreglados el subtítulo de #precios y la meta de /planes, que seguían diciendo «gratis hasta el 15-dic» sin rama post-promo.

## 1.12.2 — 2026-10-20
- /planes: la tabla comparativa se mostraba con scroll interno y las últimas filas escondidas (la regla global de cabecera fija para las tablas de la app le ponía tope de alto). Clase `lp-table` sin tope.

## 1.12.1 — 2026-10-20 (planes definidos; Frank, task 1016)
- **Pro = hasta 3 negocios y 20 trabajadores** (ya no «ilimitados»); AI sigue sin límite. Textos de /planes, Inicio, Ajustes, Mis negocios, FAQ y JSON-LD al día.
- **Funciones por plan, con «Pronto» en lo que no está** (`PLANS[].features` acepta `{ text, soon }`; `COMPARE` acepta `'soon'` y `{ text, soon }`; chip `SoonMini`): apps Android/iOS (todos), boleta y factura electrónica SUNAT (Pro y AI), IA de prueba en Basic y Pro (10 ventas por voz al mes + 1 consejo de oferta por semana), y en AI ventas por voz sin límite, «pregúntale a tu negocio», consejos de ofertas diarios, promociones por WhatsApp y análisis. Diccionario `plans2.js` (en/it).

## 1.12.0 — 2026-10-20 (onboarding del catálogo + precios nuevos y períodos; tasks 1014/1015)
- **Crear producto al vuelo desde Nueva venta** (Frank, 20-oct, task 1014): si la búsqueda no encuentra nada, botón «Crear «…» y vender ahora»; si se escanea un código desconocido, se abre el mismo modal con el código ya puesto (`components/products/QuickProductModal.jsx`: nombre, precio, unidad). Se crea de verdad (`POST /products/quick`), entra al carrito y se cobra aunque no tenga stock (queda negativo). La tarjeta lo muestra con la etiqueta ámbar «Por completar»; las validaciones de cantidad no lo topan al stock.
- **Productos**: atajo «Por completar» (`?quick=1` desde el Dashboard) y etiqueta en cada fila; al editarlo deja de estar marcado.
- **Dashboard**: «Pide tu atención» suma «productos por completar» y, si el catálogo está vacío, la franja «Carga tu catálogo, o empieza vendiendo» lleva a la bienvenida.
- **Precios nuevos** (Frank, 20-oct, task 1015): Basic S/ 36 · Pro S/ 79 · AI S/ 139 al mes; fuera de Perú US$ 9.90 · 22.90 · 39.90. Soles si el navegador está en español (Perú o sin región), dólares en el resto (`siteCurrency()`); en la app, por el país del negocio. `landing/plans.js` guarda los totales por período en `prices.PEN/USD` (tabla de Frank) con `periodPrice`, `perMonth`, `savings`, `fmtMoney`.
- **Tres períodos con selector** (Mensual · Trimestral −10 % · Anual −20 %) en /planes, en Precios del Inicio y en Ajustes › Tu plan: cada tarjeta muestra el precio por mes, el total de una vez y el ahorro frente al mensual. Desaparece el «año = 10 meses». Ajustes › Tu plan paga con tarjeta mensual, trimestral o anual con el total en el botón y la moneda del negocio.
- **Plan AI «Llega pronto»**: chip y botón apagado en las tres pantallas; sus funciones siguen listadas; FAQ nueva. JSON-LD con los planes. Diccionario `pricing2.js` (en/it).
- **/bienvenida** (`pages/WelcomePage.jsx`), a donde cae toda cuenta recién registrada: tres puertas — Sube tu Excel o CSV (importador), Lo cargamos nosotros (WhatsApp con mensaje prellenado con nombre y negocio, o correo) y Empieza vendiendo (Nueva venta); nota «Pronto: foto del cuaderno o PDF con IA». Textos es/en/it en `dict/onboarding.js`.

## 1.11.5 — 2026-10-20 (corrientes también en el celular; Frank)
- `Streams` es ahora un componente con `paths`/`viewBox`; en el celular se pinta una versión vertical propia (`STREAMS_MOBILE`, lienzo 390×1150) con tres corrientes por las franjas libres del texto, más finas (1.25) y con menos brillo, al 80 %. El texto sigue legible (comprobado a 390 y 430).

## 1.11.4 — 2026-10-20 (hero cerrado: corrientes completas, botones 3D, fondo también en el CTA final; Frank)
- **Tres corrientes con inicio y fin**: nacen fuera del borde izquierdo, cruzan todo el ancho y mueren fuera del derecho, esfumándose en ambos extremos (degradado en `userSpaceOnUse`). Ya no «se quedan a la mitad». Siguen solo en escritorio.
- **Botones con cuerpo 3D** (`.lp-btn-3d` azul con luz arriba, bisel y base de sombra; `.lp-btn-3d-ghost` oscuro); al pasar se levantan, al pulsar se hunden. En el hero y en el CTA final.
- **Sección final antes del pie** con el mismo `HeroBackdrop` (malla + esfumaturas + corrientes), sin los anillos que latían ni los orbes de colores; botones 3D.

## 1.11.3 — 2026-10-20 (hero: móvil legible, animación más grande, fondo simple; Frank)
- **Celular**: las corrientes del fondo pasaban por detrás del texto y no dejaban leer → el SVG solo se pinta desde lg; en el celular quedan la malla y las esfumaturas.
- **Animación más grande en escritorio**: columnas 42 / 58 (ya no 50/50), contenedor hasta 96 rem y la ventana del producto crece hasta 1.3× (antes tope 1×): ~715 px a 1440, ~800 px a 1920. Titular sigue en 3 líneas (`min(3.6rem, 2.5vw)`).
- **Fondo v4, simple** («muy cargado, los círculos no me gustan, la malla me gustaba, esfumaturas»): vuelve la malla con esfumatura más amplia, tres manchas de color difuminadas (azul arriba a la derecha, índigo abajo a la izquierda, celeste al centro) y solo dos corrientes curvas que entran desde el borde izquierdo hacia la ventana con 6 puntos viajando. Sin anillos. Quedó pensado para reutilizarlo en todas las webs.

## 1.11.2 — 2026-10-20 (hero: aire y fondo abstracto, Frank)
- Más espacio entre el texto y la animación (`lg:gap-16 xl:gap-24`, columnas 46/48); el titular sigue en 3 líneas (`min(3.6rem, 2.7vw)`).
- Fondo SVG v3, **abstracto**: fuera la línea con ángulos de 90° y las cajas isométricas («¿qué es eso?»). Ahora son corrientes curvas que nacen fuera del borde izquierdo, fluyen hacia la ventana del producto (todo converge en un solo lugar que lo gestiona) y salen por la derecha, con puntos que viajan por ellas (`animateMotion` + `mpath`) = los productos vendiéndose; degradado por corriente, brillo y el halo de anillos con satélites. Con `prefers-reduced-motion` las corrientes salen dibujadas y sin partículas.

## 1.11.1 — 2026-10-20 (retoques del hero, Frank)
- Bajada: «…cobra el fiado, te muestra qué se vende, y mucho más.» (es/en/it).
- Titular en **tres líneas máximo** en escritorio: cada línea no se parte (`whitespace-nowrap` desde lg) y el tamaño va con el ancho (`min(3.6rem, 2.95vw)`); columnas 50/50. Comprobado en ES y EN a 1280, 1440 y 1920.
- Fondo SVG **visible de verdad** («no lo veo para nada»): anillos como halo alrededor de la ventana del producto con satélites que orbitan, brillo (`feGaussianBlur`), línea de ventas que sube por encima del titular con sus puntos, estantes isométricos en las esquinas libres; trazo más grueso y claro, sin la cuadrícula encima.

## 1.11.0 — 2026-10-20 (hero nuevo de la landing, Frank 20-oct; task 1011)
- **Hero a pantalla completa** (`min-h-[100svh]`): al entrar no se ve nada de la sección siguiente. Titular nuevo «Tu negocio, bajo control. Gestiona, automatiza y vende más.» y bajada que vende más ventas, no solo orden (lo que antes vivía en el cuaderno ahora trabaja para ti… y crece junto con tu negocio). Píldora con la promo (gratis hasta el 15 de diciembre). Debajo del CTA, lo que viene: IA integrada pronto, apps Android/iOS ya casi, reportes que te dicen qué vender más, sin tarjeta + te ayudamos a cargar tus productos.
- **Tour animado del producto en bucle de 12 s** (`landing/HeroTour.jsx`) en vez de la captura estática: el cursor recorre el Dashboard (ingresos de hoy, pide tu atención), abre Ventas › Nueva Venta en el **menú real** de la app (mismos grupos y estilos que `layouts/Sidebar.jsx`), escanea tres productos, cobra con Yape y luego abre Reportes › Balance (cierre de caja por medio + ganancia del mes). Las fichas flotantes cambian según la pantalla y solo aparecen cuando hay algo que decir (entrada/salida suave). El cursor se posiciona midiendo el DOM (`data-tour`), así no se desalinea. Se escala al ancho disponible (ResizeObserver), solo corre cuando se ve, y con `prefers-reduced-motion` (y en el prerender) se queda quieto en el Dashboard.
- **Fuente nueva: Inter Tight** (autoalojada, OFL) en los titulares de toda la web pública; fuera Bricolage Grotesque (Frank: «no me gusta para nada; la de los negocios fancy, tipo Arial pero más alta y con menos curvas»). Mismo tipo que la web de la E.L.C.
- **Colores sobrios**: fuera el degradado celeste/verde/ámbar de los titulares («parecía infantil»); blanco + gris + un solo azul. `GlowOrbs` queda en azul (afecta también a las cabeceras de /funciones, /para-quien, /planes y /preguntas). El CTA final también sin degradado.
- **Fondo del hero con SVG animado** (`HeroBackdrop`, como en Eazy Finance y Eazy Habit): anillos punteados que giran despacio, estantes isométricos que se dibujan solos y una línea de ventas que sube, en una sola tinta.
- Lo que viene (/preguntas): «Apps para Android e iOS» pasa a **Ya casi**; «Inteligencia artificial» pasa a **IA integrada · Pronto**. OG/Twitter title con el claim nuevo. Traducciones en/it en `dict/hero.js`. Se borra el `AppMockup` viejo y las fuentes Bricolage.

## 1.10.1 — 2026-10-19
- Ajustes › Tu plan: el precio con decimales se muestra tal cual (S/ 19.50, no «S/ 20»). /planes: sin el «sin tarjeta» repetido bajo el selector mensual/anual.

## 1.10.0 — 2026-10-19 (promo de lanzamiento, RUC obligatorio, cobro el 15; tasks 1001-1003)
- **Gratis hasta el 15 de diciembre, sin tarjeta** en toda la web pública (Inicio, /planes, login y registro) y en la app: `plans.js` tiene `PROMO_FREE_UNTIL`, `FOUNDERS_LIMIT`, `BILLING_DAY`, `promoActive()`, `promoVars()` y `trialLine()`; cuando pase la fecha, los textos vuelven solos a «14 días gratis». La oferta «{pct} % de descuento» pasa a ser «Los primeros 50 negocios pagan la mitad 6 meses» y la FAQ explica hasta cuándo es gratis, qué ganan los primeros 50 y que se cobra el 15 de cada mes.
- **Registro con RUC obligatorio**: campo «RUC» (o la identificación fiscal del país: CUIT, RUT, NIT, RFC…) con validación en el navegador (`utils/taxIds.js`, mismo algoritmo SUNAT del BE) y errores del BE bajo el campo (inválido, repetido → «Inicia sesión»). El panel izquierdo muestra si aún hay lugar entre los primeros 50 (GET /api/plans, `foundersAvailable`), nunca la posición.
- **Ajustes › Tu plan**: tarjeta «Primeros 50: Sí / No» (fundador: mitad de precio 6 meses y precio bloqueado); la prueba dice «Gratis hasta»; el pago con tarjeta explica que el primer cobro es el 15 tras el período gratis y luego cada 15. Banner: «Gratis hasta el {fecha}: te quedan {n} días» cuando la prueba es larga.
- **Boss › Suscripciones**: chip «Fundador» y casilla para marcarlo o quitarlo.
- Traducciones en/it en `dict/promo.js`.

## 1.9.0 — 2026-10-19 (nota de pedido, pedido de William; task 989)
- **Nota de pedido desde el detalle de una venta.** Para el cliente que compró pero no quiere factura: en «Detalle de venta» (Ventas, Reportes y ficha del cliente) el botón «Nota de pedido» abre la botonera Descargar PDF · WhatsApp · Correo · Imprimir. El documento lleva el negocio con su RUC (si lo tiene en Ajustes), quién atendió, el cliente de la venta (con su teléfono y correo si está asociado), la fecha, el número `NP-AAAAMMDD-XXXX` (fecha de la venta + inicio de su id, estable para reimprimir), las líneas con cantidad, precio y subtotal, el subtotal y descuento si lo hubo, el total cobrado y cómo pagó (o «al fiado»). En el celular el PDF va adjunto a la hoja de compartir; en escritorio se descarga y se abre WhatsApp con el mensaje listo.
- Un solo molde para cotización y nota de pedido: `quotePdf.js` (`buildDocPdf` + `DOC_KINDS`), `printQuote.js` (`printDoc`) y `shareQuote.js` (`shareDocWhatsApp/Email`, `docMessage`) aceptan `kind`; `QuoteActions` recibe `kind`. Las cotizaciones siguen igual (mismas funciones exportadas). Línea de RUC también en la cotización cuando el objeto la trae.
- Hook `useMyBusiness` (GET /api/me/business) en `useMyBusinesses.js`. Traducciones en/it en `sales.js`.

## 1.8.0 — 2026-10-16 (antes de ir a por más usuarios: legales, feedback real, importación, landing con personalidad; tasks 934-940)
- **Impressum en tres idiomas** (task 934): `/impressum` ya cambia de idioma como la Datenschutz (pestañas Deutsch / Español / English). El alemán sigue siendo el único texto con valor legal (el que dictó el asesor); español e inglés son traducción de cortesía y lo dicen en un aviso. `LangTabs` y `useLegalLang` compartidos por las dos páginas legales.
- **Fuera el testimonio inventado** (task 935). En su lugar, la sección «De dónde sale» (`OriginStory`, en Inicio y en Para quién): quiénes somos (dos hermanos desde Berlín), dónde se construyó (una ferretería de barrio en Perú) y seis cosas reales que pidió el mostrador y hoy están en la app (fondo de caja, 6 decimales, devolución al proveedor, fusionar repetidos, estado de cuenta por WhatsApp, corregir el precio al vender). WhatsApp y correo directos: «te contestamos nosotros, no un bot».
- **Landing con más personalidad** (task 938, primera pasada): tipografía propia para los titulares de la web pública (Bricolage Grotesque, autoalojada en `public/fonts`, sin Google Fonts por la Datenschutz; clase `.lp-display` en el hero, los `SectionHead`, el `PageHero` y el CTA final). Chip del hero «Nacido en una ferretería de barrio».
- **Importación — «lo cargamos nosotros»** (task 939): la sección de importar de Funciones ofrece mandar fotos del cuaderno o el PDF del proveedor por WhatsApp y que lo dejemos cargado en 24–48 h.
- Diccionario `landing3.js` (en/it) para todo lo nuevo.
- **Ajustes › «Tu opinión»** (task 936, visible para todos los roles, ancla `/settings#feedback`): 5 estrellas, chips Idea / Problema / Me gusta / Otro, mensaje, «Pueden escribirme por WhatsApp sobre esto» y la lista «Lo que ya nos contaste» con estado (Enviado / Leído / Respondido) y la respuesta de Frank resaltada.
- **Boss › Feedback** (`/boss/feedback`): cabecera con nuevos, total y promedio de estrellas, pestañas Nuevos / Todos, tarjetas con el comentario completo, WhatsApp directo al negocio y modal para responder, anotar y asignar recompensa (que se aplica a mano en Boss › Suscripciones). Globito rojo con los comentarios nuevos en el conmutador del panel Boss. Traducciones en `feedback.js`.
- **Importar productos** (tasks 939/940): tarjeta «¿No tienes el inventario en Excel? Lo cargamos nosotros.» con envío por WhatsApp (mensaje prellenado con tu nombre y negocio) o correo; plantilla .csv descargable en tu idioma con dos filas de ejemplo y tres consejos para el primer conteo; al subir el archivo se indica qué hoja se leyó y en qué fila estaban los encabezados. Traducciones en `imports2.js`.

## 1.7.0 — 2026-10-15 (varios negocios por dueño + pago con tarjeta · frontend)
- **Mis negocios** (`/negocios`, solo dueño): la **suma total** de todas tus tiendas por moneda (ventas del período y cuántas, por cobrar, por pagar, stock al costo) con el selector de período de Reportes, y una tarjeta por negocio con sus números, «Estás aquí», **Entrar** (cambia de negocio sin cerrar sesión: tokens nuevos) y **Nuevo negocio** (país → moneda propuesta, WhatsApp); si el plan no admite más (Basic = 1) avisa y lleva a Tu plan. Entrada «Mis negocios» en el menú.
- **Cambiador de negocio** en la barra de arriba: con varios negocios, el nombre se vuelve un botón que lista las tiendas de la cuenta y «+ Nuevo negocio».
- La suscripción pasa a ser **de la cuenta del dueño** (no del negocio): Ajustes › Tu plan muestra «Negocios: n de m (plan)»; Boss › Suscripciones lista una fila por dueño con sus negocios, total de cuentas y de negocios.
- **Pagar con tarjeta (Stripe)** en Ajustes › Tu plan cuando el servidor lo tiene configurado: mensual o anual (10 meses) por plan → Stripe Checkout; con suscripción activa, «Gestionar pago y facturas» (portal). Aviso verde al volver con el pago hecho, gris si se canceló. Sin Stripe, sigue el camino manual por WhatsApp.

## 1.6.0 — 2026-10-15 (planes en serio · frontend)
- **Registro propio** en `/registro` (nombre, correo, contraseña con ojito, negocio, país con moneda propuesta, WhatsApp opcional, aceptación de la privacidad): la cuenta nace con **14 días gratis sin tarjeta** y **50 % de descuento los primeros 6 meses** (lo aplica el BE) y entra directo al panel. Todos los «Probar gratis» de la web pública llevan ahí; «Iniciar sesión» y «Ya tengo cuenta» siguen al login, que ahora dice «¿Aún no tienes cuenta? Crear cuenta gratis».
- Ofertas de /planes y de la landing actualizadas: «14 días gratis, sin tarjeta», «50 % de descuento los primeros 6 meses» y la anual; FAQ de precios y de cómo se paga (manual por WhatsApp hasta la pasarela).
- En la app: **franja de suscripción** bajo la barra (prueba y días que quedan, pago vencido en gracia, vencido = solo lectura; el empleado ve «el dueño debe activar el plan»); **Ajustes › Tu plan** (estado, fechas, precio efectivo con el descuento, las tres tarjetas con la actual marcada y cómo activar por WhatsApp o correo); aviso de **límite del plan** al crear empleados; el 402 del BE (plan no activo) muestra un toast con atajo al plan sin cerrar sesión.
- **Boss › Suscripciones**: todos los negocios con su prueba, plan, estado, precio y nota; «Pagado +1 mes», «Prueba +7 días», WhatsApp al dueño y edición completa (plan, estado, fechas, descuento, precio especial, precio bloqueado, nota). Ingreso mensual comprometido arriba.

## 1.5.0 — 2026-10-15 (legales DE)
- Fabrizio tiene ya su Partita IVA en Berlín: la web cumple la ley alemana antes de meter la pasarela de pagos. Nueva página **/impressum** (§ 5 DDG: Fabrizio Farfan · Eazy Life, Sprengelstraße 7, 13353 Berlin; § 19 UStG sin IVA; § 18 Abs. 2 MStV; sin arbitraje de consumo), en alemán tal cual la dictó el asesor.
- Nueva página **/datenschutz** (DSGVO): responsable, hosting en Contabo (UE), logs, localStorage solo técnico (sin banner de cookies), registro y cuenta, datos del negocio como encargo de tratamiento (art. 28), enlaces de WhatsApp y PDF, sin analítica, pagos (se completará con la pasarela), derechos y autoridad de Berlín. Versión alemana vinculante + español e inglés con pestañas; alias /privacidad, /privacy y /legal.
- Enlaces «Impressum · Privacidad» en el pie de la web pública, en el login y al pie de Ajustes. Prerender y sitemap de las dos páginas.

## 1.4.0 — 2026-10-10 (pedido de William)
- Nueva página **Compras y gastos** (Reportes, solo dueño): cuánto se fue en el período —mercadería recibida de proveedores (las recepciones de Stock, al costo) + otros gastos— por día, semana, mes o año (partición automática o a elección), con comparación contra el período anterior, gráfica apilada, tabla tramo a tramo, ranking «A quién le compraste» y «Otros gastos, por tipo». Arriba también lo pagado de verdad a proveedores y lo que entró al crédito.
- **Registrar gasto**: alquiler, luz/agua/internet, transporte y flete, sueldos, impuestos, mantenimiento, publicidad, útiles y bolsas u otro; cuánto, qué fue, qué día, proveedor y medio de pago opcionales, nota. Se corrigen y se borran desde la misma página. Tutorial propio. es/en/it.

## 1.3.0 — 2026-10-03
- Proveedores: la tarjeta ya no abre nada al tocar el nombre u otra parte; solo «Cuenta y pagos» y «Sus productos» llevan a su página.
- Historial de cobros: filtro por cliente (buscador). Historial de pagos: filtro por proveedor. En Stock › Movimientos, «Pagos a proveedor» respeta el filtro de proveedor de la barra.

## 1.2.0 — 2026-10-03 (pedidos de William)
- Stock › Movimientos muestra también la PLATA que no mueve stock: franja «Cobros de fiado» / «Pagos a proveedor» del período con su total, y filtros propios con la lista (fecha y hora, cliente o proveedor, monto, saldo que quedó, quién lo registró). La franja del día suma «Cobros de fiado» con atajo.
- Cuentas por cobrar y Cuentas por pagar: pestaña «Historial de cobros» / «Historial de pagos» por período (los que ya terminaron de pagar ya no se pierden).
- Login: ojito para ver la contraseña mientras la escribes.
- Proveedores: cada tarjeta con dos acciones claras, «Cuenta y pagos» y «Sus productos»; hover arreglado en modo oscuro.
- Nueva página «Análisis de proveedores» (solo dueño): quién te vende más, de quién tienes más stock (unidades y valor al costo), cuánto vendes de lo suyo y cuánto le debes, con ranking ordenable, período y tutorial.

## 1.1.0 — 2026-10-03
- La versión vive en `package.json` y se muestra en Ajustes, en el pie del menú y en el Panel Boss (junto a la del API).
- Lado Boss con el diseño nuevo: Panel Boss (franja azul con la plataforma entera, actividad por negocio en tarjetas), Negocios y Owners (cabecera, selector entre las tres, franja con cifras, buscador grande y tarjetas con acciones visibles); modales de negocio, owner y usuario sobre `EntityModal`.
- «La ruta a SaaS» horizontal: estaciones con desplazamiento lateral, enfocada en la fase actual (las demás compactas, se tocan para abrirlas); el piloto de la farmacia queda completado pero marcado como fallo.
- El dashboard del admin de plataforma ya no existe como página aparte: `/dashboard` lleva al Panel Boss.

## 1.0.0 — hasta 2026-09-29
- Todo lo anterior, incluido el rediseño completo de las páginas del dueño y del vendedor (sep-2026).
