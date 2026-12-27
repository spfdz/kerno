<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/logo-dark.svg">
    <img src="assets/logo-light.svg" width="72" height="72" alt="Logo de Kerno">
  </picture>
</p>

<h1 align="center">Kerno</h1>

<p align="center">
  <b>Tú escribe. Kerno lo ordena.</b><br>
  Notas que ponen cada tarea, cada fecha y cada idea en su sitio.<br>
  Gratis, sin cuenta y sin internet. En Windows, Linux y Android.
</p>

<p align="center">
  <a href="#descargar"><b>Descargar</b></a> ·
  <a href="https://spfdz.github.io/kerno/app/"><b>Probar en el navegador</b></a> ·
  <a href="https://spfdz.github.io/kerno/">Web</a> ·
  <a href="README.md">English</a>
</p>

<p align="center">
  <a href="https://github.com/spfdz/kerno/releases/latest"><img src="https://img.shields.io/github/v/release/spfdz/kerno?label=versi%C3%B3n&color=0071e3" alt="Última versión"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/licencia-GPL--3.0-0071e3" alt="Licencia: GPL-3.0"></a>
  <a href="https://github.com/spfdz/kerno/actions/workflows/ci.yml"><img src="https://github.com/spfdz/kerno/actions/workflows/ci.yml/badge.svg" alt="Pruebas"></a>
</p>

<p align="center">
  <a href="https://spfdz.github.io/kerno/"><img src="assets/film-es.gif" alt="Kerno en uso: se escribe una línea, su fecha va al calendario, se marca una tarea y una pregunta sobre una tabla se responde sin internet" width="860"></a>
</p>

<p align="center"><a href="https://spfdz.github.io/kerno/">Mira el anuncio de 35 segundos, con sonido, en la web</a></p>

## Por qué Kerno

- **No hay que archivar nada.** Escribe «Cena con Marta el viernes a las 21:00» en cualquier nota y ya está en su día. Las tareas van a tu lista y las ideas, a su sitio.
- **Un asistente que no sale de casa.** KernoAI escribe, resume, traduce y responde con tus notas en tu propio dispositivo, con el wifi apagado. Es opcional.
- **Solo tuyo.** Sin cuenta, sin servidores, sin anuncios y sin telemetría. Con cifrado AES-256 si lo quieres. Kerno solo pregunta a internet si hay una versión nueva, y se puede apagar ([privacidad](PRIVACY.md)).
- **Te ayuda a recordar.** Escribe `pregunta :: respuesta` y se convierte en una tarjeta que vuelve justo antes de que la olvides.

## Descargar

| | Desde la [última versión](https://github.com/spfdz/kerno/releases/latest) |
|---|---|
| **Windows** 10, 11 | `Kerno_x.y.z_x64-setup.exe` |
| **Android** 9 o posterior | `Kerno_x.y.z_android.apk`. Ábrelo en el móvil y deja que el navegador instale apps cuando Android lo pregunte |
| **Linux** | `Kerno_x.y.z_amd64.AppImage` para cualquiera, `.deb` para Debian, Ubuntu y Mint, `.rpm` para Fedora y openSUSE |
| **Cualquier navegador** | [Abre la versión web](https://spfdz.github.io/kerno/app/), o descarga `index.html` y ábrelo: un solo archivo, también desde un USB. Sin KernoAI ni sincronización |

Si Windows dice «Windows protegió tu PC», elige **Más información → Ejecutar de todas formas**: Kerno todavía no está firmado.

Las apps avisan cuando hay una versión nueva y la instalan solo si se lo pides. Tus notas son archivos en tu dispositivo, con una copia diaria.

## Qué hace

### Inicio: todo lo que tiene un día

Hoy, los próximos siete días, el calendario, tus tareas y tus ideas, sacados de todas tus notas. Escribe o habla: «Mañana llamar a Ana y comprar pan, y el jueves a las cinco, dentista» son tres cosas, cada una en su día.

<p align="center">
  <img src="assets/home-es.png" alt="Inicio: una línea que se está escribiendo con su día ya encontrado, lo atrasado, lo de hoy y los próximos siete días" width="860">
</p>

<details>
<summary>Más sobre Inicio y las tareas</summary>

- Calendario por meses o por semanas. Arrastra cualquier cosa a otro día, y deshazlo con un clic.
- Tareas que se repiten: escribe «Sacar la basura cada lunes», márcala, y el lunes vuelve a estar.
- Avisos el día antes, aunque Kerno esté cerrado. Escribe `=2h=` o `=2d=` al lado de una tarea para cambiar la antelación.
- Nota rápida: un atajo abre una ventana pequeña encima de cualquier programa, y lo que escribes ahí es una nota nueva.
- Un buscador que encuentra aunque escribas con una falta, con filtros por carpeta, etiqueta, fecha o contenido.
- Elige varias notas para fijarlas, moverlas, archivarlas o borrarlas a la vez, o para abrir un chat sobre ellas.
- Dos modos con las mismas notas: Completo y Simple. Enciende o apaga cada pieza; no se borra nada.

</details>

### Escribir: una página que te sigue el ritmo

Kerno se abre en una nota en blanco. Escribe `/` para títulos, tareas, tablas, gráficos, código y fórmulas, o usa Markdown sobre la marcha. Si la cierras sin escribir, la nota desaparece.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/hero-es-dark.png">
    <img src="assets/hero-es-light.png" alt="Una nota de proyecto con una tabla y un gráfico, y la barra lateral abierta" width="860">
  </picture>
</p>

<details>
<summary>Más sobre escribir</summary>

- Selecciona texto entre párrafos, listas y tablas y bórralo, cópialo, muévelo o dale formato, como en cualquier editor.
- Imágenes: pega o arrastra las que quieras y se colocan solas. Cámbiales el tamaño, recórtalas o suéltalas al lado del texto.
- Escritura inteligente: `->` se convierte en →, `@hoy` o `@viernes` en fechas. Retroceso deshace cualquiera de ellos.
- Ocho colores para la letra y ocho para su fondo, que se conservan en el PDF, en Markdown y al copiar.
- `Ctrl` y la rueda, o dos dedos, para ver la nota tan grande como quieras.
- Enlaces entre notas con `[[Nota]]` y menciones, `#etiquetas`, carpetas dentro de carpetas, notas fijadas y 360 iconos dibujados para Kerno.
- Modo lectura, deshacer, historial de versiones, papelera con restauración y buscar y reemplazar.

</details>

### Tablas, gráficos y plantillas

Tablas que calculan, gráficos que se cambian tocándolos y treinta y dos plantillas que trabajan por ti, desde las tareas de la semana hasta las finanzas del mes.

<p align="center">
  <img src="assets/charts-es.png" alt="Un gráfico de columnas al que se le cambia un número sobre la propia columna, y un anillo debajo" width="49%">
  <img src="assets/template-finances-es.png" alt="La plantilla de finanzas del mes: cifras, gastos y presupuesto que se suman solos" width="49%">
</p>

<details>
<summary>Más sobre tablas, gráficos y plantillas</summary>

- Columnas de texto, número, dinero, fecha, estado, lista, casilla, estrellas y progreso. Se ordenan, se filtran y se editan en el sitio.
- Cualquier tabla se puede ver como un tablero, y las tarjetas pasan de «Por hacer» a «Hecho». Cualquier fila se abre como una nota.
- Columnas que suman otra tabla, comparan o sacan una media ponderada o un porcentaje, sin escribir fórmulas.
- Siete tipos de gráfico. Elige un dibujo o escribe «luz 40, agua 25»; después toca una barra y escribe. Pueden seguir a una tabla y marcar un objetivo.
- Las plantillas preguntan lo necesario y empiezan la semana, el mes o el año siguiente a partir del anterior. Convierte cualquier nota tuya en plantilla.

</details>

### KernoAI: tu asistente, sin la nube

Pregunta a tus notas y mira de dónde sale cada respuesta. Dicta en 99 idiomas. Saca el texto de una foto. Todo en tu Windows, tu Linux o tu Android, sin internet.

<p align="center">
  <img src="assets/ask-es.png" alt="Una pregunta sobre una tabla, contestada con la suma y las filas de donde sale" width="49%">
  <img src="assets/dictate-es.png" alt="Dictar una nota: el texto aparece mientras hablas" width="49%">
</p>

<details>
<summary>Más sobre KernoAI</summary>

- `Ctrl+J` para escribir, corregir, resumir, sacar tareas, hacer tablas y tarjetas, o traducir a veinte idiomas. Y pide cambios: «más corto», «en inglés».
- `Ctrl+D` para dictar. Reconoce el idioma por sí sola y entiende órdenes como «nueva tarea» o «punto y aparte». También pasa a texto un audio grabado.
- Chatea con todas tus notas, o solo con las que elijas. Un cambio espera en la nota, en gris, hasta que lo aceptas o lo borras.
- Lo que suman tus tablas o lo que tienes hoy lo calcula el propio Kerno, no lo adivina el modelo.
- Tickets, carteles, páginas y letra a mano: el buscador encuentra lo que dicen tus fotos y, con un toque, el texto pasa a la nota.
- Tú decides si lo instalas. Los modelos empiezan en 190 MB para el dictado y 1,1 GB para el asistente, y se borran con un botón.

</details>

### En tu móvil y en tu ordenador

Apunta con el móvil al código que enseña el ordenador. Desde ese momento los dos tienen las mismas notas, sincronizadas por tu propia wifi, cifradas, sin cuenta y sin servidor.

<p align="center">
  <img src="assets/devices-es.png" alt="Kerno en una tableta, con la lista y la nota a la vez, y en dos móviles: un viaje con sus fotos, e Inicio" width="860">
</p>

<details>
<summary>Más sobre el móvil y la tableta</summary>

- La app de Android tiene KernoAI y dictado, avisos con Kerno cerrado y tus notas detrás de tu huella.
- Mándale un texto, un enlace o una foto desde otra app y se convierte en una nota.
- Un diseño propio para cada uno: en el móvil, una barra abajo y los botones justo encima del teclado; en la tableta, la lista y la nota a la vez.

</details>

### Estudiar: lo que escribes, lo recuerdas

Escribe `pregunta :: respuesta`, u oculta un dato con `{{…}}`, y Kerno te pregunta cuando toca, con FSRS, el algoritmo de repetición espaciada que también usa Anki.

<p align="center">
  <img src="assets/review-es.png" alt="Una tarjeta con su respuesta y las cuatro formas de valorarla" width="860">
</p>

<details>
<summary>Más sobre estudiar</summary>

- Exámenes de práctica con tus tarjetas, con nota sobre 10. Lo que fallas vuelve al repaso de hoy.
- Tarjetas en los dos sentidos con `:::`, respuestas de varias líneas, objetivo de memoria y fecha de examen opcional.
- La probabilidad de que recuerdes cada tarjeta, rachas y los próximos siete días.

</details>

### Tus notas vienen contigo, y se pueden ir

- **Tráelas** de Notion, Google Keep, Evernote, Obsidian, Joplin, Word y más, con sus fotos, fechas, etiquetas y carpetas. Ves lo que hay antes de crear nada, y se puede deshacer.
- **Llévatelas** en Markdown, en PDF o en un `.zip` con todo, o en una copia cifrada.
- **Guárdalas como archivos.** En el ordenador, tus notas pueden estar en una carpeta de archivos Markdown, incluso una que ya use Obsidian.
- **Ciérralas** con una contraseña para todo Kerno o solo para las notas que elijas, con AES-256-GCM.

## Atajos de teclado

Todo funciona sin ratón. `F1` los enseña todos.

<details>
<summary>Los que más vas a usar</summary>

| Acción | Atajo |
|---|---|
| Buscar en todo | `Ctrl+K` |
| Nueva nota | `Alt+N` |
| Barra lateral | `Ctrl+.` |
| Modo lectura, repaso | `Alt+L`, `Alt+R` |
| KernoAI, dictar | `Ctrl+J`, `Ctrl+D` |
| Buscar y reemplazar | `Ctrl+F` |
| Negrita, cursiva, código | `Ctrl+B`, `Ctrl+I`, `Ctrl+E` |
| Tachado, resaltado | `Ctrl+Shift+S`, `Ctrl+Shift+H` |
| Títulos, texto normal | `Ctrl+Shift+1/2/3`, `Ctrl+Shift+0` |
| Ver la nota más grande, más pequeña, como estaba | `Ctrl++`, `Ctrl+-`, `Ctrl+0` |
| Exportar a PDF | `Ctrl+P` |

En un navegador en Mac, usa `⌘` en lugar de `Ctrl` y `⌥` en lugar de `Alt`.

</details>

## Compílalo tú

La versión web es un único archivo HTML de unos 2 MB (730 KB comprimido), con su letra y sus iconos incluidos y sin dependencias al ejecutarse. Necesitas [Node.js](https://nodejs.org) 18 o posterior.

```bash
git clone https://github.com/spfdz/kerno.git
cd kerno
npm run build      # genera dist/index.html y docs/app/index.html
```

Abre `dist/index.html` en tu navegador. Para pasar las pruebas:

```bash
npm install
npx playwright install chromium
npm run check
npm test
```

Las apps están hechas con [Tauri](https://tauri.app) y Rust, y GitHub compila las tres a la vez ([el proceso](.github/workflows/desktop.yml), [notas sobre Android](docs/android.md)). Cómo está organizado el código se explica en el [README en inglés](README.md#build-it-yourself).

## Qué viene después

- [x] Windows, Linux y Android
- [x] Sincronización entre tus dispositivos por tu propia wifi
- [x] Traer tus notas de otras apps
- [ ] macOS y iPhone

## Contribuir

Las ideas, los avisos de errores y las propuestas de cambios son bienvenidos: [abre una incidencia](https://github.com/spfdz/kerno/issues) o lee [CONTRIBUTING.md](CONTRIBUTING.md). Para problemas de seguridad, consulta [SECURITY.md](SECURITY.md).

Si Kerno te sirve, una estrella ayuda a que otras personas lo encuentren.

## Licencia

Kerno es software libre, publicado bajo la [Licencia Pública General de GNU v3.0](LICENSE).
