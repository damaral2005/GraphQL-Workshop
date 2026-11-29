import type { Repository } from 'typeorm';
import { Role, User } from '../database/entities';
import { AppError, ConflictError, ErrorCode } from '../errors';
import { loginSchema, registerSchema, validate } from '../validation/schemas';
import { DUMMY_HASH, hashPassword, verifyPassword } from '../auth/password';
import { signToken } from '../auth/jwt';
import { env } from '../config/env';
import type { GraphQLContext } from '../graphql/context';

export interface AuthResult {
  token: string;
  expiresIn: string;
  user: User;
}

/** Registro público e inicio de sesión con JWT. */
export class AuthService {
  private readonly users: Repository<User>;

  constructor(ctx: GraphQLContext) {
    this.users = ctx.dataSource.getRepository(User);
  }

  /** Crea un usuario REGULAR (el registro público nunca otorga SUPERADMIN). */
  async register(input: unknown): Promise<AuthResult> {
    const data = validate(registerSchema, input);
    if (await this.users.existsBy({ email: data.email })) {
      throw new ConflictError('Ya existe un usuario con ese correo', 'email');
    }
    const user = await this.users.save(
      this.users.create({
        name: data.name,
        email: data.email,
        passwordHash: await hashPassword(data.password),
        role: Role.REGULAR,
      }),
    );
    return this.issue(user);
  }

  /** Verifica credenciales. Usa un mensaje genérico para no revelar si el correo existe. */
  async login(input: unknown): Promise<AuthResult> {
    const data = validate(loginSchema, input);
    const user = await this.users.findOneBy({ email: data.email });
    const valid = await verifyPassword(data.password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !valid) {
      throw new AppError('Correo o contraseña incorrectos', ErrorCode.UNAUTHENTICATED);
    }
    return this.issue(user);
  }

  private issue(user: User): AuthResult {
    return { token: signToken({ sub: user.id, role: user.role }), expiresIn: env.JWT_EXPIRES_IN, user };
  }
}
