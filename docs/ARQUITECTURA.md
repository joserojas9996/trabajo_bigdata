# Arquitectura de la solución

```mermaid
flowchart TD
  U[Usuario / Evaluador] --> FE[Frontend React + Vite]
  FE -->|HTTPS / SDK Firebase| FS[Cloud Firestore]
  FE -->|Callable HTTPS| CF[Cloud Functions]
  CF -->|Transacciones y validaciones| FS
  FS --> P[(productos)]
  FS --> V[(ventas)]
  FS --> M[(movimientos_inventario)]
  FS --> E[(estadisticas_productos)]
  FS --> R[(resumenes_ventas)]
  FE --> H[Firebase Hosting]
```

El frontend presenta los formularios y reportes. Firestore conserva los documentos NoSQL. Las operaciones críticas se validan en backend mediante Cloud Functions para proteger inventario, precios y agregados.
