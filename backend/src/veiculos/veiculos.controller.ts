import { Controller, Get, Post, Patch, Param, ParseIntPipe, Query, UseGuards, Body, Delete } from '@nestjs/common';
import { VeiculosService } from './veiculos.service';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { JwtPayload } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles/roles.guard';
import { UsuarioAtual } from '../auth/decorators/usuario-atual.decorator';
import { ListaVeiculosDto } from './dto/listarVeiculos.dto';
import { CriaVeiculosDto } from './dto/criaVeiculos.dto';
import { AtualizarVeiculoDto } from './dto/atualizaVeiculos.dto';

@Controller('veiculos')
export class VeiculosController {
    constructor(private readonly veiculosService: VeiculosService) {}

    @Post()
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    criaVeiculos(
        @Body() dados: CriaVeiculosDto,
        @UsuarioAtual() usuario: JwtPayload,
    ) {
        return this.veiculosService.criaVeiculos(dados, usuario.sub);
    }

    @Get()
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    listaInfoVeiculos(
        @UsuarioAtual() usuario: JwtPayload,
        @Query() filtros: ListaVeiculosDto,
    ) {
        return this.veiculosService.listaInfoVeiculos(usuario.sub, filtros);
    }

    @Get('contagem')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    contarVeiculo(
        @UsuarioAtual() usuario: JwtPayload,
    ) {
        return this.veiculosService.contarVeiculo(usuario.sub);
    }

    @Get('contagem/status')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    contagemDeStatusVeiculo(
        @UsuarioAtual() usuario: JwtPayload,
    ) {
        return this.veiculosService.contagemDeStatusVeiculo(usuario.sub);
    }

    @Get('contagem/status/vencida')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    contagemDeStatusVencido(
        @UsuarioAtual() usuario: JwtPayload,
    ) {
        return this.veiculosService.contagemDeStatusVencido(usuario.sub);
    }

    @Get('manutencoes/proximas')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    manutencoesProximas(@UsuarioAtual() usuario: JwtPayload) {
        return this.veiculosService.manutencoesProximas(usuario.sub);
    }

    @Get(':id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    detalhesVeiculo(
        @UsuarioAtual() usuario: JwtPayload,
        @Param("id", ParseIntPipe) veiculoSelecionado: number,
    ) {
        return this.veiculosService.detalhesVeiculo(usuario.sub, veiculoSelecionado);
    }

    @Delete(':id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    excluirVeiculo(
        @UsuarioAtual() usuario: JwtPayload,
        @Param("id", ParseIntPipe) veiculoSelecionado: number,
    ) {
        return this.veiculosService.excluirVeiculo(usuario.sub, veiculoSelecionado);
    }

    @Patch(':id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    atualizarVeiculo(
        @UsuarioAtual() usuario: JwtPayload,
        @Body() dados: AtualizarVeiculoDto,
        @Param("id", ParseIntPipe) veiculoSelecionado: number,
    ) {
        return this.veiculosService.atualizarVeiculo(usuario.sub, veiculoSelecionado, dados);
    }
}
