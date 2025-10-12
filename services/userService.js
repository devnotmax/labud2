const fs = require("fs");
const { dbFile } = require("../config");
const { encrypt, decrypt } = require("../utils/crypto");

function loadUsers() {
  if (fs.existsSync(dbFile)) {
    return JSON.parse(fs.readFileSync(dbFile, "utf-8"));
  }
  return {};
}

function saveUsers(users) {
  fs.writeFileSync(dbFile, JSON.stringify(users, null, 2));
}

function getUserData(chatId) {
  const users = loadUsers();
  const user = users[chatId];

  if (user && user.password) {
    user.password = decrypt(user.password);
  }

  return user || null;
}

function saveUserData(chatId, data) {
  const users = loadUsers();
  const currentUserData = users[chatId] || {};

  // Si hay una nueva contraseña, la encriptamos antes de guardarla.
  if (data.password) {
    data.password = encrypt(data.password);
  }

  users[chatId] = { ...currentUserData, ...data };
  saveUsers(users);
}

function isUserConfigured(chatId) {
  const users = loadUsers();
  const user = users[chatId];
  return user && user.email && user.password;
}

function deleteUserData(chatId) {
  const users = loadUsers();
  if (users[chatId]) {
    // Borrar el archivo CV asociado si existe
    if (users[chatId].cvPath && fs.existsSync(users[chatId].cvPath)) {
      fs.unlinkSync(users[chatId].cvPath);
    }
    delete users[chatId];
    saveUsers(users);
    return true; // Éxito
  }
  return false; // No se encontró al usuario
}

module.exports = {
  getUserData,
  saveUserData,
  isUserConfigured,
  deleteUserData,
};
