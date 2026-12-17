import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { InteractionStatus, PublicClientApplication } from '@azure/msal-browser';
import { MsalProvider, useAccount, useMsal } from '@azure/msal-react';
import { getAuthMe, setAuthHeaderProvider } from '../api/richstayApi';
import { apiScopes, isEntraFrontendConfigured, msalConfig } from './msalConfig';

export type AuthMode = 'EntraId' | 'DevDemo';

export type DevRole = 'Guest' | 'Host' | 'Admin';

export const devRoles: DevRole[] = ['Guest', 'Host', 'Admin'];

export interface AuthUser {
  userId: string;
  name: string;
  email: string;
  roles: string[];
}

export interface AuthContextValue {
  authMode: AuthMode;
  isAuthenticated: boolean;
  isLoading: boolean;
  user: AuthUser | null;
  hasRole: (role: string) => boolean;
  isHostOrAdmin: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  devRole: DevRole;
  setDevRole: (role: DevRole) => void;
}

const DEV_ROLE_STORAGE_KEY = 'richstay.devRole';

const demoUserIds: Record<DevRole, string> = {
  Guest: 'demo-guest-1',
  Host: 'demo-host-1',
  Admin: 'demo-admin-1',
};

const msalInstance = isEntraFrontendConfigured()
  ? new PublicClientApplication(msalConfig)
  : null;

const AuthContext = createContext<AuthContextValue | null>(null);

function readStoredDevRole(): DevRole {
  const stored = window.localStorage.getItem(DEV_ROLE_STORAGE_KEY);

  return devRoles.find((role) => role === stored) ?? 'Guest';
}

function demoUser(role: DevRole): AuthUser {
  return {
    userId: demoUserIds[role],
    name: `Demo ${role}`,
    email: `${role.toLowerCase()}@richstay.local`,
    roles: [role],
  };
}

const matchesRole = (roles: string[]) => (role: string) =>
  roles.some((userRole) => userRole.toLowerCase() === role.toLowerCase());

function DevDemoAuthProvider({ children }: { children: ReactNode }) {
  const [devRole, setDevRoleState] = useState<DevRole>(readStoredDevRole);
  const [user, setUser] = useState<AuthUser>(() => demoUser(readStoredDevRole()));
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setAuthHeaderProvider(async () => ({
      'X-Demo-Roles': devRole,
      'X-Demo-User-Id': demoUserIds[devRole],
    }));

    return () => setAuthHeaderProvider(null);
  }, [devRole]);

  useEffect(() => {
    let isCurrent = true;

    setIsLoading(true);

    getAuthMe()
      .then((me) => {
        if (!isCurrent) return;

        // The API echoes the demo role back, so the local identity is only a fallback.
        setUser({
          userId: me.userId ?? demoUserIds[devRole],
          name: me.name ?? `Demo ${devRole}`,
          email: me.email ?? `${devRole.toLowerCase()}@richstay.local`,
          roles: me.roles,
        });
      })
      .catch(() => undefined)
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [devRole]);

  const hasRole = matchesRole(user?.roles ?? []);

  return (
    <AuthContext.Provider
      value={{
        authMode: 'DevDemo',
        isAuthenticated: user !== null,
        isLoading,
        user,
        hasRole,
        isHostOrAdmin: hasRole('Host') || hasRole('Admin'),
        signIn: async () => undefined,
        signOut: async () => undefined,
        devRole,
        setDevRole: (role) => {
          window.localStorage.setItem(DEV_ROLE_STORAGE_KEY, role);
          setUser(demoUser(role));
          setDevRoleState(role);
        },
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

function EntraAuthProvider({ children }: { children: ReactNode }) {
  const { instance, accounts, inProgress } = useMsal();
  const activeAccount = useAccount(instance.getActiveAccount() ?? accounts[0] ?? undefined);
  const account = activeAccount ?? accounts[0] ?? null;

  useEffect(() => {
    if (account && !instance.getActiveAccount()) {
      instance.setActiveAccount(account);
    }
  }, [instance, account]);

  const rawRoles = (account?.idTokenClaims?.roles as string[] | undefined) ?? [];
  const roles = account && rawRoles.length === 0 ? ['Guest'] : rawRoles;
  const claims = account?.idTokenClaims as Record<string, unknown> | undefined;
  const rawName = account?.name?.trim() ?? '';
  const claimFullName = [claims?.given_name, claims?.family_name]
    .filter((part): part is string => typeof part === 'string' && part.trim().length > 0)
    .join(' ');
  const claimEmail =
    (typeof claims?.email === 'string' && claims.email.trim()) ||
    (typeof claims?.preferred_username === 'string' && claims.preferred_username.trim()) ||
    account?.username ||
    '';
  const displayName =
    rawName && rawName.toLowerCase() !== 'unknown'
      ? rawName
      : claimFullName || claimEmail || 'Guest';

  const user: AuthUser | null = account
    ? {
        userId: account.localAccountId,
        name: displayName,
        email: claimEmail,
        roles,
      }
    : null;

  useEffect(() => {
    setAuthHeaderProvider(async (): Promise<Record<string, string>> => {
      if (!account) return {};

      try {
        const result = await instance.acquireTokenSilent({ scopes: apiScopes, account });

        return { Authorization: `Bearer ${result.accessToken}` };
      } catch {
        await instance.acquireTokenRedirect({ scopes: apiScopes, account });

        return {};
      }
    });

    return () => setAuthHeaderProvider(null);
  }, [instance, account]);

  const hasRole = matchesRole(roles);

  return (
    <AuthContext.Provider
      value={{
        authMode: 'EntraId',
        isAuthenticated: account !== null,
        isLoading: inProgress !== InteractionStatus.None,
        user,
        hasRole,
        isHostOrAdmin: hasRole('Host') || hasRole('Admin'),
        signIn: async () => {
          await instance.initialize();
          await instance.loginRedirect({ scopes: apiScopes });
        },
        signOut: async () => {
          await instance.initialize();
          await instance.logoutRedirect({ account: account ?? undefined });
        },
        devRole: 'Guest',
        setDevRole: () => undefined,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [msalReady, setMsalReady] = useState(!msalInstance);

  useEffect(() => {
    if (!msalInstance) return;

    let cancelled = false;

    msalInstance
      .initialize()
      .then(() => msalInstance.handleRedirectPromise())
      .then((response) => {
        if (response?.account) {
          msalInstance.setActiveAccount(response.account);
        } else {
          const allAccounts = msalInstance.getAllAccounts();
          if (allAccounts.length > 0) {
            msalInstance.setActiveAccount(allAccounts[0]);
          }
        }
      })
      .catch((err) => {
        console.error('MSAL initialization error:', err);
      })
      .finally(() => {
        if (!cancelled) setMsalReady(true);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (!msalInstance) {
    return <DevDemoAuthProvider>{children}</DevDemoAuthProvider>;
  }

  if (!msalReady) {
    return null;
  }

  return (
    <MsalProvider instance={msalInstance}>
      <EntraAuthProvider>{children}</EntraAuthProvider>
    </MsalProvider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used inside <AuthProvider>.');
  }

  return context;
}
