# Matr · Plan de estudios

[Probar Matr](https://jedabero.me/PlanEstudios/) · [Publicación y rollback](docs/publicacion.md)

Matr nació en 2015 como una aplicación Java de escritorio durante el pregrado de Ingeniería de Sistemas en la Universidad de la Costa. La versión web retoma el problema de organizar semestres con prerrequisitos y añade recomendaciones personales para programas que no publican dependencias.

![Tablero del plan ficticio de Ingeniería de Software](docs/images/tablero.png)

## Uso local y sin conexión

Abre la aplicación con conexión la primera vez y espera el aviso de disponibilidad sin red. Puedes instalarla desde un navegador compatible. Cuando aparezca una actualización, termina de guardar tus cambios antes de aceptarla. No hay sincronización entre navegadores.

Aplicación web para organizar asignaturas por periodo. Crea planes desde cero, desde el ejemplo o copiando un plan existente. Agrega y ordena periodos, registra asignaturas y reutilízalas en otros periodos. Los datos se guardan en IndexedDB por navegador. Exporta cada plan a JSON antes de borrar datos o cambiar de dispositivo. Importar crea una copia independiente y conserva el original. El nombre del perfil local se excluye del respaldo. El [plan de implementación](docs/plan-de-implementacion.md) describe las funciones previstas. La rama master conserva la aplicación Java original.

## Desarrollo

Con Node.js 24, ejecuta `npm ci` y luego `npm run dev`.

Usa `npm run format` para aplicar formato. Para verificar los cambios ejecuta `npm run check`, `npm run lint`, `npm test` y `npm run build`. La compilación comprueba los tipos. Instala Chromium con `npx playwright install chromium` y ejecuta `npm run e2e` sobre la compilación.

## Convenciones

Mantén las reglas académicas en TypeScript independiente de React. Agrupa las interfaces por funcionalidad y aísla IndexedDB detrás de un repositorio. Usa datos ficticios en ejemplos y pruebas.

## Historial académico

En cada periodo, pulsa el estado de una asignatura para registrar un intento. Una asignatura finalizada puede quedar pendiente de nota. El cero sí cuenta. Para repetirla, selecciona la asignatura existente en otro periodo.

El promedio pondera cada nota definitiva por sus créditos, incluidas las repeticiones. Los créditos inscritos suman intentos en curso y finalizados. El acumulado acredita una sola vez cada asignatura aprobada. La escala inicial va de 0 a 5 y se aprueba con 3. Cambiar el umbral recalcula el historial sin convertir las notas. Copiar un pensum reinicia los estados y las notas, mientras que exportar e importar preserva el historial.

## Dependencias y proyección

En **Requisitos**, elige qué materias deben aprobarse antes o cursarse junto con la asignatura seleccionada. Cada relación puede ser institucional o personal. Elige «Sin requisito» para quitarla. La procedencia no cambia la obligatoriedad.

Una proyección condicionada depende de aprobar una materia anterior o de confirmar una nota pendiente. Puedes guardar el escenario, pero para pasar a «En curso» debes cumplir los requisitos obligatorios. Los correquisitos admiten aprobación previa o matrícula conjunta en el mismo periodo, con confirmación. Las recomendaciones solo avisan. Reordenar periodos o cambiar notas recalcula los avisos sin modificar el historial.

## Tablero por periodos

En «Mis planes», pulsa «Probar ejemplo» para abrir un plan ficticio independiente. Puedes descartarlo junto con sus cambios desde el tablero. Las copias importadas se conservan como planes normales.

Arrastra una materia planificada a otro periodo o usa «Mover» y elige el destino. En móvil usa «Periodo visible» para cambiar de columna. Antes de confirmar, revisa la carga y los avisos de las asignaturas afectadas. Puedes deshacer el último movimiento mientras sigas en ese tablero y no haya otras modificaciones. Las asignaturas en curso, finalizadas y canceladas quedan fijas.

Define el total de créditos del pensum para mostrar el porcentaje aprobado. La carga de cada periodo incluye las materias planificadas, en curso y finalizadas.

## Vistas del plan

Usa el botón de sol o luna junto al perfil para cambiar de tema. Matr inicia en modo oscuro y recuerda tu elección en este navegador. [Ver el tablero en modo claro](docs/images/tablero-claro.png).

- **Tablero** permite editar intentos y mover asignaturas planificadas desde el asa o mediante el botón Mover. Pulsa el nombre de una asignatura para consultar sus relaciones. La selección se conserva al cambiar entre Tablero y Pensum.
- **Pensum** reúne las materias por periodo. Seleccionar una resalta sus relaciones directas. Las flechas van desde el requisito hasta la materia que lo necesita.
- **Historial** combina la búsqueda de intentos con un filtro por estado. En pantallas pequeñas la nota aparece junto a la asignatura.

En móvil, abre «Acciones del plan» para exportar o renombrar y «Resumen académico» para consultar las cifras. Las barras de cada periodo representan los créditos por estado. En Pensum, las líneas discontinuas indican recomendaciones y las azules indican correquisitos. En Historial, pulsa una cabecera o usa «Ordenar por» en móvil.

El resumen conserva el avance y la escala de calificación al cambiar de vista.

![Relaciones del pensum de ejemplo](docs/images/pensum.png)

## Referencias de diseño

El panel de relaciones toma como referencia el detalle contextual de [Dense AI Agent Dashboard](https://www.inspora.design/posts/dense-ai-agent-dashboard). La agrupación por periodo y las tarjetas apiladas en móvil se inspiran en [Deployment Deck Cards](https://www.inspora.design/posts/deployment-deck-cards). La banda de indicadores y los filtros del historial adaptan patrones de [Dark Dashboard](https://www.inspora.design/posts/dark-dashboard).

## Arquitectura

React y TanStack Router presentan las vistas. Las reglas de notas, movimientos y dependencias se evalúan en TypeScript. Dexie guarda cada plan en una transacción con control de revisión para evitar sobrescrituras entre pestañas. Zod valida las copias importadas. Vite genera el sitio estático y Workbox precarga incluso las vistas diferidas.

## Versiones

[Descargar la última versión estable](https://github.com/jedabero/PlanEstudios/releases/latest) · [Historial de cambios](CHANGELOG.md)

Matr sigue [SemVer](https://semver.org/lang/es/). El contrato de compatibilidad incluye la apertura de planes guardados y la importación de respaldos. Una versión mayor introduce cambios incompatibles, una menor añade funcionalidades compatibles y un parche corrige errores compatibles. Los formatos de datos llevan su propia versión.
