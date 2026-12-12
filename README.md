# 🏭 Control de Producción "Hora por Hora" — Frontend

Aplicación web modular para el monitoreo, captura y control operativo de producción en piso de manufactura (*Lean Manufacturing / Andon*). Permite gestionar bloques horarios por línea de producción, consolidar métricas en tiempo real de 6 celdas simultáneas, calcular eficiencias con semáforos visuales y operar bajo un flujo **CRUD completo** con persistencia local e integración lista para **API REST en .NET 10**.

---

## 📋 Características Principales

- **Tablero Jerárquico (Línea ➔ Bloque Horario ➔ Celdas):** Visualización consolidada por hora con desglose individual para las 6 celdas de la línea, diferenciando celdas activas y celdas vacías/sin operar.
- **Cálculos Automáticos de Manufactura:**
  - **Meta Ajustada:** Recálculo proporcional según minutos de tiempo muerto (`Meta Base × (60 - Paro) / 60`).
  - **Eficiencia Operativa (%):** Semáforos dinámicos (**Óptimo** $\ge 95\%$, **Alerta** $85\% - 94\%$, **Crítico** $< 85\%$).
  - **Indicadores S/Q:** Control de Seguridad (`✓/✗`), Calidad (`✓/✗`), piezas retiradas por calidad y observaciones obligatorias ante incidencias.
- **Operaciones CRUD Completas:** Creación, lectura, edición en línea (precarga en formulario) y eliminación con recálculo inmediato de totales y acumulados por turno.
- **Búsqueda y Filtrado Dinámico:** Filtrado instantáneo en el cliente mediante `.filter()` por texto libre (celda, bloque, observación o responsable) y categoría de eficiencia.
- **Arquitectura Híbrida Resiliente:**
  - **Modo Conectado (.NET 10):** Autenticación mediante **JWT (`Bearer`)** y **API Key (`X-Api-Key`)** a través de proxy en Vite (`/api`) para evitar bloqueos CORS en desarrollo.
  - **Modo Demo / Offline:** Carga asíncrona inicial desde `public/data/mock-dashboard.json` (`fetch` + `async/await`) y persistencia robusta en `localStorage` protegida con bloques `try / catch`.

---

## 🛠️ Stack Tecnológico

| Capa | Tecnología | Uso en el proyecto |
| :--- | :--- | :--- |
| **Entorno / Bundler** | **Vite** | Servidor de desarrollo rápido y configuración de proxy (`vite.config.js`). |
| **Estructura** | **HTML5 Semántico** | Maquetación accesible (`<header>`, `<main>`, `<section>`, `<form>`). |
| **Estilos** | **CSS3 Moderno** | Variables globales en `:root`, alineación con **Flexbox**, distribución responsiva con **CSS Grid**, estados vacíos (*Empty States*) y notificaciones *Toast*. |
| **Lógica** | **JavaScript ES6+ Modular** | Separación de responsabilidades mediante `import` / `export`, `.map()`, `.filter()`, `async / await` y manejo seguro de `localStorage`. |
| **Backend Target** | **C# .NET 10 + SQL Server** | Contratos JSON en `camelCase` alineados a Stored Procedures y seguridad en 2 capas. |

---

## 📁 Estructura del Proyecto

```text
control-hora-x-hora/
├── public/
│   └── data/
│       └── mock-dashboard.json     # Datos semilla cargados asíncronamente en Modo Demo
├── src/
│   ├── modules/
│   │   ├── api.js                  # Cliente HTTP (.NET 10), Mock API y operaciones CRUD
│   │   ├── storage.js              # Persistencia segura en localStorage (try / catch)
│   │   ├── ui.js                   # Renderizado dinámico (.map()), filtros (.filter()) y alertas
│   │   └── validator.js            # Validaciones de reglas de negocio Lean Manufacturing
│   ├── main.js                     # Orquestador de eventos, estado y control de vistas
│   └── style.css                   # Variables :root, Flexbox, CSS Grid y estados visuales
├── .env.example                    # Plantilla de variables de entorno
├── .gitignore
├── index.html                      # Punto de entrada HTML5 semántico
├── package.json
└── vite.config.js                  # Configuración de proxy para evitar CORS en desarrollo
