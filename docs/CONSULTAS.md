# Consultas requeridas

1. **Stock bajo:** consultar productos donde stock sea menor o igual que stockMinimo. Firestore no permite comparar dos campos de un mismo documento en una consulta simple; se puede mantener un campo booleano `stockBajo` al modificar inventario y consultar `stockBajo == true`, o filtrar en backend.
2. **Bajo movimiento:** calcular fecha de corte (ahora menos N días) y comparar la última venta de cada producto. Mantener `ultimaVenta` en `estadisticas_productos`; consultar documentos con fecha anterior al corte o sin fecha.
3. **Top 5:** ordenar `estadisticas_productos` por `totalUnidadesVendidas` descendente y limitar a 5.
4. **Ventas por ciudad y canal:** mantener resúmenes incrementales por clave ciudad/canal, con operaciones e ingresos. Para reportes pequeños también se puede leer el periodo y agrupar en backend.
5. **Vendedor y ticket promedio:** agrupar por vendedorId; calcular ingresos / número de ventas completadas. Mantener `totalVentas`, `ingresos` y `ticketPromedio` en `resumenes_ventas`.

Los índices compuestos definitivos se generan según las consultas implementadas y se publican en `firestore.indexes.json`. No se debe presentar el modo demo como resultado de una consulta remota.
