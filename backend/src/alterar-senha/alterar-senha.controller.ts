import { Body, Controller, Post, Req } from '@nestjs/common';
import { SolicitarAlteracaoSenhaDto } from './dto/solicitarAlteracaoSenha.dto'; 
import { AlterarSenhaService } from './alterar-senha.service';
import { AlterarSenhaDto } from './dto/alterarSenha.dto';
import type { Request } from 'express';

@Controller('alterar-senha')
export class AlterarSenhaController {
    constructor(private readonly alterarSenhaService: AlterarSenhaService) {}

    @Post('solicitar')
    solicitarTrocaSenha(
        @Body() dados: SolicitarAlteracaoSenhaDto,
        @Req() req: Request
    ) {
        const userAgent = req.headers['user-agent'] ?? '';
        const ip = req.ip ?? '';

        return this.alterarSenhaService.solicitarTrocaSenha(
            dados,
            userAgent,
            ip,
        );
    }

    @Post()
    alterarSenha(
        @Body() dados: AlterarSenhaDto,
        @Req() req: Request
    ) {
        const userAgent = req.headers['user-agent'] ?? '';
        const ip = req.ip ?? '';

        return this.alterarSenhaService.alterarSenha(
            dados,
            userAgent,
            ip,
        );
    }
}
