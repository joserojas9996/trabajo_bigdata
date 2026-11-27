# Manual de instalación y uso

## Requisitos
Node.js 20+, npm y una cuenta Google con un proyecto Firebase.

## Instalación local
1. Clonar el repositorio.
2. Ejecutar `npm install`.
3. Copiar `.env.example` a `.env`.
4. En Firebase Console, crear o seleccionar un proyecto y habilitar Cloud Firestore.
5. Registrar una aplicación web en Configuración del proyecto y copiar sus parámetros al archivo `.env`.
6. Confirmar el ID de base de datos en `VITE_FIRESTORE_DATABASE_ID`.
7. Ejecutar `npm run dev` y abrir la URL local que muestre Vite.

## Uso
- Dashboard: indicadores generales y últimas ventas.
- Inventario: revisar existencias y registrar entradas/salidas.
- Ventas: registrar una venta con ciudad, canal, vendedor y productos.
- Consultas Big Data: ejecutar las cinco consultas de evaluación.
- Carga inicial: usar el botón de datos de prueba una sola vez sobre colecciones vacías.

## Seguridad
No incluir contraseñas, claves privadas, archivos JSON de cuentas de servicio ni el archivo `.env` en Git. Las reglas de Firestore deben restringir escrituras. En una versión de producción, el navegador no debe poder cambiar precios, stock o agregados sin validación de backend.
