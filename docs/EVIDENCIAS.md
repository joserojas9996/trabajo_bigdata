# Evidencias del sistema

Las primeras capturas corresponden a la versión compilada con el conjunto de prueba local. Sirven para mostrar el diseño y los resultados reproducibles de las cinco consultas. El formulario está abierto con un artículo de ejemplo. La captura de Firebase corresponde al proyecto real y muestra las colecciones después de la carga inicial.

## Panel de ventas

![Panel con 120 ventas, 20 componentes, evolución de ingresos y participación por canal](evidencias/panel.jpg)

## Inventario y registro de venta

![Inventario de 20 componentes con acciones de entrada y salida](evidencias/inventario.jpg)

![Formulario de registro de venta con un componente en el carrito](evidencias/registro-venta.jpg)

## Consultas

### Stock bajo

![Barras de existencias actuales y mínimas](evidencias/consulta-1.jpg)

### Bajo movimiento

![Productos sin ventas durante el periodo seleccionado](evidencias/consulta-2.jpg)

### Top 5 por unidades

![Clasificación de los cinco productos más vendidos](evidencias/consulta-3.jpg)

### Ventas por ciudad y canal

![Ingresos por ciudad y operaciones por canal](evidencias/consulta-4.jpg)

### Ventas por vendedor y ticket promedio

![Ticket promedio por vendedor, ingresos y número de ventas](evidencias/consulta-5.jpg)

## Firestore

![Consola de Firestore con las seis colecciones cargadas](evidencias/consola-firestore.jpg)

La captura de consola muestra la base y las colecciones. Para completar la evidencia exigida del conteo, añade una captura tomada desde la sesión autorizada de Firebase con el resultado de `count()` sobre `ventas`. El panel de prueba de arriba muestra el conteo del conjunto de demostración.
