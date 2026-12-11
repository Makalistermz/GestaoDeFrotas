import { Controller, Param, Post, UseGuards, ParseIntPipe, Body, Patch, Get } from '@nestjs/common';
import { MotoristaService } from './motorista.service';
import { JwtAuthGuard, type JwtPayload } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UsuarioAtual } from '../auth/decorators/usuario-atual.decorator';
import VinculaUsuarioMotoristaDto from './dto/vinculaUsuarioMotorista.dto';
import AtualizarMotoristaDto from './dto/atualizarMotorista.dto';

@Controller('motorista')
export class MotoristaController {
    constructor(private readonly motoristaService: MotoristaService) {}

    @Get()
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    listarMotoristas(
        @UsuarioAtual() usuario: JwtPayload,
    ) {
        return this.motoristaService.listarMotoristas(usuario.sub)
    }

    @Post(':id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    adicionarMotorista(
        @UsuarioAtual() usuario: JwtPayload,
        @Body() dados: VinculaUsuarioMotoristaDto,
        @Param("id", ParseIntPipe) usuarioSelecionado: number
    ) {
        return this.motoristaService.adicionarMotorista(usuario.sub, dados, usuarioSelecionado);
    }

    @Patch(':id/atualizar')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    atualizarMotorista(
        @UsuarioAtual() usuario: JwtPayload,
        @Body() dados: AtualizarMotoristaDto,
        @Param("id", ParseIntPipe) usuarioSelecionado: number
    ) {
        return this.motoristaService.atualizarMotorista(usuario.sub, dados, usuarioSelecionado)
    }

    @Patch(':id/desvincular')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    removerComoMotorista(
        @UsuarioAtual() usuario: JwtPayload,
        @Param("id", ParseIntPipe) usuarioSelecionado: number
    ) {
        return this.motoristaService.removerComoMotorista(usuario.sub, usuarioSelecionado);
    }

    @Get(':id/detalhes')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    listarDetalhesMotorista(
        @UsuarioAtual() usuario: JwtPayload,
        @Param('id', ParseIntPipe) usuarioSelecionado: number,
    ) {
        return this.motoristaService.listarDetalhesMotorista(usuario.sub, usuarioSelecionado);
    };
}
