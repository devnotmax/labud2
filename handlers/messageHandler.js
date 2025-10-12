const fs = require("fs");
const path = require("path");
const https = require("https");
const userService = require("../services/userService");
const messages = require("../locales/es.json"); // Importamos mensajes para todos los textos

// Directorios para guardar archivos de usuario
const cvsDir = path.join(__dirname, "../cvs");
const userTemplatesDir = path.join(__dirname, "../user_templates");

// Aseguramos que los directorios existan
if (!fs.existsSync(cvsDir)) fs.mkdirSync(cvsDir);
if (!fs.existsSync(userTemplatesDir)) fs.mkdirSync(userTemplatesDir);

// Recibe los tres estados: setup, cvUpload y templateUpload
function registerMessageHandler(
  bot,
  setupState,
  cvUploadState,
  templateUploadState
) {
  bot.on("message", async (msg) => {
    const chatId = msg.chat.id;

    // Si es un comando, lo ignoramos aquí
    if (msg.text && msg.text.startsWith("/")) return;

    // --- Flujo de Carga de Plantilla HTML Personalizada ---
    if (templateUploadState[chatId]) {
      if (msg.document && msg.document.mime_type === "text/html") {
        const fileId = msg.document.file_id;
        const fileLink = await bot.getFileLink(fileId);

        const filePath = path.join(userTemplatesDir, `template_${chatId}.html`);

        const fileStream = fs.createWriteStream(filePath);
        https
          .get(fileLink, (response) => {
            response.pipe(fileStream);
            fileStream.on("finish", () => {
              fileStream.close();
              userService.saveUserData(chatId, { templatePath: filePath });
              delete templateUploadState[chatId]; // Desactiva el estado
              bot.sendMessage(chatId, messages.template.success);
            });
          })
          .on("error", (err) => {
            console.error("Error al descargar plantilla:", err);
            bot.sendMessage(chatId, messages.template.downloadError);
          });
      } else {
        bot.sendMessage(chatId, messages.template.invalidFile);
      }
      return; // Importante: salir para no entrar en otros flujos
    }

    // --- Flujo de Carga de CV ---
    if (cvUploadState[chatId]) {
      if (msg.document && msg.document.mime_type === "application/pdf") {
        const fileId = msg.document.file_id;
        const fileLink = await bot.getFileLink(fileId);

        const filePath = path.join(cvsDir, `cv_${chatId}.pdf`);

        const fileStream = fs.createWriteStream(filePath);
        https
          .get(fileLink, (response) => {
            response.pipe(fileStream);
            fileStream.on("finish", () => {
              fileStream.close();
              userService.saveUserData(chatId, { cvPath: filePath });
              delete cvUploadState[chatId]; // Desactiva el estado
              bot.sendMessage(chatId, messages.cv.success);
            });
          })
          .on("error", (err) => {
            console.error("Error al descargar CV:", err);
            bot.sendMessage(chatId, messages.cv.downloadError);
          });
      } else {
        bot.sendMessage(chatId, messages.cv.invalidFile);
      }
      return; // Importante: salir para no entrar en otros flujos
    }

    // --- Flujo de Configuración ---
    if (setupState[chatId]) {
      const state = setupState[chatId];

      switch (state.step) {
        case 1: // Recibir Nombre Completo
          state.data.name = msg.text.trim();
          state.step = 2;
          bot.sendMessage(
            chatId,
            `${messages.config.nameSaved.replace(
              "{{name}}",
              state.data.name
            )}\n\n${messages.config.promptEmail}`
          );
          break;

        case 2: // Recibir Email
          const email = msg.text.trim();
          if (!email.includes("@gmail.com")) {
            bot.sendMessage(chatId, messages.config.invalidEmail);
            return;
          }
          state.data.email = email;
          state.step = 3;
          bot.sendMessage(
            chatId,
            `${messages.config.emailSaved.replace("{{email}}", email)}\n\n${
              messages.config.promptPassword
            }`,
            { parse_mode: "Markdown" }
          );
          break;

        case 3: // Recibir Contraseña
          const password = msg.text.trim().replace(/\s/g, "");
          try {
            await bot.deleteMessage(chatId, msg.message_id); // Intentamos borrar la contraseña por seguridad
          } catch (e) {
            console.warn(
              "No se pudo borrar el mensaje de la contraseña.",
              e.message
            );
          }

          if (password.length !== 16) {
            bot.sendMessage(
              chatId,
              messages.config.invalidPasswordLength.replace(
                "{{length}}",
                password.length
              )
            );
            return;
          }
          state.data.password = password; // Se encriptará al guardar
          state.step = 4;
          bot.sendMessage(
            chatId,
            `${messages.config.passwordSaved}\n\n${messages.config.promptPhone}`,
            { parse_mode: "Markdown" }
          );
          break;

        case 4: // Recibir Teléfono y guardar todo
          state.data.phone = msg.text.trim();

          userService.saveUserData(chatId, state.data);

          delete setupState[chatId]; // Limpiamos el estado de configuración

          bot.sendMessage(chatId, messages.config.completed, {
            parse_mode: "Markdown",
          });
          break;
      }
    }
  });
}

module.exports = { registerMessageHandler };
