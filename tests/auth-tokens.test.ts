import assert from "node:assert/strict";
import { generateKeyPairSync, randomUUID } from "node:crypto";
import test from "node:test";
import { SignJWT } from "jose";
import type { AuthBridgeConfiguration } from "../src/lib/auth/config";
import {
  InvalidPrivyAccessTokenError,
  verifyPrivyAccessToken,
} from "../src/lib/auth/tokens";

test("Privy access tokens are verified against the app JWKS and claims", async () => {
  const originalFetch = globalThis.fetch;
  const appId = `test-${randomUUID()}`;
  const keyId = "test-privy-key";
  const subject = "did:privy:test-user";
  const { privateKey, publicKey } = generateKeyPairSync("ec", {
    namedCurve: "prime256v1",
  });
  const publicJwk = publicKey.export({ format: "jwk" });
  let requestedUrl = "";

  const configuration: AuthBridgeConfiguration = {
    appId,
    supabaseUrl: "",
    supabasePublishableKey: "",
    supabaseServiceRoleKey: "",
    issuer: "",
    keyId: "",
    signingPrivateKey: "",
  };

  globalThis.fetch = async (input) => {
    requestedUrl = String(input);
    return Response.json({
      keys: [
        {
          ...publicJwk,
          alg: "ES256",
          kid: keyId,
          use: "sig",
        },
      ],
    });
  };

  try {
    const validToken = await new SignJWT({})
      .setProtectedHeader({ alg: "ES256", kid: keyId })
      .setIssuer("privy.io")
      .setAudience(appId)
      .setSubject(subject)
      .setIssuedAt()
      .setExpirationTime("5m")
      .sign(privateKey);

    assert.equal(
      await verifyPrivyAccessToken(validToken, configuration),
      subject,
    );
    assert.equal(
      requestedUrl,
      `https://auth.privy.io/api/v1/apps/${encodeURIComponent(appId)}/jwks.json`,
    );

    const wrongAudienceToken = await new SignJWT({})
      .setProtectedHeader({ alg: "ES256", kid: keyId })
      .setIssuer("privy.io")
      .setAudience("another-app")
      .setSubject(subject)
      .setIssuedAt()
      .setExpirationTime("5m")
      .sign(privateKey);

    await assert.rejects(
      verifyPrivyAccessToken(wrongAudienceToken, configuration),
      InvalidPrivyAccessTokenError,
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});
