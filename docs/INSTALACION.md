# Manual de instalación y uso

## Requisitos
- Node.js 20 o superior y npm.
- Cuenta Google con un proyecto Firebase.
- Cloud Firestore habilitado en el proyecto.

## 1. Descargar el proyecto e instalar dependencias
Abre Visual Studio Code y abre la carpeta del repositorio. En la terminal integrada (Terminal > Nueva terminal), verifica que estás en la carpeta raíz, donde se encuentra `package.json`, y ejecuta:

```powershell
npm install
```

## 2. Crear la base de datos
1. Entra a Firebase Console: https://console.firebase.google.com/
2. Abre tu proyecto.
3. En el menú, entra a **Firestore Database**.
4. Selecciona **Crear base de datos** si aún no existe.
5. Usa el ID `bigdata-ventas` si crearás una base de datos con nombre. Si ya tienes la base predeterminada, usa `(default)`.
6. Selecciona la región y termina el asistente.

Firestore es NoSQL: no se ejecuta un script SQL ni se crean tablas vacías. Las colecciones aparecen cuando se insertan sus primeros documentos.

## 3. Crear las colecciones y cargar los datos iniciales
El repositorio incluye `scripts/crearEstructuraFirestore.js`. Este script crea las seis colecciones, 20 productos, 5 vendedores, 120 ventas de demostración, 20 movimientos iniciales, 20 documentos de estadísticas y resúmenes por ciudad/canal.

**Preparar la credencial de administrador (solo para ejecutar el script):**
1. En Firebase Console, abre **Configuración del proyecto > Cuentas de servicio**.
2. Selecciona **Generar nueva clave privada** y descarga el archivo JSON.
3. Coloca ese archivo en la carpeta raíz del proyecto y renómbralo exactamente como `serviceAccountKey.json`.
4. No lo compartas, no lo subas a GitHub y no lo envíes por chat. El archivo está excluido mediante `.gitignore`.

**Ejecutar desde la terminal de Visual Studio Code (Windows PowerShell):**

```powershell
$env:GOOGLE_CLOUD_PROJECT="ID_DE_TU_PROYECTO"
$env:FIRESTORE_DATABASE_ID="bigdata-ventas"
npm run seed
```

Reemplaza `ID_DE_TU_PROYECTO` por el ID real que aparece en Firebase Console, no por el nombre visible del proyecto. Si utilizas la base predeterminada, ejecuta:

```powershell
$env:FIRESTORE_DATABASE_ID="(default)"
npm run seed
```

El script se detiene si detecta que alguna de las seis colecciones ya contiene documentos; así evita duplicar o sobrescribir información. No borres datos existentes para volver a ejecutarlo sin antes hacer una copia de seguridad.

Al terminar, entra a **Firestore Database > Datos** en Firebase Console para verificar las colecciones.

## 4. Ejecutar la aplicación web
Crea el archivo local `.env` copiando `.env.example` y completa las variables de configuración de la aplicación web de Firebase. Este archivo es independiente de la credencial de administrador usada por el script.

Después ejecuta:

```powershell
npm run dev
```

Abre en el navegador la dirección local que muestre Vite.

## Uso
- Dashboard: indicadores generales y últimas ventas.
- Inventario: revisar existencias y registrar entradas/salidas.
- Ventas: registrar una venta con ciudad, canal, vendedor y productos.
- Consultas Big Data: ejecutar las cinco consultas de evaluación.

## Seguridad
La clave privada de Firebase Admin tiene permisos administrativos y solo debe usarse localmente para la carga inicial. Nunca debe incluirse en GitHub. Para una versión de producción, protege la aplicación con autenticación, reglas de Firestore y operaciones críticas validadas desde backend/Cloud Functions.

## Acceso a Firestore desde la página publicada

1. En Firebase Console, abre **Authentication → Sign-in method** y habilita **Correo electrónico/Contraseña**.
2. En **Authentication → Users**, crea una cuenta para la exposición y copia su UID.
3. En **Firestore → Datos**, crea la colección `operadores` con un documento cuyo ID sea ese UID. Puedes agregar `activo: true` como dato descriptivo. La autorización depende de que exista el documento.
4. Si el proyecto está dedicado a esta práctica, publica el contenido de [firestore.rules](../firestore.rules) en **Firestore → Reglas**. Si hay una política previa que deben conservar otras aplicaciones, integra las reglas de acceso de este proyecto en esa política.
5. Abre GitHub Pages e inicia sesión con la cuenta creada. La aplicación abre directamente en **Inventario** después de verificar el acceso. Comprueba el conteo de ventas y el inventario antes de exponer.

Las reglas propuestas reservan el acceso a operadores aprobados. La carga inicial mediante el SDK de administración usa la autorización de Google Cloud. Mantén las cuentas de exposición, contraseñas y archivos de credenciales fuera de la documentación.
