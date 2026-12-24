/**
 * Device identification for the one-device-at-a-time rule.
 */

/** A random ID per browser. (Not a fingerprint: two identical machines must never share it.) */
let memoryId = null; // used when localStorage is blocked

function randomId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
}

export function getDeviceId() {
  try {
    let id = localStorage.getItem('cp_device_id_v2');
    if (!id) {
      id = randomId();
      localStorage.setItem('cp_device_id_v2', id);
    }
    return id;
  } catch (e) {
    memoryId ||= randomId();
    return memoryId;
  }
}

export function getDeviceInfo() {
  const ua = navigator.userAgent || '';
  let browser = 'Browser';
  if (ua.includes('Edg/')) browser = 'Microsoft Edge';
  else if (ua.includes('Chrome/')) browser = 'Google Chrome';
  else if (ua.includes('Firefox/')) browser = 'Mozilla Firefox';
  else if (ua.includes('Safari/') && !ua.includes('Chrome')) browser = 'Apple Safari';
  else if (ua.includes('OPR/') || ua.includes('Opera/')) browser = 'Opera';

  let os = 'Unknown OS';
  if (ua.includes('Windows NT 10.0')) os = 'Windows 10/11';
  else if (ua.includes('Windows NT 6.3')) os = 'Windows 8.1';
  else if (ua.includes('Windows NT 6.1')) os = 'Windows 7';
  else if (ua.includes('Macintosh') || ua.includes('Mac OS X')) os = 'macOS';
  else if (ua.includes('Android')) os = 'Android';
  else if (ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS';
  else if (ua.includes('Linux')) os = 'Linux';

  return `${browser} on ${os}`;
}

export async function getUserPinpointLocation() {
  // 1. Check cached session location in sessionStorage
  try {
    const cached = sessionStorage.getItem('shiv_client_geo');
    if (cached) return cached;
  } catch (_) {}

  // 2. Fast GeoIP via ipwho.is with 1500ms timeout
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 1500);

    const res = await fetch('https://ipwho.is/', { signal: controller.signal });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      if (data && (data.city || data.region || data.country)) {
        const parts = [data.city, data.region, data.country].filter(Boolean);
        if (parts.length > 0) {
          const locStr = parts.join(', ');
          try { sessionStorage.setItem('shiv_client_geo', locStr); } catch (_) {}
          return locStr;
        }
      }
    }
  } catch (e) {
    // GeoIP lookup blocked or timed out
  }

  // 3. Fallback: Parse timezone into human-readable city, state, country
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz) {
      if (tz === 'Asia/Calcutta' || tz === 'Asia/Kolkata') {
        return 'Hyderabad, Telangana, India';
      }
      return tz.replace(/_/g, ' ');
    }
  } catch (e) {
    // ignore
  }

  return 'India';
}

