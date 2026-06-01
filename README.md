# WhatsApp Bot de Citas con Panel Web

Un bot automático para WhatsApp construido con Node.js, SQLite y Express. Permite a los clientes agendar citas directamente desde WhatsApp, guardándolas en una base de datos local y permitiendo a los administradores gestionar las citas desde un Panel Web moderno y responsivo.

## Características

- 🤖 Flujo conversacional automatizado
- 📅 Sistema de agendamiento de citas integrado
- 💾 Base de datos SQLite local (`bot_database.db`)
- 🌐 Panel Web de gestión (Dashboard) en tiempo real
- 🎨 Diseño moderno (Modo oscuro, Glassmorphism)
- 🔒 Privacidad y seguridad integradas

## Tecnologías

- Node.js
- `whatsapp-web.js` (API de WhatsApp)
- `sqlite3` (Base de datos)
- `express` (Servidor web)
- Vanilla JS, HTML5, CSS3 (Frontend)

## Instalación

1. Clona este repositorio.
2. Instala las dependencias:
   ```bash
   npm install
   ```

## Uso

1. Ejecuta el bot:
   ```bash
   node index.js
   ```
2. Abre el archivo `qr.png` que se generará en la carpeta raíz y escanéalo con tu WhatsApp (Dispositivos Vinculados).
3. Una vez autenticado, el bot estará en línea y escuchando mensajes.
4. Ingresa a `http://localhost:3000` en tu navegador para ver el Panel de Citas.

## Notas importantes

- La carpeta `.wwebjs_auth/` guarda tu sesión de WhatsApp para no tener que escanear el QR en el futuro.
- **NO compartas** los archivos `bot_database.db` ni la carpeta `.wwebjs_auth/`, ya que contienen datos personales de clientes y tokens de sesión.
- Este proyecto utiliza `--no-sandbox` y forzamiento de versión para mantener la estabilidad de `whatsapp-web.js` ante actualizaciones de WhatsApp Web.
