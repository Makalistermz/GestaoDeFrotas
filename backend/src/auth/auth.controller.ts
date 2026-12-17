import { Controller, Post, HttpCode, Body, Param, Get, UseGuards, Patch, ParseIntPipe, Req } from '@nestjs/common';
import { AuthService } from './auth.service';
import { CadastrarUsuarioDto } from './dto/criarUsuario.dto';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from './jwt-auth.guard';
import type { JwtPayload } from './jwt-auth.guard';
import { UsuarioAtual } from './decorators/usuario-atual.decorator';
import { ThrottlerGuard } from '@nestjs/throttler';
import { AlterarUsuarioDto } from './dto/alterarUsuario.dto';
import { RolesGuard } from './roles/roles.guard';
import { Roles } from './decorators/roles.decorator';
import type { Request } from 'express';

@Controller('auth')
export class AuthController {
    constructor(private readonly authService: AuthService) {}

    @Post('sing-in')
    @UseGuards(ThrottlerGuard) //bloqueia o login por 1min caso tiver 6 erros consecutivos
    @HttpCode(200)
    login(
        @Req() req: Request,
        @Body() dto: LoginDto
    ) {
        const userAgent = req.headers['user-agent'] ?? '';
        const ip = req.ip ?? '';

        return this.authService.login(dto, ip, userAgent)
    }

    @Post('sing-up')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    @HttpCode(201)
    cadastrarUsuario(
        @Body() dados: CadastrarUsuarioDto,
        @UsuarioAtual() usuario: JwtPayload
    ) {
        return this.authService.cadastrarUsuario(
            dados,
            usuario.sub
        );
    };

    @Get('profile')
    @UseGuards(JwtAuthGuard)
    @HttpCode(200)
    listarPerfil(
        @UsuarioAtual() usuario: JwtPayload
    ) {
        return this.authService.listarPerfil(usuario.sub);
    }

    @Get('list-users')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    @HttpCode(200)
    listarUsuarios(
        @UsuarioAtual() usuario: JwtPayload
    ) {
        return this.authService.listarUsuarios(usuario.sub);
    }

    @Get('count')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    contagemUsuarios(
        @UsuarioAtual() usuario: JwtPayload
    ) {
        return this.authService.contagemUsuarios(usuario.sub);
    }

    @Patch(':usuarioId/modify-user')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    alterarUsuario(
        @Body() dados: AlterarUsuarioDto,
        @Param("usuarioId", ParseIntPipe) usuarioAlterado: number,
        @UsuarioAtual() usuario: JwtPayload
    ) {
        return this.authService.alterarUsuario(dados, usuario.sub, usuarioAlterado);
    }

    @Patch(':usuarioId/modify-user-status')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    alterarStatusUsuario(
        @Param("usuarioId", ParseIntPipe) usuarioAlterado: number,
        @UsuarioAtual() usuario: JwtPayload
    ) {
        return this.authService.alterarStatusUsuario(usuarioAlterado, usuario.sub)
    }

    @Get('list-logs')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    listarLogs(
        @UsuarioAtual() usuario: JwtPayload
    ) {
        return this.authService.listarLogs(usuario.sub)
    }

    @Get('list-regular-users')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    listarUsuariocomum(
        @UsuarioAtual() usuario: JwtPayload
    ) {
        return this.authService.listarUsuariocomum(usuario.sub);
    }
}