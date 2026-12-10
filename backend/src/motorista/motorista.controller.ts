import { Controller, Param, Post, UseGuards, ParseIntPipe } from '@nestjs/common';
import { MotoristaService } from './motorista.service';
import { JwtAuthGuard, type JwtPayload } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UsuarioAtual } from '../auth/decorators/usuario-atual.decorator';

@Controller('motorista')
export class MotoristaController {
    constructor(private readonly motoristaService: MotoristaService) {}

    @Post(':id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    adicionarMotorista(
        @UsuarioAtual() usuario: JwtPayload,
        @Param("id", ParseIntPipe) usuarioSelecionado: number
    ) {
        return this.motoristaService.adicionarMotorista(usuario.sub, usuarioSelecionado);
    }
}
