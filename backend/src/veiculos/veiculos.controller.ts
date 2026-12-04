import { Controller, Get, Param, ParseArrayPipe, ParseIntPipe, Query, UseGuards } from '@nestjs/common';
import { VeiculosService } from './veiculos.service';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { JwtPayload } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles/roles.guard';
import { UsuarioAtual } from '../auth/decorators/usuario-atual.decorator';
import { ListaVeiculosDto } from './dto/listarVeiculos.dto';

@Controller('veiculos')
export class VeiculosController {
    constructor(private readonly veiculosService: VeiculosService) {}

    @Get()
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    listaInfoVeiculos(
        @UsuarioAtual() usuario: JwtPayload,
        @Query() filtros: ListaVeiculosDto,
    ) {
        return this.veiculosService.listaInfoVeiculos(usuario.sub, filtros);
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
}
