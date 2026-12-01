# COMPAS v1.4.0 — Header corregido

Esta entrega no contiene los enlaces About, Latest listings ni Get started en la cabecera. El CA es el elemento central entre el logo y los botones en escritorio. En pantallas estrechas ocupa una fila completa.

## Arranque
Detén el servidor anterior con Ctrl+C. Extrae este ZIP en una carpeta nueva y abre una terminal en `compas-v1.4`. Ejecuta `npm start` (Node.js >=18). La consola debe mostrar `COMPAS v1.4.0 running on http://localhost:3000`.

Para usar otro puerto en PowerShell: `$env:PORT=3001; npm start`. Abre http://localhost:3001.

Configura el mint oficial y los enlaces en `config.js`. El CA se muestra completo y la copia se habilita al introducir un mint válido. No uses claves privadas en ese archivo.

Todos los botones Open app enlazan a https://yieldcompass.fi/strategies. Se conservan las animaciones, los filtros y el resto del proyecto. El servidor desactiva el almacenamiento en caché de los recursos y el HTML incluye una versión explícita.

Pruebas: `npm test` comprueba sintaxis. `tests/header_test.py` requiere Python, Playwright y Chromium (variable CHROMIUM_PATH si es necesario). Los tests de navegador usan datos simulados, no transacciones reales.

COMPAS es un proyecto independiente. Los datos de DefiLlama dependen de la disponibilidad del proveedor.
