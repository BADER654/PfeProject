// services/auth.service.ts
import { useState, useEffect } from 'react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api";

export async function signup(data: {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}) {
  const res = await fetch(`${API_URL}/users/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => null);
    throw new Error(errorData?.message || "Signup failed");
  }

  return res.json(); // retourne user créé
}

export async function login(email: string, password: string) {
  const res = await fetch(`${API_URL}/users/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  const data = await res.json();

  // On vérifie seulement res.ok car l'API ne renvoie pas de champ "success"
  if (!res.ok) {
    throw new Error(data.message || "Identifiants invalides");
  }

  // Utilisation de accessToken au lieu de token
  if (data.accessToken) {
    localStorage.setItem("auth_token", data.accessToken);
    
    // Note: Vérifiez si votre API renvoie aussi un objet "user". 
    // Si ce n'est pas le cas, cette ligne pourrait stocker "undefined"
    if (data.user) {
      localStorage.setItem("user", JSON.stringify(data.user));
    }
  }

  return data;
}

// Fonction pour récupérer le token pour tes futurs appels API
export const getToken = () => {
  if (typeof window !== "undefined") {
    return localStorage.getItem("auth_token");
  }
  return null;
};

export const logout = async () => {
  const token = localStorage.getItem("auth_token");
  
  if (token) {
    try {
      // Appeler l'API de déconnexion pour mettre à jour isOnline
      await fetch(`${API_URL}/users/auth/logout`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });
    } catch (error) {
      console.error("Error during logout API call:", error);
      // On continue même si l'API échoue
    }
  }
  
  // Nettoyer le localStorage
  localStorage.removeItem("auth_token");
  localStorage.removeItem("user");
  
  // Rediriger vers la page de connexion
  window.location.href = "/signin";
};

export async function fetchCurrentUser() {
  const token = localStorage.getItem("auth_token");
  if (!token) return null;

  const res = await fetch(`${API_URL}/users/current-user`, {
    method: "GET",
    headers: {
      "Authorization": `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  if (!res.ok) throw new Error("Erreur lors de la récupération du profil");
  return res.json();
}

export async function updateProfile(userId: number, data: FormData) {
  const token = localStorage.getItem("auth_token");
  
  const res = await fetch(`${API_URL}/users/${userId}`, {
    method: "PATCH",
    headers: {
      "Authorization": `Bearer ${token}`,
      // Note : Ne pas mettre "Content-Type": "application/json" ici,
      // le navigateur le définira automatiquement avec le "boundary" pour FormData
    },
    body: data, // On envoie directement l'objet FormData
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => null);
    throw new Error(errorData?.message || "Échec de la mise à jour");
  }

  return res.json();
}

// ── Token Decoding Utilities ───────────────────────────────────────────────────

interface DecodedToken {
  sub?: string;
  id?: string;
  userId?: string;
  email?: string;
  exp?: number;
  iat?: number;
  [key: string]: any;
}

/**
 * Decode JWT token and return the payload
 */
export function decodeToken(token: string): DecodedToken | null {
  try {
    const base64Url = token.split('.')[1];
    if (!base64Url) return null;
    
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    
    return JSON.parse(jsonPayload);
  } catch (error) {
    console.error('❌ Erreur décodage token:', error);
    return null;
  }
}

/**
 * Get current user ID from token or localStorage
 */
export function getCurrentUserId(): number | null {
  // First try localStorage
  const storedUserId = localStorage.getItem('userId');
  if (storedUserId) {
    return parseInt(storedUserId, 10);
  }
  
  // Then try to decode from token
  const token = getToken();
  if (token) {
    const decoded = decodeToken(token);
    if (decoded) {
      const userId = decoded.sub || decoded.id || decoded.userId;
      if (userId) {
        // Store for future use
        localStorage.setItem('userId', userId.toString());
        return parseInt(userId, 10);
      }
    }
  }
  
  return null;
}

/**
 * Check if user is authenticated
 */
export function isAuthenticated(): boolean {
  return !!getToken();
}

/**
 * Fetch profile image with authentication headers
 * Returns a blob URL that can be used as img src
 */
export async function fetchProfileImage(userId: number | string): Promise<string | null> {
  const token = localStorage.getItem('auth_token');
  
  try {
    const res = await fetch(`${API_URL}/users/profile-image/${userId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    if (!res.ok) return null;

    const blob = await res.blob();
    return URL.createObjectURL(blob);
  } catch (error) {
    console.error('❌ Erreur lors du chargement de l\'image de profil:', error);
    return null;
  }
}

/**
 * Hook personnalisé pour charger et gérer les images de profil
 * @param userId - L'ID de l'utilisateur
 * @returns L'URL de l'image de profil ou null
 */
export function useProfileImage(userId: number | string | null | undefined) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!userId) {
      setImageUrl(null);
      return;
    }

    setLoading(true);
    fetchProfileImage(userId).then((url: string | null) => {
      setImageUrl(url);
      setLoading(false);
    });

    return () => {
      if (imageUrl) {
        URL.revokeObjectURL(imageUrl);
      }
    };
  }, [userId]);

  return { imageUrl, loading };
}

/**
 * Get profile image URL for a user (requires token in header)
 * Note: This returns the API endpoint URL, but you need to use fetchProfileImage()
 * or a component that handles authentication headers
 */
export function getProfileImageApiUrl(userId: number | string): string {
  return `${API_URL}/users/profile-image/${userId}`;
}