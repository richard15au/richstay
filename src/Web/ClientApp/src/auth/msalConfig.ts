import { BrowserCacheLocation, Configuration } from '@azure/msal-browser';

const clientId = process.env.REACT_APP_ENTRA_CLIENT_ID ?? '';
const tenantId = process.env.REACT_APP_ENTRA_TENANT_ID ?? '';
const customAuthority = process.env.REACT_APP_ENTRA_AUTHORITY ?? '';
const apiScope = process.env.REACT_APP_ENTRA_API_SCOPE ?? '';
const redirectUri = process.env.REACT_APP_ENTRA_REDIRECT_URI || window.location.origin;

const authority = customAuthority || `https://login.microsoftonline.com/${tenantId}`;

function extractKnownAuthorities(authorityUrl: string): string[] {
  try {
    const host = new URL(authorityUrl).host;
    return host ? [host] : [];
  } catch {
    return [];
  }
}

export function isEntraFrontendConfigured(): boolean {
  return clientId.length > 0 && tenantId.length > 0;
}

export const msalConfig: Configuration = {
  auth: {
    clientId,
    authority,
    knownAuthorities: extractKnownAuthorities(authority),
    redirectUri,
    postLogoutRedirectUri: redirectUri,
  },
  cache: {
    cacheLocation: BrowserCacheLocation.SessionStorage,
  },
};

export const apiScopes: string[] = apiScope ? [apiScope] : ['User.Read'];
