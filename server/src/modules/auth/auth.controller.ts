import type { FastifyReply, FastifyRequest } from 'fastify';
import {
  createUser,
  findUserByEmail,
  getUserById,
  verifyPassword,
} from './auth.service.js';
import type { LoginInput, RegisterInput } from './auth.types.js';

export async function registerHandler(
  request: FastifyRequest<{ Body: RegisterInput }>,
  reply: FastifyReply
) {
  const { email, password } = request.body ?? {};

  if (!email || typeof email !== 'string' || !email.includes('@')) {
    return reply.status(400).send({ message: 'Valid email is required' });
  }

  if (!password || typeof password !== 'string' || password.length < 6) {
    return reply
      .status(400)
      .send({ message: 'Password must be at least 6 characters' });
  }

  try {
    const existing = await findUserByEmail(email);
    if (existing) {
      return reply.status(409).send({ message: 'Email is already registered' });
    }

    const user = await createUser(email, password);
    const token = await reply.jwtSign({
      sub: user.id,
      email: user.email,
    });

    return reply.status(201).send({
      token,
      user,
    });
  } catch (error: unknown) {
    const pgError = error as { code?: string };
    if (pgError?.code === '23505') {
      return reply.status(409).send({ message: 'Email is already registered' });
    }

    request.log.error(error);
    return reply.status(500).send({ message: 'Failed to register user' });
  }
}

export async function loginHandler(
  request: FastifyRequest<{ Body: LoginInput }>,
  reply: FastifyReply
) {
  const { email, password } = request.body ?? {};

  if (!email || typeof email !== 'string' || !password || typeof password !== 'string') {
    return reply.status(400).send({ message: 'Email and password are required' });
  }

  try {
    const user = await findUserByEmail(email);
    if (!user || !verifyPassword(password, user.password_hash)) {
      return reply.status(401).send({ message: 'Invalid email or password' });
    }

    const token = await reply.jwtSign({
      sub: user.id,
      email: user.email,
    });

    return reply.status(200).send({
      token,
      user: {
        id: user.id,
        email: user.email,
      },
    });
  } catch (error) {
    request.log.error(error);
    return reply.status(500).send({ message: 'Failed to sign in' });
  }
}

export async function meHandler(
  request: FastifyRequest,
  reply: FastifyReply
) {
  try {
    const user = await getUserById(request.user.sub);
    if (!user) {
      return reply.status(404).send({ message: 'User not found' });
    }

    return reply.status(200).send({ user });
  } catch (error) {
    request.log.error(error);
    return reply.status(500).send({ message: 'Failed to fetch current user' });
  }
}