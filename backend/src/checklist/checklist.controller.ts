import {
    Controller,
    Post,
    Get,
    Param,
    ParseIntPipe,
    UseInterceptors,
    UploadedFiles,
    Res,
    BadRequestException,
    NotFoundException,
    UseGuards,
    Body,
    Query,
    Put,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import type { Response } from 'express';
import { ChecklistService } from './checklist.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { JwtPayload } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UsuarioAtual } from '../auth/decorators/usuario-atual.decorator';
import CheckListDto from './dto/checklist.dto';
import { ListarChecklistDto } from './dto/listarChecklist.dto';
import { AtualizarDefeitosChecklistDto } from './dto/atualizar-defeitos.dto';

@Controller('checklist')
export class ChecklistController {
    constructor(private readonly checklistsService: ChecklistService) {}

    @Post()
    async envioDeCheckList(
        @Body() dados: CheckListDto,
    ) {
        return this.checklistsService.envioDeCheckList(dados)
    }

    @Get()
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    async buscaDeCheckList(
        @UsuarioAtual() usuario: JwtPayload,
        @Query() filtros: ListarChecklistDto,
    ) {
        return this.checklistsService.buscaDeCheckList(usuario.sub, filtros);
    }

    @Get('defeitos/mensal')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    defeitosPorMes(@UsuarioAtual() usuario: JwtPayload) {
        return this.checklistsService.defeitosPorMes(usuario.sub);
    }

    @Put(':id/defeitos')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    atualizarDefeitos(
        @Param('id', ParseIntPipe) checklistId: number,
        @Body() dados: AtualizarDefeitosChecklistDto,
        @UsuarioAtual() usuario: JwtPayload,
    ) {
        return this.checklistsService.atualizarDefeitos(checklistId, dados.defeitos, usuario.sub);
    }

    // Upload (POST /checklist/checklists/:id/fotos)
    @Post('checklists/:id/fotos')
    @UseInterceptors(
        FilesInterceptor('fotos', 3, {
            storage: memoryStorage(),
            limits: {
                files: 3,
                fileSize: 2 * 1024 * 1024, // 2 MB por imagem
            },
            fileFilter: (_req, file, cb) => {
                const permitidos = ['image/webp', 'image/jpeg', 'image/png'];
                cb(null, permitidos.includes(file.mimetype));
            },
        }),
    )
    async uploadFotosAvaria(
        @Param('id', ParseIntPipe) checklistId: number,
        @UploadedFiles() files: Express.Multer.File[],
    ) {
        if (!files || !files.length) {
            throw new BadRequestException('Nenhuma imagem válida enviada.');
        }

        await this.checklistsService.salvarFotosAvaria(checklistId, files);

        return { ok: true, quantidade: files.length };
    }

    // Exibição com cache de 60 dias (GET /checklist/avarias/fotos/:id)
    @Get('avarias/fotos/:id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    async obterFotoAvaria(
        @Param('id', ParseIntPipe) id: number,
        @Res() res: Response,
        @UsuarioAtual() usuario: JwtPayload
    ) {
        const foto = await this.checklistsService.buscarFotoAvaria(id, usuario.sub);

        if (!foto) {
            throw new NotFoundException('Foto não encontrada.');
        }

        res.setHeader('Content-Type', foto.mime_type);
        res.setHeader('Cache-Control', 'private, max-age=5184000, immutable'); // 60 dias, só no navegador do admin
        return res.send(Buffer.from(foto.dados));
    }
}
