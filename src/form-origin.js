// Railway can advertise the custom domain while still serving the generated URL.
const railwayHost = "bot-production-2d28331f.up.railway.app";

module.exports = function sameSiteForm(headers, publicDomain) {
  const host = (headers.host || "").toLowerCase();
  const configured = (publicDomain || "").toLowerCase();
  if (!host || (configured && host !== configured && host !== railwayHost))
    return false;
  return headers.origin === "https://" + host &&
    (!headers["sec-fetch-site"] || headers["sec-fetch-site"] === "same-origin");
};
