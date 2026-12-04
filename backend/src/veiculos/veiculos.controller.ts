import { Controller, Get, UseGuards } from '@nestjs/common';
import { VeiculosService } from './veiculos.service';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { JwtPayload } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles/roles.guard';
import { UsuarioAtual } from '../auth/decorators/usuario-atual.decorator';

@Controller('veiculos')
export class VeiculosController {
    constructor(private readonly veiculosService: VeiculosService) {}

    @Get()
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    listaInfoVeiculos(
        @UsuarioAtual() usuario: JwtPayload
    ) {
        return this.veiculosService.listaInfoVeiculos(usuario.sub);
    }
}
