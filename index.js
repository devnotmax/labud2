// Carga la configuración centralizada
const config = require("./config");

// Importa las librerías necesarias
const TelegramBot = require("node-telegram-bot-api");

// Importa los manejadores
const { registerCommandHandlers } = require("./handlers/commandHandler");
const { registerMessageHandler } = require("./handlers/messageHandler");

// --- Inicialización del Bot ---
const bot = new TelegramBot(config.telegramBotToken, { polling: true });

// --- Manejo de Estado en Memoria ---
// Estos objetos guardan el estado de la conversación para cada usuario.
const setupState = {};
const cvUploadState = {};
const templateUploadState = {}; // <-- NUEVO ESTADO PARA LA PLANTILLA

// --- Registro de Handlers ---
// Pasamos la instancia del bot y los objetos de estado a nuestros manejadores.
registerCommandHandlers(bot, setupState, cvUploadState, templateUploadState); // <-- Pasa templateUploadState
registerMessageHandler(bot, setupState, cvUploadState, templateUploadState); // <-- Pasa templateUploadState

// --- Mensaje de Inicio ---
console.log("🤖 Bot iniciado correctamente");
console.log("🔐 Sistema de encriptación activo");
