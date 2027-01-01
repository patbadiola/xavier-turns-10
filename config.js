// Paste the Google Apps Script web app URL between the quotes (see README.md).
window.RSVP_URL = "https://script.google.com/macros/s/AKfycbzyPn018qvEkazkMYdRX-mHXdIFkPrMlHbR_k6Zrpq4J7hgVtGhhwBxCGyUMu5mzzHG/exec";

window.askServer = async (body) => {
  const local = ["localhost", "127.0.0.1"].includes(location.hostname);
  // The preview on this computer uses practice data, so testing never touches the real guest list
  const url = local ? "/api" : window.RSVP_URL;
  if (!url) throw new Error("RSVP is not open yet. Please message Xavier's family for now.");
  let reply;
  try {
    // A plain-text body keeps this a simple request: Apps Script cannot answer a CORS preflight.
    const res = await fetch(url, { method: "POST", body: JSON.stringify(body), signal: AbortSignal.timeout(30000) });
    reply = await res.json();
  } catch {
    throw new Error("No connection to the guest list. Check your internet, then try again.");
  }
  if (!reply.ok) throw new Error(reply.error);
  return reply;
};
