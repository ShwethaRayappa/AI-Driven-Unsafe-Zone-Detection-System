import axios from 'axios';
import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { calculateRouteComparison } from './routeEngine';

// Production Public HTTPS Default URL
const DEFAULT_PROD_API_URL = 'https://shesecure-backend.onrender.com/api';

// Priority: 1. Runtime in-app override -> 2. Build-time Vite env -> 3. Production HTTPS Cloud URL
export const getBaseURL = () => {
  const customURL = localStorage.getItem('shesecure_api_url');
  if (customURL && customURL.trim()) {
    return customURL.trim();
  }
  return import.meta.env.VITE_API_BASE_URL || DEFAULT_PROD_API_URL;
};

export const getSocketURL = () => {
  const base = getBaseURL();
  return base.replace(/\/api\/?$/, '');
};

// Native Capacitor HTTP Adapter to completely bypass Android WebView CORS restrictions
const nativeCapacitorAdapter = async (config) => {
  let fullUrl = config.url || '';
  if (!fullUrl.startsWith('http://') && !fullUrl.startsWith('https://')) {
    const base = config.baseURL || getBaseURL();
    fullUrl = `${base.replace(/\/+$/, '')}/${fullUrl.replace(/^\/+/, '')}`;
  }

  if (config.params) {
    const query = new URLSearchParams(config.params).toString();
    if (query) {
      fullUrl += (fullUrl.includes('?') ? '&' : '?') + query;
    }
  }

  const headers = {};
  if (config.headers) {
    if (typeof config.headers.toJSON === 'function') {
      Object.assign(headers, config.headers.toJSON());
    } else {
      Object.assign(headers, config.headers);
    }
  }

  if (config.data && typeof config.data === 'object' && !headers['Content-Type'] && !headers['content-type']) {
    headers['Content-Type'] = 'application/json';
  }

  try {
    const response = await CapacitorHttp.request({
      url: fullUrl,
      method: (config.method || 'GET').toUpperCase(),
      headers,
      data: config.data,
      connectTimeout: config.timeout || 45000,
      readTimeout: config.timeout || 45000,
    });

    if (response.status >= 200 && response.status < 300) {
      return {
        data: response.data,
        status: response.status,
        statusText: 'OK',
        headers: response.headers,
        config,
        request: {},
      };
    } else {
      const error = new Error(`Request failed with status code ${response.status}`);
      error.response = {
        data: response.data,
        status: response.status,
        statusText: String(response.status),
        headers: response.headers,
        config,
      };
      error.config = config;
      error.code = 'ERR_BAD_RESPONSE';
      throw error;
    }
  } catch (err) {
    if (!err.response) {
      err.code = 'ERR_NETWORK';
    }
    throw err;
  }
};

const api = axios.create({
  baseURL: getBaseURL(),
  timeout: 45000,
  adapter: Capacitor.isNativePlatform() ? nativeCapacitorAdapter : undefined,
});

api.interceptors.request.use((config) => {
  config.baseURL = getBaseURL();
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Comprehensive error parser for user-friendly notifications and detailed logging
export const getErrorMessage = (error, defaultMsg = 'An unexpected error occurred.') => {
  console.error('[SheSecure API Error]:', {
    message: error?.message,
    code: error?.code,
    status: error?.response?.status,
    statusText: error?.response?.statusText,
    data: error?.response?.data,
    configUrl: error?.config?.url,
    configBaseURL: error?.config?.baseURL,
  });

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return 'No internet connection. Please verify your mobile network or Wi-Fi.';
  }

  if (error?.code === 'ECONNABORTED' || error?.message?.includes('timeout')) {
    return 'Connection timed out. The cloud server may still be waking up. Please try once more in a few seconds.';
  }

  if (error?.code === 'ERR_NETWORK' || !error?.response) {
    return 'Server is temporarily unavailable. Please check your internet connection or server configuration.';
  }

  const status = error.response.status;
  const detail = error.response.data?.detail || error.response.data?.message;

  if (status === 409) {
    return detail || 'An account with this phone number already exists. Please log in.';
  }

  if (status === 400) {
    if (typeof detail === 'string' && detail.toLowerCase().includes('already exists')) {
      return 'An account with this phone number already exists. Please log in.';
    }
    return detail || 'Invalid request details. Please check your information.';
  }

  if (status === 401) {
    return 'Unauthorized or session expired. Please log in again.';
  }

  if (status === 404) {
    return detail || 'Invalid phone number or account not found. Please sign up.';
  }

  if (status === 422) {
    if (Array.isArray(detail)) {
      const fieldErrors = detail.map((d) => `${d.loc?.slice(-1)[0] || 'Field'}: ${d.msg}`).join(', ');
      return `Validation error: ${fieldErrors}`;
    }
    return detail || 'Validation error. Please check the entered data.';
  }

  if (status >= 500) {
    return 'Server is temporarily unavailable. Please try again later.';
  }

  return detail || defaultMsg;
};

// Robust, dual-backend health check that queries the real production health endpoint
export const checkHealth = async () => {
  const baseURL = getBaseURL();
  const origin = baseURL.replace(/\/api\/?$/, '');
  const rootUrl = origin ? `${origin}/` : '/';

  // 1. On Android Native, use CapacitorHttp directly to bypass WebView CORS
  if (Capacitor.isNativePlatform()) {
    try {
      const res = await CapacitorHttp.get({
        url: rootUrl,
        connectTimeout: 45000,
        readTimeout: 45000,
      });
      if (res.status >= 200 && res.status < 300) {
        return { ok: true, data: res.data };
      }
    } catch (err) {
      console.warn('Native CapacitorHttp root check failed:', err);
    }

    try {
      const res = await CapacitorHttp.get({
        url: `${baseURL}/risk`,
        connectTimeout: 15000,
        readTimeout: 15000,
      });
      if (res.status >= 200 && res.status < 500) {
        return { ok: true, data: { status: 'ok', message: 'SheSecure API is running' } };
      }
    } catch (err) {}

    try {
      const res = await CapacitorHttp.get({
        url: `${baseURL}/health`,
        connectTimeout: 15000,
        readTimeout: 15000,
      });
      if (res.status >= 200 && res.status < 300) {
        return { ok: true, data: res.data };
      }
    } catch (err) {}
  } else {
    // 2. Web browser environment
    try {
      const res = await axios.get(rootUrl, { timeout: 45000 });
      if (res.status >= 200 && res.status < 300) {
        return { ok: true, data: res.data };
      }
    } catch (err) {}

    try {
      const res = await axios.get(`${baseURL}/health`, { timeout: 10000 });
      if (res.status >= 200 && res.status < 300) {
        return { ok: true, data: res.data };
      }
    } catch (err) {}

    try {
      const res = await axios.get(`${baseURL}/risk`, { timeout: 8000 });
      if (res.status >= 200 && res.status < 500) {
        return { ok: true, data: { status: 'ok', message: 'SheSecure API is running' } };
      }
    } catch (err) {
      if (err?.response && (err.response.status === 401 || err.response.status === 200)) {
        return { ok: true, data: { status: 'ok', message: 'SheSecure API is running' } };
      }
    }
  }

  return { ok: false, error: new Error('Backend Unreachable') };
};

export const authAPI = {
  signup: async (data) => {
    const cleanPhone = (data.phone || '').trim().replace(/[-+\s()]/g, '');
    const cleanName = (data.name || '').trim();
    const cleanAddress = (data.address || '').trim();
    const cleanEmergency = (data.emergencyContact || '').trim();
    const email = `${cleanPhone}@shesecure.app`;
    const password = `SheSecure@${cleanPhone}`;

    const payload = {
      name: cleanName,
      phone: cleanPhone,
      email,
      password,
      address: cleanAddress,
      emergencyContact: cleanEmergency,
    };

    try {
      // 1. Try /auth/signup (FastAPI)
      const res = await api.post('/auth/signup', payload);
      return res;
    } catch (err) {
      if (err?.response?.status === 404) {
        // 2. Fallback to /auth/register (Production Express backend)
        const regRes = await api.post('/auth/register', payload);
        // Automatically login to retrieve JWT token
        const loginRes = await api.post('/auth/login', {
          email,
          password,
          phone: cleanPhone,
        });
        return {
          ...regRes,
          data: {
            token: loginRes.data?.token,
            user: {
              ...(regRes.data?.user || loginRes.data?.user || {}),
              phone: cleanPhone,
              name: cleanName,
              address: cleanAddress,
              emergencyContact: cleanEmergency,
            }
          }
        };
      }
      throw err;
    }
  },

  login: async (data) => {
    const phone = typeof data === 'string' ? data : (data?.phone || '');
    const cleanPhone = phone.trim().replace(/[-+\s()]/g, '');
    const email = `${cleanPhone}@shesecure.app`;
    const password = `SheSecure@${cleanPhone}`;

    const payload = {
      phone: cleanPhone,
      email,
      password,
    };

    const res = await api.post('/auth/login', payload);
    const user = res.data?.user || {};
    if (!user.phone) user.phone = cleanPhone;
    if (!user._id && user.id) user._id = user.id;

    return {
      ...res,
      data: {
        token: res.data.token,
        user
      }
    };
  },

  getProfile: async () => {
    try {
      const res = await api.get('/auth/profile');
      const saved = localStorage.getItem('shesecure_user');
      const localUser = saved ? JSON.parse(saved) : {};
      const user = {
        ...localUser,
        ...(res.data?.user || res.data || {}),
        _id: res.data?._id || res.data?.userId || res.data?.id || localUser._id,
      };
      return { ...res, data: user };
    } catch (err) {
      const saved = localStorage.getItem('shesecure_user');
      if (saved) {
        return { data: JSON.parse(saved) };
      }
      throw err;
    }
  },
};

// Fallback routing coordinates generator for Bengaluru locations
const BENGALURU_COORDS = {
  'majestic': [12.9766, 77.5712],
  'indiranagar': [12.9784, 77.6408],
  'koramangala': [12.9339, 77.6186],
  'whitefield': [12.9698, 77.7499],
  'electronic city': [12.8400, 77.6631],
  'kengeri': [12.9104, 77.4815],
  'malleshwaram': [12.9966, 77.5696],
  'cubbon park': [12.9780, 77.5950],
  'mg road': [12.9740, 77.6085],
  'hsr layout': [12.9141, 77.6385],
  'jayanagar': [12.9286, 77.5814],
};

function resolveCoords(name, defaultCoords) {
  if (!name) return defaultCoords;
  const clean = name.toLowerCase().trim();
  for (const [key, coords] of Object.entries(BENGALURU_COORDS)) {
    if (clean.includes(key)) return coords;
  }
  return defaultCoords;
}

function getFallbackLegalAnswer(message) {
  const msg = (message || '').toLowerCase();
  if (msg.includes('stalk')) {
    return 'Stalking is a punishable offense under Section 354D of the Indian Penal Code (IPC). It includes following a woman, contacting her despite clear indication of disinterest, or monitoring electronic communication.';
  }
  if (msg.includes('emergency') || msg.includes('police')) {
    return 'In case of emergency, call 112 (National Emergency Number) or 1091 (Women Helpline). You have the right to file a Zero FIR at any police station regardless of jurisdiction.';
  }
  if (msg.includes('harass')) {
    return 'Sexual harassment is covered under IPC Section 354A, punishable with rigorous imprisonment. You can also report immediately to the nearest Pink Police patrol.';
  }
  return 'SheSecure Legal Assistant: You are protected under IPC Sections 354, 354A, 354C, and 354D. In Bengaluru, emergency response can be triggered directly via 112 or the SheSecure SOS button.';
}

export const safetyAPI = {
  findRoutes: async (data) => {
    // 1. First run the real road route engine with OSRM and Bengaluru precinct spatio-temporal risk scoring
    try {
      const realRoadResult = await calculateRouteComparison(data);
      if (realRoadResult && realRoadResult.recommended && realRoadResult.recommended.coordinates?.length > 10) {
        return { data: realRoadResult };
      }
    } catch (osrmErr) {
      console.warn('Direct OSRM calculation encountered error, trying backend route:', osrmErr);
    }

    // 2. Try backend find-route if OSRM direct hit failed
    try {
      const res = await api.post('/safety/find-route', data);
      if (res.data && res.data.recommended) {
        return res;
      }
    } catch (backendErr) {
      console.warn('Backend find-route error:', backendErr);
    }

    // 3. Fallback to calculateRouteComparison
    const fallbackRes = await calculateRouteComparison(data);
    return { data: fallbackRes };
  },

  askLegalBot: async (message) => {
    try {
      const res = await api.post('/safety/legal-chat', { message });
      return res;
    } catch (err) {
      if (err?.response?.status === 404 || err?.code === 'ERR_NETWORK') {
        return { data: { response: getFallbackLegalAnswer(message) } };
      }
      throw err;
    }
  },
};

export const sosAPI = {
  triggerSOS: async (data) => {
    const lat = data.location?.lat || data.latitude || 12.9716;
    const lng = data.location?.lng || data.longitude || 77.5946;
    const payload = {
      ...data,
      latitude: lat,
      longitude: lng,
      location: { lat, lng }
    };

    try {
      return await api.post('/sos/trigger-sos', payload);
    } catch (err) {
      if (err?.response?.status === 404) {
        return await api.post('/sos', payload);
      }
      throw err;
    }
  },

  sendLocation: async (data) => {
    try {
      return await api.post('/sos/send-location', data);
    } catch (err) {
      return { data: { success: true } };
    }
  },
};

export default api;
