const SERVER_URL = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:4000';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${SERVER_URL}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
    credentials: 'include',
  });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

export const apiClient = {
  metrics: {
    summary: () => request<any>('/api/v1/metrics/summary'),
    timeseries: (range: string) => request<any>(`/api/v1/metrics/timeseries?range=${range}`),
  },
  logs: (params: URLSearchParams) => request<any>(`/api/v1/logs?${params.toString()}`),
  alerts: {
    list: () => request<any[]>('/api/v1/alerts'),
    acknowledge: (id: string) =>
      request<any>(`/api/v1/alerts/${id}/acknowledge`, {
        method: 'PATCH',
        body: JSON.stringify({ id }),
      }),
  },
  apiKeys: {
    list: () => request<any[]>('/api/v1/api-keys'),
    create: (data: { name: string; expiresAt?: string }) =>
      request<any>('/api/v1/api-keys', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    revoke: (id: string) => request<any>(`/api/v1/api-keys/${id}`, { method: 'DELETE' }),
    regenerate: (id: string) =>
      request<any>(`/api/v1/api-keys/${id}/regenerate`, { method: 'PATCH' }),
  },
};
