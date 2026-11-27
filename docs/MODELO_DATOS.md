# Modelo de datos NoSQL

Base propuesta: Cloud Firestore, ID `bigdata-ventas`.

## Colecciones

| Colección | Documento | Propósito |
|---|---|---|
| productos | ID = código SKU | Catálogo y stock actual |
| ventas | ID automático | Encabezado y detalle de venta |
| vendedores | ID = vendedorId | Catálogo de vendedores |
| movimientos_inventario | ID automático | Kardex de entradas y salidas |
| estadisticas_productos | ID = productoId | Agregados por producto |
| resumenes_ventas | ID compuesto | Agregados por vendedor, ciudad o canal |

## Ejemplo de producto
```json
{
  "codigo": "RES-001",
  "nombre": "Resistencia 220 Ohms",
  "categoria": "Componentes pasivos",
  "precioCompra": 1.5,
  "precioVenta": 3,
  "stock": 150,
  "stockMinimo": 30,
  "activo": true
}
```

## Ejemplo de venta
```json
{
  "folio": "VTA-0001",
  "fecha": "Timestamp",
  "ciudad": "Tijuana",
  "canal": "Tienda física",
  "vendedorId": "VEN-001",
  "vendedorNombre": "Carlos Ramírez",
  "productos": [
    {"productoId":"RES-001","nombre":"Resistencia 220 Ohms","cantidad":10,"precioUnitario":3,"subtotal":30}
  ],
  "subtotal": 30,
  "total": 30,
  "metodoPago": "Efectivo",
  "estado": "completada"
}
```

## Justificación
El detalle de productos se anida dentro de la venta porque representa una fotografía histórica de los artículos, cantidades y precios vendidos en una operación. El catálogo de productos se mantiene separado para administrar stock y precios vigentes sin modificar ventas pasadas. Los movimientos de inventario se separan para conservar auditoría. Los agregados se separan para responder reportes sin recorrer repetidamente todo el historial.

## Consideraciones
- Usar Timestamp de Firestore para fechas operativas.
- Los importes se calculan en backend a partir del precio vigente; no confiar en importes enviados por el navegador.
- Registrar venta, decremento de stock y movimientos dentro de una transacción.
- Actualizar estadísticas mediante backend confiable y evitar duplicar agregados al reintentar operaciones.
