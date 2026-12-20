// Calls the Cognito public API directly. No AWS credentials are ever used in the browser.
// In demo mode (npm run demo) nothing leaves the browser: any email and password sign in.
const region = import.meta.env.VITE_AWS_REGION;
const ClientId = import.meta.env.VITE_COGNITO_CLIENT_ID;
const KEY = 'minuto.tokens';
const NAME = 'minuto.name';
export const DEMO = import.meta.env.VITE_DEMO === 'true';
export const DEMO_CODE = '123456';

interface Tokens { idToken: string; refreshToken: string; expiresAt: number }
const load = (): Tokens | null => JSON.parse(sessionStorage.getItem(KEY) ?? 'null');

async function cognito(action: string, body: object): Promise<any> {
  const res = await fetch(`https://cognito-idp.${region}.amazonaws.com/`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-amz-json-1.1', 'x-amz-target': `AWSCognitoIdentityProviderService.${action}` },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message ?? 'Request failed');
  return data;
}

function save(r: any, refreshToken: string) {
  sessionStorage.setItem(KEY, JSON.stringify({ idToken: r.IdToken, refreshToken, expiresAt: Date.now() + (r.ExpiresIn - 60) * 1000 }));
}
const demoCode = (code: string) => { if (code.trim() !== DEMO_CODE) throw new Error(`Wrong code. In demo mode the code is ${DEMO_CODE}.`); };

export async function signUp(email: string, password: string, name: string) {
  if (DEMO) { sessionStorage.setItem(NAME, name); return; }
  await cognito('SignUp', { ClientId, Username: email, Password: password, UserAttributes: [{ Name: 'email', Value: email }, { Name: 'name', Value: name }] });
}
export async function confirm(email: string, code: string) {
  if (DEMO) return demoCode(code);
  await cognito('ConfirmSignUp', { ClientId, Username: email, ConfirmationCode: code });
}
export async function resendCode(email: string) {
  if (!DEMO) await cognito('ResendConfirmationCode', { ClientId, Username: email });
}

/** Forgot password: Cognito emails a code, then the code and a new password are sent back. */
export async function forgotPassword(email: string) {
  if (!DEMO) await cognito('ForgotPassword', { ClientId, Username: email });
}
export async function resetPassword(email: string, code: string, password: string) {
  if (DEMO) return demoCode(code);
  await cognito('ConfirmForgotPassword', { ClientId, Username: email, ConfirmationCode: code, Password: password });
}

export async function signIn(email: string, password: string) {
  if (DEMO) {
    sessionStorage.setItem(KEY, JSON.stringify({ idToken: 'demo', refreshToken: '', expiresAt: Date.now() + 36e5 }));
    if (!sessionStorage.getItem(NAME)) sessionStorage.setItem(NAME, email.split('@')[0] || 'Learner');
    return;
  }
  const r = await cognito('InitiateAuth', { ClientId, AuthFlow: 'USER_PASSWORD_AUTH', AuthParameters: { USERNAME: email, PASSWORD: password } });
  save(r.AuthenticationResult, r.AuthenticationResult.RefreshToken);
}

export async function token(): Promise<string> {
  const t = load();
  if (!t) throw new Error('Signed out');
  if (DEMO || Date.now() < t.expiresAt) return t.idToken;
  const r = await cognito('InitiateAuth', { ClientId, AuthFlow: 'REFRESH_TOKEN_AUTH', AuthParameters: { REFRESH_TOKEN: t.refreshToken } });
  save(r.AuthenticationResult, t.refreshToken);
  return r.AuthenticationResult.IdToken;
}

export function userName(): string {
  const t = load();
  if (!t) return '';
  if (DEMO) return sessionStorage.getItem(NAME) ?? 'Learner';
  try {
    const p = JSON.parse(atob(t.idToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return p.name ?? String(p.email ?? '').split('@')[0];
  } catch { return ''; }
}

export const hasSession = () => !!load();
export const clearSession = () => sessionStorage.removeItem(KEY);
