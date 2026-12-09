import { createPrivateKey, createPublicKey } from "node:crypto";
import {
  createRemoteJWKSet,
  exportJWK,
  importPKCS8,
  importSPKI,
  jwtVerify,
  SignJWT,
  errors as joseErrors,
} from "jose";
import type { AuthBridgeConfiguration } from "@/lib/auth/config";

const userIdPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const privyJwksByAppId = new Map<
  string,
  ReturnType<typeof createRemoteJWKSet>
>();

export class InvalidPrivyAccessTokenError extends Error {
  constructor() {
    super("The Privy access token is invalid or expired.");
    this.name = "InvalidPrivyAccessTokenError";
  }
}

export class InvalidMonetaAccessTokenError extends Error {
  constructor() {
    super("The Moneta access token is invalid or expired.");
    this.name = "InvalidMonetaAccessTokenError";
  }
}

function getPrivyJwks(appId: string) {
  let jwks = privyJwksByAppId.get(appId);
  if (!jwks) {
    const url = new URL(
      `https://auth.privy.io/api/v1/apps/${encodeURIComponent(appId)}/jwks.json`,
    );
    jwks = createRemoteJWKSet(url);
    privyJwksByAppId.set(appId, jwks);
  }
  return jwks;
}

function getPublicKeyPem(configuration: AuthBridgeConfiguration) {
  const privateKey = createPrivateKey(configuration.signingPrivateKey);
  if (
    privateKey.asymmetricKeyType !== "ec" ||
    privateKey.asymmetricKeyDetails?.namedCurve !== "prime256v1"
  ) {
    throw new Error("The Moneta signing key must use the P-256 curve.");
  }

  const publicKey = createPublicKey(privateKey).export({
    format: "pem",
    type: "spki",
  });
  if (typeof publicKey !== "string") {
    throw new Error("The Moneta public signing key could not be exported.");
  }
  return publicKey;
}

export async function verifyPrivyAccessToken(
  token: string,
  configuration: AuthBridgeConfiguration,
): Promise<string> {
  let subject: string | undefined;
  try {
    const { payload } = await jwtVerify(token, getPrivyJwks(configuration.appId), {
      algorithms: ["ES256"],
      audience: configuration.appId,
      issuer: "privy.io",
    });
    subject = payload.sub;
  } catch (error) {
    if (
      error instanceof joseErrors.JWTExpired ||
      error instanceof joseErrors.JWTClaimValidationFailed ||
      error instanceof joseErrors.JWTInvalid ||
      error instanceof joseErrors.JWSInvalid ||
      error instanceof joseErrors.JWSSignatureVerificationFailed ||
      error instanceof joseErrors.JWKSNoMatchingKey ||
      error instanceof joseErrors.JOSEAlgNotAllowed ||
      error instanceof joseErrors.JOSENotSupported
    ) {
      throw new InvalidPrivyAccessTokenError();
    }
    throw error;
  }

  if (
    !subject ||
    !subject.startsWith("did:privy:") ||
    subject.length > 256 ||
    /[\s\u0000-\u001f]/.test(subject)
  ) {
    throw new InvalidPrivyAccessTokenError();
  }
  return subject;
}

export async function issueMonetaAccessToken(
  userId: string,
  configuration: AuthBridgeConfiguration,
) {
  if (!userIdPattern.test(userId)) {
    throw new Error("A valid application user ID is required.");
  }

  const issuedAt = Math.floor(Date.now() / 1000);
  const expiresAt = issuedAt + 5 * 60;
  const privateKey = await importPKCS8(
    configuration.signingPrivateKey,
    "ES256",
  );
  const accessToken = await new SignJWT({ role: "authenticated" })
    .setProtectedHeader({
      alg: "ES256",
      kid: configuration.keyId,
      typ: "JWT",
    })
    .setIssuer(configuration.issuer)
    .setSubject(userId)
    .setAudience("authenticated")
    .setIssuedAt(issuedAt)
    .setExpirationTime(expiresAt)
    .sign(privateKey);

  return { accessToken, expiresAt: expiresAt * 1000 };
}

export async function verifyMonetaAccessToken(
  token: string,
  configuration: AuthBridgeConfiguration,
): Promise<string> {
  const publicKey = await importSPKI(
    getPublicKeyPem(configuration),
    "ES256",
  );
  let subject: string | undefined;
  let role: unknown;
  try {
    const { payload } = await jwtVerify(token, publicKey, {
      algorithms: ["ES256"],
      audience: "authenticated",
      issuer: configuration.issuer,
    });
    subject = payload.sub;
    role = payload.role;
  } catch {
    throw new InvalidMonetaAccessTokenError();
  }

  if (!subject || !userIdPattern.test(subject) || role !== "authenticated") {
    throw new InvalidMonetaAccessTokenError();
  }
  return subject;
}

export async function getMonetaJwks(
  configuration: AuthBridgeConfiguration,
) {
  const publicKey = await importSPKI(
    getPublicKeyPem(configuration),
    "ES256",
  );
  const jwk = await exportJWK(publicKey);
  return {
    keys: [
      {
        ...jwk,
        alg: "ES256",
        kid: configuration.keyId,
        key_ops: ["verify"],
        use: "sig",
      },
    ],
  };
}
