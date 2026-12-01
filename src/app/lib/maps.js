// Plain helpers safe to use in server and client modules. Google Maps URLs need no API key.
const isValidPoint = (lat, lng) =>
  Number.isFinite(Number(lat)) && Number.isFinite(Number(lng)) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;

const formatPoint = (lat, lng) => `${Number(lat).toFixed(6)},${Number(lng).toFixed(6)}`;

/** Opens Google Maps with directions to the shop from wherever the visitor is. */
export function googleMapsDirectionsUrl(lat, lng) {
  return isValidPoint(lat, lng)
    ? `https://www.google.com/maps/dir/?api=1&destination=${formatPoint(lat, lng)}`
    : null;
}

/** Opens Google Maps showing the pin. */
export function googleMapsViewUrl(lat, lng) {
  return isValidPoint(lat, lng)
    ? `https://www.google.com/maps/search/?api=1&query=${formatPoint(lat, lng)}`
    : null;
}
