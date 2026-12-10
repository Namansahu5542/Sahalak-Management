function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

export function buildWorkerAcceptanceEmail({ workerName, workerEmail, shopName, role, shiftDate, startTime, endTime, appBaseUrl }) {
  const date = String(shiftDate).slice(0, 10);
  const start = String(startTime).slice(0, 5);
  const end = String(endTime).slice(0, 5);
  const greeting = workerName ? `Hello ${workerName},` : "Hello,";
  const details = `${role} at ${shopName} on ${date}, ${start}–${end}`;
  let applicationsUrl = null;

  if (appBaseUrl) {
    const baseUrl = new URL(appBaseUrl);
    if (!["http:", "https:"].includes(baseUrl.protocol)) throw new Error("APP_BASE_URL must use HTTP or HTTPS.");
    applicationsUrl = new URL("/worker/applications", baseUrl).toString();
  }

  return {
    to: workerEmail,
    subject: "Your Sahalak job application was accepted",
    text: `${greeting}\n\nYour application was accepted for ${details}.${applicationsUrl ? `\n\nView your applications: ${applicationsUrl}` : ""}\n\nSahalak`,
    html: `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#171717"><p>${escapeHtml(greeting)}</p><p>Your application was accepted for <strong>${escapeHtml(details)}</strong>.</p>${applicationsUrl ? `<p><a href="${escapeHtml(applicationsUrl)}">View your applications</a></p>` : ""}<p>Sahalak</p></div>`,
  };
}

export async function deliverWorkerAcceptanceEmail(details, { sendMail, isConfigured, appBaseUrl, logger = console }) {
  if (!details || !isConfigured()) return false;
  try {
    await sendMail(buildWorkerAcceptanceEmail({ ...details, appBaseUrl }));
    return true;
  } catch (error) {
    logger.error("Worker application acceptance email failed", { name: error?.name, code: error?.code });
    return false;
  }
}
