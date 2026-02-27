import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';

/**
 * Authentication Context
 * 
 * Manages authentication state and provides auth-related functionality
 * to the entire application.
 */

interface GCPProject {
  id: string;
  name: string;
  number: string;
  state: string;
  createTime: string;
}

interface AuthState {
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  hasRefreshToken: boolean;
  selectedProjectId: string | null;
}

interface AuthContextType extends AuthState {
  login: () => void;
  logout: () => Promise<void>;
  checkAuthStatus: () => Promise<void>;
  selectProject: (projectId: string) => Promise<void>;
  fetchProjects: () => Promise<GCPProject[]>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    isAuthenticated: false,
    isLoading: true,
    error: null,
    hasRefreshToken: false,
    selectedProjectId: null,
  });

  /**
   * Check authentication status with backend
   */
  const checkAuthStatus = useCallback(async () => {
    try {
      setState(prev => ({ ...prev, isLoading: true, error: null }));
      
      const response = await fetch(`${API_BASE_URL}/auth/status`, {
        credentials: 'include', // Include session cookies
      });

      if (!response.ok) {
        throw new Error('Failed to check auth status');
      }

      const data = await response.json();
      
      setState({
        isAuthenticated: data.authenticated,
        isLoading: false,
        error: null,
        hasRefreshToken: data.hasRefreshToken,
        selectedProjectId: data.selectedProjectId || null,
      });
    } catch (error) {
      setState(prev => ({
        ...prev,
        isAuthenticated: false,
        isLoading: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        selectedProjectId: null,
      }));
    }
  }, []);

  /**
   * Initiate login by redirecting to Google OAuth
   */
  const login = useCallback(() => {
    // Redirect to backend OAuth endpoint
    window.location.href = `${API_BASE_URL}/auth/google`;
  }, []);

  /**
   * Logout and clear session
   */
  const logout = useCallback(async () => {
    try {
      setState(prev => ({ ...prev, isLoading: true, error: null }));
      
      const response = await fetch(`${API_BASE_URL}/auth/logout`, {
        method: 'POST',
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Logout failed');
      }

      setState({
        isAuthenticated: false,
        isLoading: false,
        error: null,
        hasRefreshToken: false,
        selectedProjectId: null,
      });
    } catch (error) {
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: error instanceof Error ? error.message : 'Logout failed',
      }));
    }
  }, []);

  /**
   * Select a GCP project
   */
  const selectProject = useCallback(async (projectId: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/select-project`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ projectId }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to select project');
      }

      setState(prev => ({
        ...prev,
        selectedProjectId: projectId,
        error: null,
      }));
    } catch (error) {
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Failed to select project',
      }));
      throw error;
    }
  }, []);

  /**
   * Fetch list of GCP projects user has access to
   */
  const fetchProjects = useCallback(async (): Promise<GCPProject[]> => {
    const response = await fetch(`${API_BASE_URL}/projects`, {
      credentials: 'include',
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || 'Failed to fetch projects');
    }

    const data = await response.json();
    return data.projects || [];
  }, []);

  // Check auth status on mount and when URL changes (for OAuth callback)
  useEffect(() => {
    checkAuthStatus();
  }, [checkAuthStatus]);

  // Listen for auth success from OAuth callback
  useEffect(() => {
    const handleAuthCallback = () => {
      const urlParams = new URLSearchParams(window.location.search);
      const authSuccess = urlParams.get('auth') === 'success';
      const authError = urlParams.get('error');
      
      if (authSuccess) {
        // Clean up URL
        window.history.replaceState({}, '', window.location.pathname);
        // Refresh auth status
        checkAuthStatus();
      } else if (authError) {
        const message = urlParams.get('message') || 'Authentication failed';
        setState(prev => ({
          ...prev,
          error: decodeURIComponent(message),
          isLoading: false,
        }));
        // Clean up URL
        window.history.replaceState({}, '', window.location.pathname);
      }
    };

    handleAuthCallback();
  }, [checkAuthStatus]);

  const value: AuthContextType = {
    ...state,
    login,
    logout,
    checkAuthStatus,
    selectProject,
    fetchProjects,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

/**
 * Hook to use authentication context
 */
export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
