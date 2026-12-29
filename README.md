# Plan de estudios

Aplicación web para organizar asignaturas por periodo. La fase inicial incluye la portada y las verificaciones automáticas. El [plan de implementación](docs/plan-de-implementacion.md) describe las funciones previstas. La rama master conserva la aplicación Java original.

## Desarrollo

Con Node.js 24, ejecuta `npm ci` y luego `npm run dev`.

Usa `npm run format` para aplicar formato. Para verificar los cambios ejecuta `npm run check`, `npm run lint`, `npm test` y `npm run build`. La compilación comprueba los tipos. Instala Chromium con `npx playwright install chromium` y ejecuta `npm run e2e` sobre la compilación.

## Convenciones

Mantén las reglas académicas en TypeScript independiente de React. Agrupa las interfaces por funcionalidad y aísla IndexedDB detrás de un repositorio. Usa datos ficticios en ejemplos y pruebas.
