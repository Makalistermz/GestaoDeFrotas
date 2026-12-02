import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { JwtPayload } from '../jwt-auth.guard';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<string[]>('roles', [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!roles) return true;

    const usuario: JwtPayload | undefined = context.switchToHttp().getRequest().usuario;

    if (!usuario || !roles.includes(usuario.tipo)) {
      throw new ForbiddenException('Acesso restrito');
    }

    return true;
  }
}