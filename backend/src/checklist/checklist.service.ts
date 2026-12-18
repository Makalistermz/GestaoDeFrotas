import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { VeiculosService } from '../veiculos/veiculos.service';

@Injectable()
export class ChecklistService {
    private readonly logger = new Logger(ChecklistService.name);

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

    @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT) //roda todo dia às 00:00 no fuso horário do servidor
    async limpezaAutomatica() {
        const sessentaDiasAtras = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);
        const resultado = await this.prisma.checklist_avarias_fotos.deleteMany({
            where: { criado_em: { lt: sessentaDiasAtras } },
        });
        this.logger.log(`Limpeza automática concluída: ${resultado.count} foto(s) removida(s).`);
    }
}
