import { BrowserCacheLocation, Configuration } from '@azure/msal-browser';

const clientId = process.env.REACT_APP_ENTRA_CLIENT_ID ?? '';
const tenantId = process.env.REACT_APP_ENTRA_TENANT_ID ?? '';
const apiScope = process.env.REACT_APP_ENTRA_API_SCOPE ?? '';
const redirectUri = process.env.REACT_APP_ENTRA_REDIRECT_URI || window.location.origin;

export function isEntraFrontendConfigured(): boolean {
  return clientId.length > 0 && tenantId.length > 0;
}

export const msalConfig: Configuration = {
  auth: {
    clientId,
    authority: `https://login.microsoftonline.com/${tenantId}`,
    redirectUri,
    postLogoutRedirectUri: redirectUri,
  },
  cache: {
    cacheLocation: BrowserCacheLocation.SessionStorage,
  },
};

export const apiScopes: string[] = apiScope ? [apiScope] : ['User.Read'];
