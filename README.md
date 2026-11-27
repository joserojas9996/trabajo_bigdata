# BigData Ventas e Inventario

Sistema web académico de ventas e inventario con **React + Vite + JavaScript** y **Firebase Cloud Firestore** como almacenamiento NoSQL principal.

## Funcionalidades previstas
- Dashboard de indicadores de ventas e inventario.
- Catálogo de 20 productos con entradas, salidas y stock mínimo.
- Registro de ventas con varios productos por operación.
- Consultas: stock bajo, productos sin movimiento en N días, Top 5 vendidos, ventas por ciudad/canal y ventas por vendedor con ticket promedio.
- Carga de datos de demostración (100+ ventas) para la exposición.
- Documentación técnica y manual de instalación.

## Tecnologías
- Frontend: React, Vite, JavaScript y CSS.
- Datos: Firebase Cloud Firestore.
- Backend previsto: Firebase Cloud Functions para validar ventas y mantener estadísticas de forma segura.
- Hosting previsto: Firebase Hosting.

## Requisitos
- Node.js 20 o superior.
- Proyecto creado en Firebase con Cloud Firestore habilitado.

## Instalación
```bash
npm install
cp .env.example .env
npm run dev
```

Completa las variables de Firebase en `.env`. **No publiques credenciales privadas ni archivos de servicio.** El archivo `.env` está excluido de Git.

## Configuración de Firestore
La aplicación utilizará estas colecciones:
- `productos`
- `ventas`
- `vendedores`
- `movimientos_inventario`
- `estadisticas_productos`
- `resumenes_ventas`

El ID recomendado para la base de datos nombrada es `bigdata-ventas`. Si se utiliza la base predeterminada, selecciona `(default)` en la configuración.

## Estado
Estructura inicial del frontend y capa de acceso a datos. La conexión real se activa al configurar las variables de Firebase. El modo demostración permite revisar la interfaz sin credenciales; no sustituye la persistencia real requerida para la evaluación.
