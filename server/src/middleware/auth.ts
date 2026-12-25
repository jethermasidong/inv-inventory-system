import type { FastifyReply, FastifyRequest } from 'fastify';
import { jwtVerify } from 'jose';
import { createHmac, timingSafeEqual } from 'node:crypto';

export interface AuthUser {
  sub: number;
  email: string;
  department_id?: number | null;
}

type RawPayload = {
  sub?: number | string;
  email?: string;
  department_id?: number | null;
  exp?: number;
};

function getSecret(): string {
  const secret = process.env.AUTH_SECRET || process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('AUTH_SECRET or JWT_SECRET is not configured');
  }
  return secret;
}

function normalizeUser(payload: RawPayload): AuthUser {
  const sub = Number(payload.sub);
  if (!Number.isFinite(sub) || sub <= 0 || !payload.email) {
    throw new Error('Invalid token payload');
  }

  if (typeof payload.exp === 'number') {
    const expMs = payload.exp > 1e12 ? payload.exp : payload.exp * 1000;
    if (Date.now() >= expMs) {
      throw new Error('Token expired');
    }
  }

  return {
    sub,
    email: payload.email,
    department_id: payload.department_id ?? null,
  };
}

function verifyCustomHmacToken(token: string, secret: string): AuthUser {
  const parts = token.split('.');
  if (parts.length !== 2) {
    throw new Error('Malformed HMAC token');
  }

  const [payloadB64, sigB64] = parts;
  const expectedSig = createHmac('sha256', secret).update(payloadB64).digest();
  const actualSig = Buffer.from(sigB64, 'base64url');

  if (
    expectedSig.length !== actualSig.length ||
    !timingSafeEqual(expectedSig, actualSig)
  ) {
    throw new Error('Invalid token signature');
  }

  const payload = JSON.parse(
    Buffer.from(payloadB64, 'base64url').toString('utf8')
  ) as RawPayload;

  return normalizeUser(payload);
}

async function verifyToken(token: string): Promise<AuthUser> {
  const secret = getSecret();
  const dotCount = token.split('.').length - 1;

  if (dotCount === 2) {
    const key = new TextEncoder().encode(secret);
    const { payload } = await jwtVerify(token, key);
    return normalizeUser(payload as RawPayload);
  }

  return verifyCustomHmacToken(token, secret);
}

export async function requireApiKey(request: FastifyRequest, reply: FastifyReply) {
  const header = request.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return reply.status(401).send({ message: 'Unauthorized' });
  }

  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    return reply.status(401).send({ message: 'Unauthorized' });
  }

  try {
    request.user = await verifyToken(token);
  } catch (err) {
    request.log.warn({ err }, 'Token verification failed');
    return reply.status(401).send({ message: 'Invalid or expired token' });
  }
}