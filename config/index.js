// Añadimos el módulo 'fs' para poder escribir en el sistema de archivos
const fs = require("fs");
const path = require("path"); // Usamos path para una ruta más robusta

// Carga las variables de entorno del archivo .env
require("dotenv").config();
const crypto = require("crypto");

// Definimos la ruta al archivo .env
const envPath = path.resolve(__dirname, "../.env");

// Obtenemos la clave de las variables de entorno
let encryptionKey = process.env.ENCRYPTION_KEY;

// Si la clave NO existe, la creamos y la guardamos
if (!encryptionKey) {
  console.log(
    "⚠️  Clave de encriptación no encontrada. Generando y guardando una nueva..."
  );

  // 1. Generamos la nueva clave
  const newKey = crypto.randomBytes(32).toString("hex");

  // 2. Preparamos la línea que se escribirá en el archivo .env
  const envLine = `\nENCRYPTION_KEY=${newKey}\n`;

  // 3. La añadimos al archivo .env (o lo creamos si no existe)
  fs.appendFileSync(envPath, envLine, { encoding: "utf8" });

  // 4. Actualizamos la variable en el entorno de ejecución actual
  //    para que el bot pueda usarla inmediatamente.
  encryptionKey = newKey;

  console.log("✅ Clave guardada automáticamente en tu archivo .env.");
}

// Exportamos todas las variables de configuración para que sean accesibles en el resto de la app
module.exports = {
  telegramBotToken: process.env.TELEGRAM_BOT_TOKEN,
  encryptionKey: encryptionKey, // Usamos la variable que ya verificamos
  algorithm: "aes-256-cbc",
  dbFile: "./users_encrypted.json",
  htmlTemplatePath: "./asset/carta.html",
};
