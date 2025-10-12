const fs = require("fs");
const userService = require("../services/userService");
const emailService = require("../services/emailService");
const messages = require("../locales/es.json");

// Añade templateUploadState aquí también si lo usas en algún comando, aunque en este caso solo se inicializa en messageHandler
function registerCommandHandlers(
  bot,
  setupState,
  cvUploadState,
  templateUploadState
) {
  // --- COMANDO /start ---
  bot.onText(/\/start/, (msg) => {
    const chatId = msg.chat.id;

    const statusMessage = userService.isUserConfigured(chatId)
      ? messages.start.configured
      : messages.start.notConfigured;

    const commandList = [
      "/config - Configurar tus datos",
      "/cargar_cv - Subir o actualizar tu CV",
      "/plantilla - Subir tu plantilla HTML", // <-- NUEVO
      "/enviar - Enviar una postulación",
      "/miinfo - Ver tu configuración",
      "/borrar - Eliminar tus datos",
      "/clear - Limpiar mis mensajes",
      "/help - Ayuda completa",
    ].join("\n");

    const fullMessage = [
      messages.start.header,
      "",
      statusMessage,
      "",
      messages.start.commandsHeader,
      commandList,
      "",
      messages.start.footer,
    ].join("\n");

    bot.sendMessage(chatId, fullMessage);
  });

  // --- COMANDO /help ---
  bot.onText(/\/help/, (msg) => {
    const chatId = msg.chat.id;
    const helpMessage = messages.helpCommand.join("\n");
    bot.sendMessage(chatId, helpMessage, { parse_mode: "Markdown" });
  });

  // --- COMANDO /config ---
  bot.onText(/\/config/, (msg) => {
    const chatId = msg.chat.id;
    setupState[chatId] = { step: 1, data: {} };
    bot.sendMessage(chatId, messages.config.initialMessage.join("\n"), {
      parse_mode: "Markdown",
    });
  });

  // --- COMANDO /cargar_cv ---
  bot.onText(/\/cargar_cv/, (msg) => {
    const chatId = msg.chat.id;
    cvUploadState[chatId] = true;
    bot.sendMessage(chatId, messages.cv.prompt);
  });

  // --- NUEVO COMANDO /plantilla ---
  bot.onText(/\/plantilla/, (msg) => {
    const chatId = msg.chat.id;
    templateUploadState[chatId] = true; // Activa el estado para la carga de plantilla
    bot.sendMessage(chatId, messages.template.prompt.join("\n"), {
      parse_mode: "Markdown",
    });
  });

  // --- COMANDO /miinfo (Actualizado) ---
  bot.onText(/\/miinfo/, (msg) => {
    const chatId = msg.chat.id;
    const userData = userService.getUserData(chatId);

    if (!userData || !userData.email) {
      return bot.sendMessage(chatId, messages.miinfo.notConfigured);
    }

    const cvStatus =
      userData.cvPath && fs.existsSync(userData.cvPath)
        ? messages.miinfo.cvLoaded
        : messages.miinfo.cvNotLoaded;

    const passwordStatus = userData.password
      ? messages.miinfo.passwordValue
      : messages.miinfo.passwordNotSet;

    const plantillaStatus =
      userData.templatePath && fs.existsSync(userData.templatePath)
        ? messages.miinfo.templatePersonalized
        : messages.miinfo.templateGeneric;

    const infoMessage = [
      messages.miinfo.header,
      "",
      `${messages.miinfo.email} ${userData.email}`,
      `${messages.miinfo.password} ${passwordStatus}`,
      `${messages.miinfo.cv} ${cvStatus}`,
      `${messages.miinfo.template} ${plantillaStatus}`, // <-- NUEVA LÍNEA para la plantilla
      "",
      messages.miinfo.footer,
    ].join("\n");

    bot.sendMessage(chatId, infoMessage, { parse_mode: "Markdown" });
  });

  // --- COMANDO /borrar ---
  bot.onText(/\/borrar/, (msg) => {
    const chatId = msg.chat.id;
    if (userService.deleteUserData(chatId)) {
      bot.sendMessage(chatId, messages.borrar.success);
    } else {
      bot.sendMessage(chatId, messages.borrar.notFound);
    }
  });

  // --- COMANDO /enviar ---
  bot.onText(/\/enviar (.+)/, async (msg, match) => {
    const chatId = msg.chat.id;

    if (!userService.isUserConfigured(chatId)) {
      return bot.sendMessage(chatId, messages.enviar.notConfigured);
    }

    const fullInput = match[1];
    const parts = fullInput.split(";");

    const mainInfo = parts[0].trim();
    const customParagraph =
      parts.length > 1 ? parts.slice(1).join(";").trim() : null;

    const mainParts = mainInfo.split(",").map((s) => s.trim());

    if (mainParts.length < 3) {
      return bot.sendMessage(chatId, messages.enviar.badFormat, {
        parse_mode: "Markdown",
      });
    }

    const correoDestino = mainParts[0];
    const posicion = mainParts[1];
    const asunto = mainParts.slice(2).join(", ").trim();

    if (!correoDestino || !posicion || !asunto) {
      return bot.sendMessage(chatId, messages.enviar.badFormat, {
        parse_mode: "Markdown",
      });
    }

    const userData = userService.getUserData(chatId);
    bot.sendMessage(chatId, messages.enviar.sending);

    try {
      await emailService.sendApplicationEmail(
        userData,
        correoDestino,
        posicion,
        asunto,
        customParagraph
      );

      const cvStatus =
        userData.cvPath && fs.existsSync(userData.cvPath)
          ? messages.enviar.cvAttached
          : messages.enviar.cvNotIncluded;

      let successMessage = messages.enviar.success.join("\n");
      successMessage = successMessage
        .replace("{{correoDestino}}", correoDestino)
        .replace("{{posicion}}", posicion)
        .replace("{{asunto}}", asunto)
        .replace("{{cvStatus}}", cvStatus);

      bot.sendMessage(chatId, successMessage, { parse_mode: "Markdown" });
    } catch (error) {
      console.error(error);
      let errorMsg = messages.enviar.error;
      if (error.message.includes("Invalid login")) {
        errorMsg += messages.enviar.errorInvalidLogin;
      } else {
        errorMsg += error.message;
      }
      bot.sendMessage(chatId, errorMsg);
    }
  });

  // --- COMANDO /clear ---
  bot.onText(/\/clear/, async (msg) => {
    const chatId = msg.chat.id;
    const userMessageId = msg.message_id;

    const initialReply = await bot.sendMessage(chatId, messages.clear.start);

    for (let i = 0; i <= 100; i++) {
      if (userMessageId - i <= 0) break;
      try {
        await bot.deleteMessage(chatId, userMessageId - i);
      } catch (error) {}
    }

    try {
      await bot.deleteMessage(chatId, initialReply.message_id);
    } catch (e) {}

    const finalMsg = await bot.sendMessage(chatId, messages.clear.success);
    setTimeout(() => {
      bot.deleteMessage(chatId, finalMsg.message_id).catch(() => {});
    }, 4000);
  });
}

module.exports = { registerCommandHandlers };
