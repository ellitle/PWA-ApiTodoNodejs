import { Login, Register} from '../../types/Auth';
import { API_BASE_URL } from './apiConfig';

let authToken: string | null = null;

export const getAuthToken = (): string | null => authToken;

const setAuthToken = (value: string | null): void => {
  authToken = value;
};

const getRegistrationError = async (response: Response, fallback: string): Promise<string> => {
  try {
    const body = await response.json();
    if (typeof body?.message === 'string') {
      return body.message;
    }
    if (body?.errors && typeof body.errors === 'object') {
      const messages = Object.values(body.errors)
        .flat()
        .filter((message): message is string => typeof message === 'string');
      if (messages.length > 0) {
        return messages.join('\n');
      }
    }
  } catch {
    // Une réponse du proxy peut être du HTML plutôt que du JSON.
  }
  return fallback;
};

const useAuthService = () => {
  const login = async (data: Login): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}auth/login`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const fallback =
        response.status === 401
          ? 'L\'adresse email ou mot de passe incorrect'
          : `Connexion impossible (${response.status})`;

      throw new Error(await getRegistrationError(response, fallback));
    }

    const { token } = await response.json();
    if (typeof token !== 'string' || !token) {
      throw new Error('Le serveur n’a pas retourné de token');
    }
    setAuthToken(token);
  };

  const register = async (data: Register): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}auth/register`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error(
        await getRegistrationError(
          response,
          `Impossible de créer le compte (erreur ${response.status})`,
        ),
      );
    }
  };

  const logout = async (): Promise<void> => {
    const token = getAuthToken();
    const response = await fetch(`${API_BASE_URL}auth/logout`, {
      method: 'POST',
      credentials: 'include',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (response.status !== 200) {
      throw new Error(`Déconnexion impossible (${response.status})`);
    }
    setAuthToken(null);
  };

  return {
    login,
    register,
    logout,
  };
};

export default useAuthService;
