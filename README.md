# PetWatch — Sistema de Rastreo y Geolocalización de Mascotas 🐾📍

> Aplicación web full-stack para el monitoreo en tiempo real, localización de centros veterinarios de emergencia y gestión de comunidad animalista, integrada con mapas interactivos y backend seguro.

---

## 📋 Descripción General
**PetWatch** es una plataforma digital diseñada para salvaguardar y conectar a la comunidad con el cuidado animal. La interfaz integra un mapa interactivo geolocalizado en tiempo real (Cajamarca), un sistema de noticias locales sobre mascotas, catálogos de centros de refugio y veterinarias cercanas, respaldado por un servidor backend robusto con autenticación de usuarios y gestión de base de datos relacional.

---

## 🚀 Características Principales
* **Geolocalización en Tiempo Real (Leaflet.js):** Mapa interactivo integrado para la visualización de rutas, puntos críticos y ubicación exacta de centros de asistencia animal.
* **Módulo de Noticias y Alertas (*Last News*):** Carrusel dinámico de reportes sobre mascotas extraviadas, rescates heroicos y avisos veterinarios.
* **Directorio de Centros Cercanos:** Tarjetas informativas de centros de atención (*Local A, B y C*) con detalles de ubicación y servicios especializados.
* **Autenticación y Seguridad:** Sistema de registro, inicio de sesión de usuarios (`Sign in` / `Log in`) y protección de rutas en el servidor.
* **Panel de Subida de Reportes:** Sección interactiva para que los usuarios puedan reportar avistamientos o alertas de animales.

---

## 🛠️ Tecnologías Utilizadas
* **Frontend:** 
  * HTML5 semántico y CSS3 personalizado con estética visual limpia.
  * JavaScript (ES6+) para la manipulación del DOM y lógica de componentes.
  * **Leaflet.js:** Librería de mapas interactivos de código abierto.
* **Backend:** 
  * **Node.js & Express.js:** Servidor backend para la gestión de rutas, controladores y lógica de negocio.
* **Base de Datos:** 
  * **MySQL:** Almacenamiento relacional para usuarios, credenciales de autenticación y registros de la plataforma.

---

## 📂 Estructura del Proyecto
```text
petwatch/
│
├── server.js              # Configuración del servidor Express y conexiones
├── package.json           # Dependencias del proyecto (Express, MySQL, etc.)
├── public/                # Archivos estáticos del Frontend
│   ├── index.html         # Vista principal con mapa Leaflet y noticias
│   ├── style.css          # Estilos y diseño responsivo del dashboard
│   └── script.js          # Lógica del mapa, interactividad y peticiones al backend
└── routes/                # Controladores y rutas de autenticación y API
