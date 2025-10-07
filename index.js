require("dotenv").config();
const TelegramBot = require("node-telegram-bot-api");
const nodemailer = require("nodemailer");
const fs = require("fs");

// Configuración del bot
const bot = new TelegramBot(process.env.TELEGRAM_BOT_TOKEN, { polling: true });

// Configuración del correo
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// Leer plantilla
const plantilla = fs.readFileSync("carta.txt", "utf-8");

// Escuchar mensajes
bot.on("message", async (msg) => {
  const chatId = msg.chat.id;
  const texto = msg.text;

  const partes = texto.split(",");
  if (partes.length !== 2) {
    bot.sendMessage(
      chatId,
      "Formato incorrecto. Usa: correo@ejemplo.com, Posición"
    );
    return;
  }

  const correoDestino = partes[0].trim();
  const posicion = partes[1].trim();

  const cartaPersonalizada = plantilla.replace("{{POSICION}}", posicion);

  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: correoDestino,
    subject: `Aplicación para ${posicion}`,
    text: cartaPersonalizada
    // attachments: [{ filename: "CV.pdf", path: "./cv.pdf" }],
  };

  try {
    await transporter.sendMail(mailOptions);
    bot.sendMessage(chatId, `Correo enviado a ${correoDestino} ✅`);
  } catch (error) {
    console.error(error);
    bot.sendMessage(chatId, "Error al enviar el correo ❌");
  }
});
