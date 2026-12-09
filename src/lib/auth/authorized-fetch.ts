export async function fetchWithMonetaAuth(
  getAccessToken: () => Promise<string | null>,
  input: RequestInfo | URL,
  init: RequestInit = {},
) {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    throw new Error("Sign in to load this workspace data.");
  }

  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${accessToken}`);
  return fetch(input, {
    ...init,
    cache: "no-store",
    headers,
  });
}
