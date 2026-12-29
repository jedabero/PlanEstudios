# Publicación y recuperación de Matr

Producción se sirve en [jedabero.me/PlanEstudios/](https://jedabero.me/PlanEstudios/). GitHub Pages hereda el dominio de la cuenta. La aplicación y su service worker usan la ruta `/PlanEstudios/`. Para reproducir la publicación en Bash, ejecuta `export VITE_BASE_PATH=/PlanEstudios/` antes de compilar y probar.

## Publicar

Los pull requests ejecutan las comprobaciones. Cada push a main pasa por formato, lint, Vitest, compilación y Playwright. El flujo [CI](https://github.com/jedabero/PlanEstudios/actions/workflows/ci.yml) conserva los archivos de producción en el artefacto matr-site durante 90 días y publica en Pages. El despliegue usa los permisos del token temporal de GitHub Actions. El archivo [version.txt](https://jedabero.me/PlanEstudios/version.txt) identifica el commit publicado.

## Restaurar una publicación

1. En Actions → CI, abre una ejecución correcta de tipo push sobre main. Comprueba su commit, la presencia de matr-site y la compatibilidad con los datos actuales. Copia el número al final de la URL de la ejecución, después de `/runs/`.
2. En Actions → CI → Run workflow, selecciona main e introduce el número en run_id. También puedes usar `gh workflow run ci.yml --ref main -f run_id=ID` con un usuario con permisos de escritura. Evita publicaciones simultáneas mientras investigas la incidencia.
3. El flujo verifica la procedencia, el resultado y el SHA del artefacto y publica los archivos ya compilados. Si el artefacto caducó o se borró, la recuperación falla antes de desplegar. Para versiones antiguas sin artefacto, prepara y valida una reversión en Git.
4. Comprueba el resumen de la ejecución y version.txt con un parámetro de consulta nuevo para evitar caché. Abre la web en una sesión limpia y en otra que tuviera la versión anterior. Acepta «Actualizar» cuando aparezca. Los dispositivos desconectados seguirán usando su copia hasta volver a conectarse.
5. Para regresar a la versión más reciente, repite el proceso con el ID de su push original. La rama main no cambia. El siguiente push válido vuelve a publicar automáticamente, así que corrige la causa antes de integrarlo.

## Datos y límites

El rollback sustituye la aplicación estática. No revierte IndexedDB, recupera planes borrados ni modifica las copias JSON. La primera publicación mantiene el esquema Dexie v1 y el formato JSON v1. Antes de cambiar el esquema, prueba la lectura desde ambas versiones y pide exportar un respaldo. Si la versión anterior es incompatible, publica una corrección hacia adelante. No indiques borrar el almacenamiento como método de actualización.

Los datos pertenecen al origen HTTPS, compartido con otros proyectos del mismo dominio. La ruta limita el alcance del service worker, pero no aísla el almacenamiento de otros scripts del mismo origen. Usa un dominio separado si ese aislamiento se vuelve necesario.
