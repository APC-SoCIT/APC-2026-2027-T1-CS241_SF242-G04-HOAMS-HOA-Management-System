// apiClient.js
import { getCookie } from './utils';

export const apiClient = async (endpoint, options = {}) => {
  const defaultHeaders = {
    'Content-Type': 'application/json',
    'X-CSRFToken': getCookie('csrftoken'), // CSRF protection for state-changing calls
  };

  const response = await fetch(`/api${endpoint}`, {
    ...options,
    credentials: 'include', // Sends HttpOnly auth cookie on every request
    headers: {
      ...defaultHeaders,
      ...options.headers,
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || 'API request failed');
  }

  return response.json();
};