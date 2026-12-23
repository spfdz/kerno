<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/logo-dark.svg">
    <img src="assets/logo-light.svg" width="72" height="72" alt="Logo de Kerno">
  </picture>
</p>

<h1 align="center">Kerno</h1>

<p align="center">
  <b>Las notas que te ayudan a recordar.</b><br>
  Notas rápidas, privadas y minimalistas, con repaso espaciado integrado.<br>
  Sin cuentas. Sin internet. Un solo archivo pequeño.
</p>

<p align="center">
  <a href="https://spfdz.github.io/kerno/"><b>Probar la demo web</b></a> ·
  <a href="https://github.com/spfdz/kerno/releases">Descargar</a> ·
  <a href="README.md">English</a>
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/licencia-GPL--3.0-blue" alt="Licencia: GPL-3.0"></a>
  <img src="https://img.shields.io/badge/funciona-sin%20conexi%C3%B3n-success" alt="Funciona sin conexión">
  <img src="https://img.shields.io/badge/demo%20web-950%20KB-lightgrey" alt="Demo web: unos 950 KB">
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/hero-es-dark.png">
    <img src="assets/hero-es-light.png" alt="Kerno con la barra lateral abierta y una nota de proyecto con una tabla y un gráfico" width="860">
  </picture>
</p>

## Por qué Kerno

La mayoría de las apps de notas te obligan a elegir: un sitio rápido y limpio para escribir, o una herramienta seria para estudiar. Kerno es las dos cosas.

- **Abrir y escribir.** Kerno siempre abre una nota en blanco. Si la cierras sin escribir, desaparece.
- **Estudia mientras tomas apuntes.** Escribe `pregunta :: respuesta` y se convierte en una tarjeta. Oculta un dato con `{{…}}`. Kerno programa los repasos con **FSRS**, el algoritmo moderno de repetición espaciada que usa Anki, y te pregunta cada tarjeta justo antes de que la olvides.
- **Tuyo, y solo tuyo.** Sin cuentas, sin servidores y sin telemetría. Todo se queda en tu dispositivo, con cifrado AES-256 opcional.

## Funciones

**Escribir**
- Selecciona texto entre párrafos, listas y tablas y bórralo, cópialo, muévelo o dale formato, como en cualquier editor.
- Escribe `/` para títulos, tareas, recuadros, código, tablas, fórmulas e imágenes.
- Atajos de Markdown al escribir: `#`, `-`, `[]`, `>`, `---`, ` ``` `, `$$`.
- Escritura inteligente: `->` se convierte en →, `@hoy` o `@viernes` en fechas, y las frases empiezan en mayúscula. Retroceso deshace cualquiera de ellos.
- Enlaces entre notas con `[[Nota]]` y menciones, `#etiquetas`, carpetas y notas fijadas.
- Deshacer, historial de versiones, papelera con restauración y buscar y reemplazar.

**Tablas, gráficos y plantillas**
- Tablas con columnas de texto, número, dinero, fecha, estado, lista, casilla, estrellas y progreso. Se ordenan, se filtran y se editan en el sitio.
- Columnas que calculan: suman otra tabla, comparan, sacan una media ponderada o un porcentaje, sin escribir fórmulas.
- Las fechas de una tabla salen en Inicio, en su día, y cualquier fila se puede abrir como una nota.
- Siete tipos de gráfico que pueden seguir a una tabla y actualizarse solos. Cualquiera se guarda o se copia como imagen.
- Diez plantillas que trabajan por ti: finanzas del mes, proyecto, curso, hábitos, semana, examen, plan de clase, objetivos, lecturas y viaje. Preguntan lo necesario y empiezan el mes o la semana siguiente a partir de la anterior. Las tuyas funcionan igual: convierte cualquier nota en plantilla.

<p align="center">
  <img src="assets/template-finances-es.png" alt="La plantilla de finanzas del mes: cifras, gastos y presupuesto que se suman solos" width="49%">
  <img src="assets/template-project-es.png" alt="La plantilla de proyecto: tareas con responsable y fecha, y el avance de cada persona" width="49%">
</p>

**Inicio**
- Un solo sitio para lo que sale de todas tus notas: hoy y los próximos siete días, el calendario, las tareas y las ideas.
- No hay que archivar nada. Escribe «Llamar a Ana el viernes» en cualquier nota y aparece en su día. Márcalo en un sitio o en el otro.

<p align="center">
  <img src="assets/home-es.png" alt="Inicio: lo atrasado, lo de hoy y los próximos siete días, sacado de todas las notas" width="860">
</p>

**Estudiar**
- Tarjetas con `::`, tarjetas en los dos sentidos con `:::`, respuestas de varias líneas y datos ocultos.
- Repaso con FSRS, objetivo de memoria (80–95 %) y fecha de examen opcional.
- Predicción de recuerdo en cada tarjeta, rachas y previsión de 7 días.

**Pensado para el teclado**
- Todo funciona sin ratón: `Ctrl+K` busca, `Ctrl+.` abre la barra lateral, `Alt+N` crea una nota, `Alt+R` pasa al repaso y `F1` muestra todos los atajos.

**Privado y portátil**
- Funciona totalmente sin conexión. Bloqueo opcional con contraseña y AES-256-GCM.
- Copias cifradas, exportación a Markdown, PDF o un `.zip` con todas las notas, e importación desde Obsidian.
- La demo web es un único archivo HTML de unos 950 KB (unos 330 KB cuando el navegador lo descarga comprimido), con su letra incluida. La app de escritorio está hecha con Tauri y añade lo que un navegador no permite: archivos en disco, IA local y sincronización entre tus ordenadores.

<p align="center">
  <img src="assets/slash-es.png" alt="El menú de comandos que se abre con una barra" width="49%">
  <img src="assets/review-es.png" alt="Una tarjeta con su respuesta y las cuatro formas de valorarla" width="49%">
</p>

## Pruébalo

- **Demo web:** <https://spfdz.github.io/kerno/>. Tus notas se guardan en tu navegador, en tu dispositivo.
- **Copia sin conexión:** descarga `index.html` desde la [última versión](https://github.com/spfdz/kerno/releases) y ábrelo en cualquier navegador moderno. También funciona desde un USB.

> **App de escritorio (Windows, beta):** descarga `Kerno_x.y.z_x64-setup.exe` desde la [última versión](https://github.com/spfdz/kerno/releases). Guarda tus notas como archivos en tu ordenador con una copia diaria, puede reflejar cada nota como un archivo Markdown en la carpeta que elijas, incluye una IA local (Qwen3, sin internet) que puedes instalar desde el propio instalador y sincroniza tus ordenadores por wifi, con cifrado de extremo a extremo. Después llegarán macOS y Linux.

## Atajos de teclado

| Acción | Atajo |
|---|---|
| Buscar en todo | `Ctrl+K` |
| Nueva nota | `Alt+N` |
| Barra lateral | `Ctrl+.` |
| Escritura / repaso | `Alt+R` |
| Buscar y reemplazar | `Ctrl+F` |
| Negrita, cursiva, código | `Ctrl+B`, `Ctrl+I`, `Ctrl+E` |
| Tachado, resaltado | `Ctrl+Shift+S`, `Ctrl+Shift+H` |
| Títulos, texto normal | `Ctrl+Shift+1/2/3`, `Ctrl+Shift+0` |
| Exportar a PDF | `Ctrl+P` |
| Todos los atajos | `F1` |

En macOS usa `⌘` en lugar de `Ctrl` y `⌥` en lugar de `Alt`.

## Compilar desde el código

Kerno no tiene dependencias en tiempo de ejecución. Solo necesitas [Node.js](https://nodejs.org) 18 o posterior.

```bash
git clone https://github.com/spfdz/kerno.git
cd kerno
npm run build      # genera dist/index.html y docs/app/index.html
```

Abre `dist/index.html` en tu navegador. Las pruebas se ejecutan con `npm install`, `npx playwright install chromium` y `npm test`.

## Hoja de ruta

- [x] App de escritorio para Windows: archivos en disco, carpeta Markdown, IA local y sincronización por wifi
- [ ] Apps de escritorio para macOS y Linux
- [ ] Apps para móvil, con la misma sincronización por tu propia wifi
- [ ] Separar el código en módulos
- [ ] Web del proyecto

## Contribuir

Las ideas, los avisos de errores y las propuestas de cambios son bienvenidos. Lee antes [CONTRIBUTING.md](CONTRIBUTING.md). Para problemas de seguridad, consulta [SECURITY.md](SECURITY.md).

## Licencia

Kerno es software libre, publicado bajo la [Licencia Pública General de GNU v3.0](LICENSE).
