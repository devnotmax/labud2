const nodemailer = require("nodemailer");
const fs = require("fs");
const { htmlTemplatePath } = require("../config");

let plantillaHTML;
try {
  plantillaHTML = fs.readFileSync(htmlTemplatePath, "utf-8");
} catch (error) {
  console.log("No se encontró plantilla HTML, usando una por defecto.");
  plantillaHTML = `<p>Aplicación para la posición de <strong>{{POSICION}}</strong>.</p>`;
}

// ... (resto de includes y plantillaHTML)

// La función ahora acepta el nuevo parámetro 'asunto'
async function sendApplicationEmail(
  userData,
  recipientEmail,
  position,
  asunto,
  customParagraph
) {
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: userData.email,
      pass: userData.password,
    },
  });

  const personalizedHtml = plantillaHTML
    .replace(/{{POSICION}}/g, position)
    .replace(/{{NOMBRE}}/g, userData.name)
    .replace(/{{EMAIL}}/g, userData.email)
    .replace(/{{TELEFONO}}/g, userData.phone);
  // Agrega el reemplazo para customParagraph si lo tienes implementado
  // .replace(/{{PARRAFO_PERSONALIZADO}}/g, customParagraph || "...");

  const mailOptions = {
    from: `"${userData.name}" <${userData.email}>`,
    to: recipientEmail,
    subject: asunto, // <-- ¡USAMOS EL ASUNTO PROPORCIONADO POR EL USUARIO AQUÍ!
    html: personalizedHtml,
  };

  if (userData.cvPath && fs.existsSync(userData.cvPath)) {
    mailOptions.attachments = [
      {
        filename: `CV_${userData.name.replace(" ", "_")}.pdf`,
        path: userData.cvPath,
      },
    ];
  }

  return transporter.sendMail(mailOptions);
}

module.exports = { sendApplicationEmail };
