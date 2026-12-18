import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { VeiculosService } from '../veiculos/veiculos.service';

@Injectable()
export class ChecklistService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly veiculosService: VeiculosService
    ) {}

    async salvarFotosAvaria(checklistId: number, files: Express.Multer.File[]) {
        return this.prisma.checklist_avarias_fotos.createMany({
            data: files.map((file) => ({
                checklist_id: checklistId,
                mime_type: file.mimetype,
                dados: Uint8Array.from(file.buffer),
            })),
        });
    }

    async buscarFotoAvaria(id: number, UsuarioAtual: number) {
        await this.veiculosService.validarUsuarioAtivo(UsuarioAtual);

        return this.prisma.checklist_avarias_fotos.findUnique({
            where: { id },
            select: {
                mime_type: true,
                dados: true,
            },
        });
    }
}
