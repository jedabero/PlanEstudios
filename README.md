# Plan de estudios

Aplicación web para organizar asignaturas por periodo. Crea planes desde cero, desde el ejemplo o copiando un plan existente. Agrega y ordena periodos, registra asignaturas y reutilízalas en otros periodos. Los datos se guardan en IndexedDB por navegador. Exporta cada plan a JSON antes de borrar datos o cambiar de dispositivo. Importar crea una copia independiente y conserva el original. El nombre del perfil local se excluye del respaldo. El [plan de implementación](docs/plan-de-implementacion.md) describe las funciones previstas. La rama master conserva la aplicación Java original.

## Desarrollo

Con Node.js 24, ejecuta `npm ci` y luego `npm run dev`.

Usa `npm run format` para aplicar formato. Para verificar los cambios ejecuta `npm run check`, `npm run lint`, `npm test` y `npm run build`. La compilación comprueba los tipos. Instala Chromium con `npx playwright install chromium` y ejecuta `npm run e2e` sobre la compilación.

## Convenciones

Mantén las reglas académicas en TypeScript independiente de React. Agrupa las interfaces por funcionalidad y aísla IndexedDB detrás de un repositorio. Usa datos ficticios en ejemplos y pruebas.
