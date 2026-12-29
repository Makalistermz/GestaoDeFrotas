import { Controller, Param, Post, UseGuards, ParseIntPipe, Body, Patch, Get, Delete, Query } from '@nestjs/common';
import { MotoristaService } from './motorista.service';
import { JwtAuthGuard, type JwtPayload } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UsuarioAtual } from '../auth/decorators/usuario-atual.decorator';
import CriarMotorista from './dto/criarMotoristas.dto';
import AtualizarMotoristaDto from './dto/atualizarMotorista.dto';
import { ListarMotoristasDto } from './dto/listarMotoristas.dto';

@Controller('motorista')
export class MotoristaController {
    constructor(private readonly motoristaService: MotoristaService) {}

    @Get()
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    listarMotoristas(
        @UsuarioAtual() usuario: JwtPayload,
        @Query() filtros: ListarMotoristasDto,
    ) {
        return this.motoristaService.listarMotoristas(usuario.sub, filtros);
    }

    @Post()
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    criarMotorista(
        @UsuarioAtual() usuario: JwtPayload,
        @Body() dados: CriarMotorista
    ) {
        return this.motoristaService.criarMotorista(usuario.sub, dados);
    }

    @Get('contagem')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    contagemUsuarios(
        @UsuarioAtual() usuario: JwtPayload
    ) {
        return this.motoristaService.contagemUsuarios(usuario.sub);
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

    @Delete(':id/remover')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    removerMotorista(
        @UsuarioAtual() usuario: JwtPayload,
        @Param("id", ParseIntPipe) usuarioSelecionado: number
    ) {
        return this.motoristaService.removerMotorista(usuario.sub, usuarioSelecionado);
    }

    @Get('matricula/:matricula')
    buscarPorMatricula(
        @Param('matricula') matricula: string,
    ) {
        return this.motoristaService.buscarPorMatricula(matricula);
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
