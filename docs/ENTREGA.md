# Sistema de ventas e inventario con Cloud Firestore

**Alumno:** José Domingo Rojas Martínez  
**Proyecto:** trabajo_bigdata  
**Entrega:** Producto, modelo NoSQL y guía de exposición

## Objetivo y alcance

Registrar ventas e inventario de componentes electrónicos y consultar indicadores de rotación y operación comercial. La carga inicial genera 120 ventas simuladas, 20 componentes y cinco vendedores. La pantalla de ventas permite recorrer el historial y registrar tres ventas nuevas durante la exposición. Inventario permite registrar entradas y salidas con motivo y evita existencias negativas.

| Capa | Tecnología |
|---|---|
| Interfaz | JavaScript, React, Vite, CSS y Recharts |
| Servicio de datos | Firebase Authentication, SDK web de Firebase y Cloud Firestore para acceso, lecturas, persistencia y transacciones |
| Carga administrativa | Node.js y Firebase Admin SDK |
| Publicación | GitHub Actions y GitHub Pages |

## Arquitectura

```mermaid
flowchart LR
  UI["Interfaz React"] -->|Lecturas y transacciones| WEB["SDK web de Firebase"]
  WEB --> STORE[("Cloud Firestore")]
  SEED["Carga inicial en Node.js"] --> ADMIN["Firebase Admin SDK"]
  ADMIN --> STORE
```

GitHub Pages entrega los archivos del frontend. Firebase Authentication identifica al operador. El SDK web envía las operaciones a Firestore, que aplica las reglas de seguridad de la base. La colección auxiliar `operadores` autoriza por UID a las cuentas de exposición. El proceso de carga administrativa se ejecuta desde terminal con una identidad de Google autorizada. Los reportes agrupan en JavaScript las lecturas que ya alimentan el panel.

## Modelo NoSQL

Base `(default)` en el proyecto Firebase `bigdata-ventas`.

| Colección | Identificador y campos principales |
|---|---|
| `productos` | SKU. `codigo`, `nombre`, `categoria`, `precioCompra`, `precioVenta`, `stock`, `stockMinimo`, `activo`. |
| `ventas` | ID de demostración o ID generado por Firestore. `folio`, `fecha`, `ciudad`, `canal`, `vendedorId`, `vendedorNombre`, `productos[]`, importes, forma de pago y estado. |
| `vendedores` | ID de vendedor. `nombre`, `activo`. |
| `movimientos_inventario` | ID de carga o ID generado por Firestore. Producto, tipo, cantidad, stock anterior y nuevo, motivo, fecha y, si corresponde, ID de venta. |
| `estadisticas_productos` | ID de producto. Unidades, ingresos, número de ventas y última venta calculados al cargar el historial inicial. |
| `resumenes_ventas` | Clave de dimensión y valor. Operaciones, unidades e ingresos por ciudad o canal durante la carga inicial. |

**Ejemplo de producto** (`RES-001`)

```json
{
  "codigo": "RES-001",
  "nombre": "Resistencia 220 Ω",
  "categoria": "Pasivos",
  "precioCompra": 1.5,
  "precioVenta": 3,
  "stock": 150,
  "stockMinimo": 30,
  "activo": true
}
```

**Ejemplo de venta**

```json
{
  "folio": "VTA-0001",
  "fecha": "2026-12-07T15:00:00.000Z",
  "ciudad": "Cabo San Lucas",
  "canal": "Tienda física",
  "vendedorId": "VEN-001",
  "vendedorNombre": "Vendedor de demostración",
  "productos": [
    {"productoId": "RES-001", "nombre": "Resistencia 220 Ω", "cantidad": 10, "precioUnitario": 3, "subtotal": 30}
  ],
  "subtotal": 30,
  "total": 30,
  "metodoPago": "Efectivo",
  "estado": "completada"
}
```

La fecha se representa como ISO en el ejemplo JSON y se guarda como `Timestamp` en Firestore. Anidar las partidas conserva juntos los artículos de cada venta y sus precios históricos. Separar productos y vendedores facilita mantener sus datos vigentes. El historial de movimientos crece por separado del producto. Una venta nueva guarda sus datos, actualiza stock y crea los movimientos de salida en una sola transacción. Los agregados precargados son una fotografía del conjunto original. Las consultas activas usan las colecciones de productos y ventas y reflejan las operaciones nuevas al actualizar los datos.

## Consultas e índices

| Consulta | Filtro, agrupación y ordenamiento | Salida |
|---|---|---|
| Stock bajo | Filtra `stock <= stockMinimo`; ordena por existencias ascendente. | Barras de existencias y mínimo. |
| Bajo movimiento | Obtiene por producto la fecha más reciente en las partidas; muestra productos sin ventas históricas o cuya última venta es igual o anterior a la fecha de corte (ahora menos N días). Ordena por última venta, con los productos sin historial primero. | Lista con última venta y campo editable N. |
| Top 5 | Agrupa partidas por `productoId`, suma unidades, ordena de mayor a menor y toma cinco. | Barras horizontales. |
| Por ciudad y por canal | Agrupa ventas por cada dimensión. Cuenta operaciones y suma totales. Ordena por ingresos descendentes. | Barras de ingresos por ciudad y anillo de operaciones por canal. |
| Por vendedor y ticket promedio | Agrupa por `vendedorId`, conserva el nombre para mostrar, cuenta ventas y suma ingresos. Divide ingresos entre operaciones. Ordena por ingresos. | Barras de ticket promedio y tabla con operaciones e importes. |

Las cinco consultas consumen lecturas completas de `productos` y `ventas`. Los filtros y agrupamientos ocurren después de leer los documentos y actualmente prescinden de índices compuestos. Para mayores volúmenes, habría que limitar lecturas y mantener agregados actualizados desde un servicio autorizado.

## Instalación y uso

1. Clona `joserojas9996/trabajo_bigdata` y ejecuta `npm install` con Node.js 22.
2. Crea o selecciona una base Cloud Firestore Standard y registra una app web de Firebase.
3. Copia `.env.example` a `.env`. Completa las variables con los valores de configuración de la app web y usa el ID de base correspondiente.
4. Para una base vacía, autentica el entorno del SDK administrativo y ejecuta `npm run seed` con `GOOGLE_CLOUD_PROJECT`, `FIRESTORE_DATABASE_ID` y `GOOGLE_APPLICATION_CREDENTIALS` configuradas. Revisa [el manual](INSTALACION.md). El proyecto activo ya recibió la carga inicial.
5. Ejecuta `npm run dev` o abre la [página publicada](https://joserojas9996.github.io/trabajo_bigdata/). La publicación configura las variables del SDK web en GitHub Actions. Las credenciales administrativas se usan únicamente en el entorno de carga.

**Guion de exposición.** Enseña primero el conteo inicial de ventas en el panel y el inventario. Registra tres operaciones desde **Ventas → Nueva venta**, usando artículos disponibles. Verifica el incremento de tres operaciones y las salidas de inventario. En **Inventario → Entrada / salida**, prueba un movimiento y comprueba la actualización del stock. Abre **Consultas Big Data**, elige una consulta en el selector y cambia N en la consulta de bajo movimiento. El formulario de venta se deshabilita sin conexión. Al guardar, la transacción verifica las existencias vigentes antes de descontarlas.

## Evidencias

Consulta las capturas en [Evidencias](EVIDENCIAS.md). Para evidenciar el conteo desde la consola de Firebase, abre la colección `ventas` de la base `(default)`; usa el compilador de consultas con un agregado de conteo si está disponible o muestra la colección junto con el total verificado en la interfaz. Las tres ventas en vivo forman parte de la exposición.

## Conclusiones

Firestore permite almacenar ventas con partidas anidadas y recuperar su detalle sin joins. Las transacciones mantienen sincronizados el stock, las salidas y el historial de ventas. Una base relacional facilita agrupar y relacionar datos con SQL y restricciones declarativas. Aquí el reto es controlar las lecturas, mantener consistencia cuando cambia el catálogo y proteger el acceso desde una interfaz publicada. Para este volumen, los reportes en JavaScript simplifican la implementación. Con más historial convendría introducir métricas agregadas y un servicio de escritura que aplique las reglas del negocio.
