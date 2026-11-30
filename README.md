# AndinaConnect

Sistema Centralizado de Gestión de Inventario y Ventas para Supermercados Andina S.A.

## Descripción del proyecto

AndinaConnect es una aplicación web desarrollada como parte de la asignatura Ingeniería de Requisitos (RQY1101) de DUOC UC.

Su objetivo es centralizar la gestión de inventario y ventas, reducir los quiebres de stock y garantizar la continuidad operacional ante pérdidas de conectividad.

## Integrantes del equipo

| Integrante | Rol Scrum |
|---|---|
| Tomas Paz | Product Owner |
| Benjamín Vega | Scrum Master |
| Benjamín Arriaga | Equipo de Desarrollo |

## Objetivo del Sprint 1

Implementar un incremento funcional que permita registrar ventas, actualizar automáticamente el inventario, operar sin conexión y generar alertas de stock mínimo.

## Historias de usuario

| ID | Historia de usuario |
|---|---|
| HU-1 | Actualización de stock en tiempo real desde POS |
| HU-2.1 | Registro de ventas en modo offline |
| HU-2.2 | Sincronización de ventas al recuperar conexión |
| HU-3 | Alertas automáticas de stock mínimo |

## Funcionalidades

- Inicio de sesión de demostración.
- Dashboard de indicadores operacionales.
- Punto de venta (POS).
- Gestión centralizada de inventario.
- Descuento automático de existencias.
- Bloqueo de productos agotados.
- Autorización excepcional del supervisor.
- Registro de ventas offline.
- Sincronización automática de transacciones.
- Alertas de stock crítico.
- Sugerencias de reposición.
- Persistencia de datos.

## Tecnologías utilizadas

- React
- TypeScript
- Vite
- Node.js
- Express
- IndexedDB
- Google Stitch
- Google AI Studio
- GitHub

## Metodología de trabajo

El proyecto utiliza el marco de trabajo Scrum, considerando:

- Product Backlog.
- Sprint Backlog.
- Historias de usuario.
- Criterios de aceptación.
- Planning Poker.
- Sprint Planning.
- Daily Scrum.
- Sprint Review.

## Instalación y ejecución

Requisitos previos:

- Node.js
- npm
- Git

Clonar el repositorio:

    git clone https://github.com/tomibustooss/AndinaConnect.git

Ingresar al proyecto:

    cd AndinaConnect

Instalar las dependencias:

    npm install

Consultar los scripts disponibles:

    npm run

Ejecutar el entorno de desarrollo mediante el script correspondiente definido en package.json.

## Alcance del prototipo

Este proyecto corresponde a un prototipo funcional académico.

Las integraciones con el SII, notificaciones por correo electrónico, plataformas de pago y sistemas externos de comercio electrónico son simuladas con fines de demostración.

## Contexto académico

- Institución: DUOC UC.
- Asignatura: Ingeniería de Requisitos.
- Código: RQY1101.
- Evaluación: Entrega Parcial N.º 3.
- Año: 2026.
