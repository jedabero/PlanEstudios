# Plan de implementación de PlanEstudios

La primera versión permitirá construir un plan desde cero o desde un pensum, registrar el historial, proyectar periodos y recuperar los datos en otro navegador. Funcionará sin cuenta y sin conexión después de la primera carga. La demostración usará datos ficticios.

## 0. Preparar el repositorio

- Antes de publicar otra copia del legado, decidir cómo conservarlo y retirar la identificación personal. Revisar las ramas históricas y la autoría de Git. Borrar un literal en un commit nuevo deja las versiones anteriores accesibles.
- Conservar la aplicación Java en master y dejar en main solamente el proyecto web y su documentación. Acordar por separado cualquier reescritura de historial.
- Crear la SPA con React, Vite, TypeScript estricto y TanStack Router. Configurar formato, lint, Vitest, Playwright y CI para validar tipos, pruebas y compilación.

**Salida:** una instalación limpia compila y la CI verifica una ruta navegable. Los datos de ejemplo son ficticios.

## 1. Primer flujo completo y persistencia

- Crear, renombrar y seleccionar varios planes independientes. Perfil local opcional, sin exigir identificación. Crear periodos ordenados, incluidos intersemestrales, y agregar asignaturas con nombre, código opcional y créditos.
- Separar la definición de una asignatura de cada intento de cursarla. Usar identificadores estables. El nivel sugerido pertenece al pensum opcional y el periodo real al intento. Al crear un plan desde una plantilla, copiarla para que los cambios personales no afecten otros planes.
- Mantener reglas puras en TypeScript, operaciones de aplicación y un repositorio respaldado por IndexedDB mediante Dexie. Guardar cambios relacionados en una transacción y mostrar errores de escritura. Usar TanStack Form con Zod para formularios. Incorporar Query solo si simplifica la coordinación de lecturas y escrituras.
- Implementar exportación JSON versionada por plan, con configuración, dependencias e historial. Validar estructura, referencias y versión antes de importar como copia independiente. Advertir que borrar los datos del navegador elimina la copia local.

**Salida:** crear dos planes, recargar, exportar uno e importarlo en otro navegador conserva su contenido. Un archivo inválido no altera los datos existentes.

## 2. Historial y rendimiento académico

- Registrar intentos planificados, en curso, finalizados o cancelados. Distinguir una nota pendiente de un cero. Configurar escala y mínimo aprobatorio por plan.
- Calcular aprobación, créditos inscritos y aprobados, promedios ponderados por periodo y acumulado. Sumar nota por créditos y dividir entre créditos calificados. Excluir cancelaciones y notas pendientes. Sin denominador, mostrar «Sin promedio». Redondear solo al presentar.
- Propuesta inicial para repeticiones pendiente de validar con ejemplos reales. Contar todos los intentos calificados en el acumulado y acreditar cada materia aprobada una sola vez. Conservar ambos intentos en el historial.
- Mostrar el historial en una tabla filtrable con TanStack Table.

**Salida:** 4 créditos con 5,0 y 1 con 3,0 producen 4,6. Probar también cero, nota mínima exacta, repetición, cancelación y periodo vacío.

## 3. Dependencias y proyección

- Registrar múltiples prerrequisitos y correquisitos, con origen institucional o personal y carácter obligatorio o recomendado. Rechazar referencias a sí misma y ciclos de prerrequisitos estrictos. Permitir correquisitos simultáneos.
- Distinguir disponibilidad actual de viabilidad futura. Un prerrequisito proyectado antes de la materia permite prever una ruta condicionada a aprobarlo. Nunca cuenta como aprobado hasta registrar el resultado.
- Permitir guardar escenarios con conflictos visibles. Bloquear el paso a «en curso» si faltan requisitos obligatorios. Las recomendaciones solo advierten. Explicar cada conflicto y recalcular materias dependientes al cambiar notas, relaciones u orden de periodos.

**Salida:** al mover Arquitectura de Software I después de II aparece una advertencia si la relación es recomendada. Si es obligatoria, se indica el bloqueo. Probar cadenas, varios requisitos y correquisitos.

## 4. Tablero y experiencia de uso

- Construir un tablero por periodos con carga de créditos, promedio y avance. Mostrar porcentaje de avance solo si hay un total definido. Diferenciar estados con texto e iconos además del color.
- Mover materias mediante arrastre o selector accesible por teclado y móvil. Anticipar conflictos y permitir deshacer el último movimiento. Proteger el historial finalizado frente a movimientos accidentales.
- Ofrecer un ejemplo descartable y una vista móvil por periodo. Probar navegación por teclado y recuperación tras errores.

**Salida:** completar la planificación desde móvil y escritorio, corregir un conflicto y deshacer un movimiento sin perder notas.

## 4.5. Identidad y revisión visual

- Recuperar la marca Matr y compactar el encabezado, las tarjetas y el resumen de créditos.
- Separar el tablero, el pensum con relaciones navegables y el historial adaptado a móvil.
- Mantener visibles la nota y la asignatura sin desplazamiento horizontal en el historial móvil.

**Salida:** en el plan de ejemplo se ve la primera materia al abrir el tablero en escritorio. Se puede explorar una dependencia y volver al tablero sin modificar los datos.

## 5. Entrega de portafolio

- Preparar caché de la aplicación para uso offline después de la primera carga. Probar actualización de la aplicación y migraciones de IndexedDB sin pérdida de datos.
- Automatizar en Playwright el recorrido desde plan vacío hasta restauración del respaldo. Ejecutar CI y verificar rutas directas de la SPA en GitHub Pages.
- Documentar en el README el origen del proyecto, decisiones de dominio, límites de almacenamiento, instrucciones locales y demo con capturas. Publicar tras revisar privacidad.

**Salida:** una persona puede probar el ejemplo sin registro, trabajar sin red, exportar y restaurar su plan. La demo no contiene datos reales.

## Fuera de la primera versión

Sin login, servidor de datos, sincronización, catálogo público ni planificación automática. Evaluar autenticación y PostgreSQL si surge la necesidad de sincronización.

Si aparece el archivo histórico asd.plan, convertirlo una sola vez con una herramienta local fuera del repositorio cuando exista el esquema JSON. Trabajar sobre una copia, verificar materias, créditos, notas y dependencias ambiguas antes de importar y descartar la herramienta. No publicar el archivo ni incluir un lector Java en la SPA.
