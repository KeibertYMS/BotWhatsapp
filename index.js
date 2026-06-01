const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const sqlite3 = require('sqlite3').verbose();
const express = require('express');
const cors = require('cors');
const path = require('path');

// Inicializar base de datos
const db = new sqlite3.Database('./bot_database.db', (err) => {
    if (err) {
        console.error('Error al conectar a la base de datos:', err.message);
    } else {
        console.log('Conectado a la base de datos SQLite.');
        // Crear tabla si no existe
        db.run(`CREATE TABLE IF NOT EXISTS appointments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            phone TEXT,
            datetime TEXT,
            message TEXT
        )`);
    }
});

const fs = require('fs');

// Buscamos la ruta de Chrome o Edge en el sistema para evitar problemas de descarga de Puppeteer
let executablePath = '';
const browserPaths = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
];

for (const browserPath of browserPaths) {
    if (fs.existsSync(browserPath)) {
        executablePath = browserPath;
        break;
    }
}

// Inicializamos el cliente. Usamos LocalAuth para que la sesión se guarde 
// y no tengas que escanear el QR cada vez que reinicies el bot.
const client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: {
        executablePath: executablePath || undefined,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    },
    webVersionCache: {
        type: 'remote',
        remotePath: 'https://raw.githubusercontent.com/wppconnect-team/wa-version/main/html/2.2412.54.html',
    }
});

// Evento: Generación de código QR
client.on('qr', (qr) => {
    console.log('Generando código QR...');
    
    // Lo mostramos en terminal (aunque puede fallar visualmente por el interlineado)
    qrcode.generate(qr, { small: true });

    // Guardamos como imagen para escanear sin errores
    const qrcodeImage = require('qrcode');
    qrcodeImage.toFile('qr.png', qr, {
        color: {
            dark: '#000000',  // Puntos negros
            light: '#FFFFFF' // Fondo blanco (mejor para escaneo)
        }
    }, function (err) {
        if (err) console.error('Error guardando la imagen QR', err);
        else console.log('✅ Se ha guardado el código QR en el archivo "qr.png" en la carpeta de tu proyecto. Ábrelo como una imagen normal para escanearlo más fácilmente.');
    });
});

// Evento: Bot listo y conectado
client.on('ready', () => {
    console.log('¡El bot está listo, autenticado y conectado!');
});

// Objeto en memoria para guardar el estado de cada conversación
const userStates = {};

// Evento: Recepción de mensajes
client.on('message', async (message) => {
    // Ignoramos los estados y los mensajes de grupos para que el bot no se vuelva loco
    if (message.from === 'status@broadcast' || message.from.includes('@g.us')) return;

    console.log(`Mensaje recibido de ${message.from}: ${message.body}`);
    const text = message.body.toLowerCase().trim();
    const from = message.from;

    // Log for debugging @lid
    if (from.endsWith('@lid')) {
        console.log('--- DEBUG LID MESSAGE ---');
        console.log('from:', message.from);
        console.log('author:', message.author);
        console.log('_data:', JSON.stringify(message._data, null, 2));
        console.log('-------------------------');
    }

    // Si el usuario NO tiene un estado guardado (conversación nueva o reiniciada)
    if (!userStates[from]) {
        if (text === 'hola') {
            // Le asignamos el estado 'ESPERANDO_OPCION'
            userStates[from] = 'ESPERANDO_OPCION';
            await message.reply(
                'Bienvenido. ¿Qué deseas hacer?\n' +
                '1. Agendar un servicio.\n' +
                '2. Consultar precios.\n' +
                '3. Hablar con un humano.'
            );
        }
        return; 
    }

    // Si el usuario está en el estado 'ESPERANDO_DATOS_CITA'
    if (userStates[from] === 'ESPERANDO_DATOS_CITA') {
        const contact = await message.getContact();
        console.log('Contact details:', { id: contact.id, number: contact.number, isMe: contact.isMe });
        const realNumber = (contact.id && contact.id.user) ? contact.id.user : contact.number;
        const phone = '+' + realNumber; 
        const datetime = new Date().toLocaleString();
        const userMessage = message.body;

        db.run(`INSERT INTO appointments (phone, datetime, message) VALUES (?, ?, ?)`, [phone, datetime, userMessage], async function(err) {
            if (err) {
                console.error(err.message);
                await message.reply('❌ Hubo un error al guardar tu cita. Por favor, intenta de nuevo más tarde.');
            } else {
                await message.reply(`✅ Tu cita ha sido agendada con éxito.\nHemos guardado tus datos (Número: ${phone}) y nos pondremos en contacto contigo pronto.`);
            }
        });

        delete userStates[from]; // Terminamos el flujo
        return;
    }

    // Si el usuario SÍ tiene estado (ya dijo hola y le enviamos el menú)
    if (userStates[from] === 'ESPERANDO_OPCION') {
        switch (text) {
            case '1':
                // Cambiamos el estado para esperar los datos
                userStates[from] = 'ESPERANDO_DATOS_CITA';
                await message.reply('✅ Has elegido *Agendar un servicio*. Por favor, envíanos un solo mensaje con tu *dirección o requerimiento* y la *fecha/hora* deseada:');
                break;
            case '2':
                await message.reply('✅ Has elegido *Consultar precios*.\n- Servicio A: $10\n- Servicio B: $20\n- Servicio VIP: $35');
                delete userStates[from]; // Terminamos el flujo
                break;
            case '3':
                await message.reply('✅ Has elegido *Hablar con un humano*. Por favor espera en línea, en breve un asesor te atenderá.');
                delete userStates[from]; // Terminamos el flujo
                break;
            default:
                // Si responde algo que no sea 1, 2 o 3
                await message.reply('⚠️ Opción no válida. Por favor, responde únicamente con el número *1*, *2* o *3*.');
                break;
        }
    }
});

// === SERVIDOR WEB Y API ===
const app = express();
app.use(cors());
app.use(express.static(path.join(__dirname, 'public')));

// Ruta para obtener las citas
app.get('/api/appointments', (req, res) => {
    db.all('SELECT * FROM appointments ORDER BY id DESC', [], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows);
    });
});

// Ruta para eliminar una cita
app.delete('/api/appointments/:id', (req, res) => {
    const id = req.params.id;
    db.run('DELETE FROM appointments WHERE id = ?', id, function(err) {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json({ message: 'Cita eliminada', changes: this.changes });
    });
});

app.listen(3000, () => {
    console.log('🌐 Interfaz web iniciada en http://localhost:3000');
});

// Inicializamos el bot
client.initialize();
