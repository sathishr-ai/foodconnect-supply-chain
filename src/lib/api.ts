// FoodConnect API Client
const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

export function getToken(): string | null {
  return localStorage.getItem('fc_token');
}

export function setToken(token: string): void {
  localStorage.setItem('fc_token', token);
}

export function removeToken(): void {
  localStorage.removeItem('fc_token');
  localStorage.removeItem('fc_user');
}

export function getStoredUser(): any | null {
  const user = localStorage.getItem('fc_user');
  if (!user) return null;
  try {
    return JSON.parse(user);
  } catch {
    return null;
  }
}

export function setStoredUser(user: any): void {
  localStorage.setItem('fc_user', JSON.stringify(user));
}

async function request<T = any>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(options.headers || {});

  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
    throw new Error(errorData.error || `Request failed with status ${res.status}`);
  }

  return res.json();
}

export const api = {
  // Authentication
  auth: {
    login: async (email: string, password: string) => {
      const data = await request<{ token: string; user: any }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      if (data.token) {
        setToken(data.token);
        setStoredUser(data.user);
      }
      return data;
    },
    register: async (userData: { email: string; password: string; role: string; name?: string }) => {
      const data = await request<{ token: string; user: any }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(userData),
      });
      if (data.token) {
        setToken(data.token);
        setStoredUser(data.user);
      }
      return data;
    },
    me: () => request<{ user: any }>('/users/me'),
    logout: () => {
      removeToken();
    },
  },

  // Food Batches
  batches: {
    list: () => request<{ batches: any[] }>('/batches'),
    get: (id: string) => request<{ batch: any }>(`/batches/${id}`),
    trace: (batchId: string) => request<{ batch: any }>(`/batches/trace/${batchId}`),
    create: (batchData: any) =>
      request<{ batch: any }>('/batches', {
        method: 'POST',
        body: JSON.stringify(batchData),
      }),
  },

  // Shipments & Checkpoints
  shipments: {
    list: () => request<{ shipments: any[] }>('/shipments'),
    get: (id: string) => request<{ shipment: any }>(`/shipments/${id}`),
    create: (data: any) =>
      request<{ shipment: any }>('/shipments', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    updateStatus: (id: string, data: { status: string; location?: string; notes?: string }) =>
      request<{ shipment: any }>(`/shipments/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    addCheckpoint: (id: string, data: { location: string; status_update: string; notes?: string }) =>
      request<{ checkpoint: any }>(`/shipments/${id}/checkpoint`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
  },

  // Retailer Delivery Confirmation
  delivery: {
    list: () => request<{ confirmations: any[] }>('/delivery'),
    confirm: (shipment_id?: string, batch_id?: string, remarks?: string) =>
      request<{ shipment: any; confirmation: any }>('/delivery', {
        method: 'POST',
        body: JSON.stringify({ shipment_id, batch_id, remarks }),
      }),
  },

  // Quality Reports
  quality: {
    list: () => request<{ reports: any[] }>('/quality'),
    listForBatch: (batchId: string) => request<{ reports: any[] }>(`/quality/batch/${batchId}`),
    create: (data: { batch_id: string; temperature?: number; notes?: string; status?: string }) =>
      request<{ report: any }>('/quality', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
  },

  // Temperature
  temperature: {
    list: (batchId: string) => request<{ readings: any[] }>(`/temperature/${batchId}`),
    create: (data: { batch_id: string; temperature: number; location?: string }) =>
      request<{ reading: any }>('/temperature', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
  },

  // QR Codes
  qr: {
    generate: (batch_id: string) =>
      request<{ qr: any; image: string }>('/qrcodes', {
        method: 'POST',
        body: JSON.stringify({ batch_id }),
      }),
    get: (batchId: string) => request<{ qr: any; image?: string }>(`/qrcodes/${batchId}`),
  },

  // Notifications
  notifications: {
    list: (unreadOnly = false) => request<{ notifications: any[] }>(`/notifications${unreadOnly ? '?unread=true' : ''}`),
    markRead: (id: string) =>
      request<{ notification: any }>(`/notifications/${id}/read`, {
        method: 'PATCH',
      }),
  },

  // Users (Admin only)
  users: {
    list: () => request<{ users: any[] }>('/users'),
  },

  // Products
  products: {
    list: () => request<{ products: any[] }>('/products'),
  },

  // Live Stats for Dashboard Cards
  stats: {
    get: () =>
      request<{
        totalUsers: number;
        totalBatches: number;
        totalShipments: number;
        deliveredShipments: number;
        inTransitShipments: number;
        delayedShipments: number;
        pendingQuality: number;
        totalAlerts: number;
      }>('/stats'),
  },
};
