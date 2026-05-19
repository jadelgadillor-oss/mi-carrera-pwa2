# 🎓 Mi Carrera PWA — Guía de instalación

Tu app personal para seguir el progreso de tu carrera de Contabilidad Pública.
Funciona en tu iPhone como una app normal, sin App Store y sin costo.

---

## 📦 Qué hay en esta carpeta

| Archivo                  | Para qué sirve                              |
|--------------------------|---------------------------------------------|
| index.html               | La página principal de la app               |
| estilos.css              | El diseño visual                            |
| app.js                   | La lógica (cálculos, materias, gráficos)    |
| manifest.json            | Define la app instalable (nombre, ícono)    |
| sw.js                    | Service Worker: hace que funcione sin internet |
| icon-192.png             | Ícono pequeño                               |
| icon-512.png             | Ícono grande                                |
| icon-512-maskable.png    | Ícono adaptable                             |

**Importante:** los 8 archivos deben quedar juntos en la misma carpeta. No
cambies sus nombres.

---

## 📲 Cómo instalarla en tu iPhone (3 pasos)

Una PWA necesita abrirse desde una dirección `https://`. Por eso primero hay
que subir los archivos a un hosting gratuito. El más fácil es **Netlify Drop**.

### Paso 1 — Subir los archivos (una sola vez)

Necesitas un computador para este paso (es el más cómodo). Si solo tienes el
iPhone, mira la sección "Solo con iPhone" más abajo.

1. Entra a **https://app.netlify.com/drop** desde un navegador.
2. Arrastra la **carpeta completa** `mi-carrera` a la zona que dice "Drag and drop".
3. Espera unos segundos. Netlify te dará un enlace tipo
   `https://algo-aleatorio.netlify.app`.
4. Copia ese enlace. (Opcional: crea una cuenta gratuita de Netlify si quieres
   que el enlace no expire y poder renombrarlo.)

### Paso 2 — Abrir la app en Safari

1. En tu iPhone, abre **Safari** (tiene que ser Safari, no Chrome).
2. Pega el enlace de Netlify y entra.
3. La app debe cargar con su fondo oscuro y el título "MI CARRERA".

### Paso 3 — Instalarla en la pantalla de inicio

1. Toca el botón **Compartir** (el cuadro con la flecha hacia arriba, abajo en
   el centro).
2. Desliza y toca **"Añadir a pantalla de inicio"**.
3. Toca **"Añadir"** arriba a la derecha.
4. ¡Listo! Aparece el ícono "Mi Carrera" en tu pantalla. Ábrelo: se ve a
   pantalla completa, como una app de verdad.

---

## 📱 Solo con iPhone (sin computador)

Si no tienes computador a mano:

1. Guarda esta carpeta en la app **Archivos** de tu iPhone.
2. Entra a **https://app.netlify.com/drop** desde Safari.
3. Toca la zona de carga y selecciona los archivos desde la app Archivos
   (puedes seleccionarlos todos).
4. Sigue desde el Paso 2 de arriba.

> Nota: subir desde el iPhone a veces es un poco torpe con carpetas. Si puedes
> usar un computador aunque sea prestado para el Paso 1, será más rápido.

---

## ⚠️ Cosas importantes que debes saber

- **Tus datos viven solo en tu iPhone.** La app guarda las materias en el
  almacenamiento del navegador. Son 100% privadas, nadie más las ve.
- **Haz respaldos.** Como los datos son locales, si borras la app o limpias
  Safari, se pierden. Usa el botón **💾 Exportar** cada cierto tiempo: te
  descarga un archivo `.json`. Guárdalo en tu app Archivos o iCloud.
- **Para recuperar un respaldo** usa el botón **📥 Importar** y elige ese
  archivo `.json`.
- **La app arranca vacía.** Usa el botón **➕ Agregar** para crear cada materia.

---

## 🔄 Si más adelante quieres actualizar la app

1. Cambia los archivos que necesites.
2. En `sw.js`, sube el número de versión (de `mi-carrera-v1` a `mi-carrera-v2`).
   Esto obliga al iPhone a cargar la versión nueva.
3. Vuelve a subir la carpeta a Netlify (si tienes cuenta, en "Deploys" puedes
   arrastrar la carpeta de nuevo).

---

## ✨ Mejoras incluidas en esta versión

- **Instalable como PWA** y funciona sin internet una vez instalada.
- **Importar respaldo** (antes solo se podía exportar).
- **Agregar materias nuevas** desde la app.
- **Eliminar materias** desde la pantalla de edición.
- **Editar el semestre** de una materia (antes solo nota y créditos).
- **Corregido el cálculo del promedio**: ahora cuenta correctamente cualquier
  materia con nota registrada.
- Diseño ajustado al notch / Dynamic Island del iPhone Pro Max.

---

## 💡 Ideas para el futuro (no incluidas aún)

Si quieres, en otra sesión podemos añadir: proyección de promedio con materias
futuras, respaldo automático a iCloud, o una pantalla de inicio con la próxima
materia sugerida.
