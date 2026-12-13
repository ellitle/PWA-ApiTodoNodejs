import { useCallback } from 'react';
import { getAuthToken } from './authService';

import { API_BASE_URL } from './apiConfig';

const getHeaders = (): Record<string, string> => {
  const token = getAuthToken();
  return {
    'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const useFetch = () => {

  const GET = useCallback(
    async <T>(url: string): Promise<T | undefined> => {
    try {
      const response = await fetch(`${API_BASE_URL}${url}`, {
        method: 'GET',
        headers: getHeaders(),
        credentials: 'include',
      });

      return handleResponse<T>(response);
    } catch (error) {   
      console.error('Error fetching:', error);
      throw error;
    }
  }, []);

  const POST = async <T, T1 = T>(url: string, body: T): Promise<T1 | undefined> => {
    try {
      const response = await fetch(`${API_BASE_URL}${url}`, {
        method: 'POST',
        headers: getHeaders(),
        credentials: 'include',
        body: JSON.stringify(body),
      });

      return handleResponse<T1 | undefined>(response);
    } catch (error) {
      console.error('Error posting:', error);
      throw error;
    }
  };

  const DELETE = async (url: string): Promise<void> => {
    try {
      const response = await fetch(`${API_BASE_URL}${url}`, {
        method: 'DELETE',
        headers: getHeaders(),
        credentials: 'include',
      });

      await handleResponse(response);
    } catch (error) {
      console.error('Error deleting:', error);
      throw error;
    }
  };

  const PUT = async <T, T1 = T>(url: string, body: T): Promise<T1 | undefined> => {
    try {
      const response = await fetch(`${API_BASE_URL}${url}`, {
        method: 'PUT',
        headers: getHeaders(),
        credentials: 'include',
        body: JSON.stringify(body),
      });

      return handleResponse<T1>(response);
    } catch (error) {
      console.error('Error putting:', error);
      throw error;
    }
  };

  const PATCH = async <T>(url: string, body: T): Promise<void | undefined> => {
    try {
      const response = await fetch(`${API_BASE_URL}${url}`, {
        method: 'PATCH',
        headers: getHeaders(),
        credentials: 'include',
        body: JSON.stringify(body),
      });

      return handleResponse(response);
    } catch (error) {
      console.error('Error patching:', error);
      throw error;
    }
  };

  async function handleResponse<T>(response: Response): Promise<T | undefined> {
    if (!response.ok) {
      if (response.status === 401) {
        throw new Error('Non autorisé');
      }
      if (response.status === 500) {
        throw new Error('Internal server error');
      }
      if (response.status === 404) {
        return undefined as T;
      }
      if (response.status === 400) {
        throw new Error("Hmmmm, ton payload n'est pas bon");
      }
      throw new Error(
        `Error: ${response.status} - ${response.statusText}`
      );
    }
    if (response.status === 204) {
      return undefined as T;
    }
    return (await response.json()) as T;
  }
  return { GET, POST, PATCH, DELETE, PUT };
};
export default useFetch;
