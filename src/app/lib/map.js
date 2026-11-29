// Plain helpers (safe in server and client code). Google Maps links need no API key.

const valid = (lat, lng) => Number.isFinite(Number(lat)) && Number.isFinite(Number(lng)) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
const point = (lat, lng) => `${Number(lat).toFixed(6)},${Number(lng).toFixed(6)}`;

/** Opens Google Maps with directions to the shop from wherever the visitor is. */
export function googleMapsDirectionsUrl(lat, lng) {
  return valid(lat, lng) ? `https://www.google.com/maps/dir/?api=1&destination=${point(lat, lng)}` : null;
}

/** Opens Google Maps showing the pin, so a person can check the spot (satellite view is one tap away). */
export function googleMapsViewUrl(lat, lng) {
  return valid(lat, lng) ? `https://www.google.com/maps/search/?api=1&query=${point(lat, lng)}` : null;
}