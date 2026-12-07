const API_BASE_URL = '/api';

export async function readApiResponse(response: Response) {
  const body = await response.text();

  try {
    return JSON.parse(body);
  } catch (error) {
    const title = body.match(/<(?:title|h1)[^>]*>([\s\S]*?)<\/(?:title|h1)>/i)?.[1]
      ?.replace(/<[^>]+>/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    const detail = title ? `: ${title}` : '';
    throw new Error(`The server returned an unexpected response (HTTP ${response.status}${detail}). Check the backend terminal for details.`, { cause: error });
  }
}

async function getCsrfToken() {
  const response = await fetch(`${API_BASE_URL}/users/csrf/`, { credentials: 'include' });
  if (!response.ok) {
    throw new Error('Unable to prepare a secure request.');
  }

  const data = await readApiResponse(response);
  return data.csrfToken as string;
}

export async function apiFetch(path: string, options: RequestInit = {}) {
  const headers = new Headers(options.headers);
  const method = (options.method ?? 'GET').toUpperCase();

  if (!['GET', 'HEAD', 'OPTIONS', 'TRACE'].includes(method)) {
    headers.set('X-CSRFToken', await getCsrfToken());
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    credentials: 'include',
    headers,
  });

  if (response.status === 403 && headers.has('X-CSRFToken')) {
    headers.set('X-CSRFToken', await getCsrfToken());
    return fetch(`${API_BASE_URL}${path}`, {
      ...options,
      credentials: 'include',
      headers,
    });
  }

  return response;
}