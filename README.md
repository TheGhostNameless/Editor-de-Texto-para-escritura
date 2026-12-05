# Ejecución de la demo de escritura

## 1. Requisitos previos

Antes de comenzar, es necesario contar con:

- Windows 10 u 11.
- Git.
- Node.js y npm.
- Conexión a Internet durante la instalación de dependencias.

## 2. Descargar el proyecto

Abrir PowerShell y ejecutar:

```powershell
git clone https://github.com/TheGhostNameless/Editor-de-Texto-para-escritura.git
```

Entrar en la carpeta:

```powershell
cd Editor-de-Texto-para-escritura
```

## 3. Instalar dependencias

Ejecutar:

```powershell
npm ci
```

Este comando instalará las dependencias necesarias utilizando el archivo `package-lock.json`.

## 4. Ejecutar la aplicación

Una vez terminada la instalación, ejecutar:

```powershell
npm start
```

Esto iniciará la aplicación de escritorio mediante Electron.

## 5. Comprobaciones adicionales

Para comprobar los tipos de TypeScript:

```powershell
npm run typecheck
```

Para revisar el código mediante las herramientas de análisis y formato:

```powershell
npm run lint
```

## 6. Consideraciones

La aplicación corresponde a una versión de demostración. Algunas funcionalidades todavía se encuentran en desarrollo o tienen implementaciones parciales.

La carpeta `node_modules` se genera automáticamente al instalar las dependencias y no forma parte del repositorio.
