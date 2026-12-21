import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { VeiculosService } from '../veiculos/veiculos.service';
import CheckListDto from './dto/checklist.dto';

@Injectable()
export class ChecklistService {
    private readonly logger = new Logger(ChecklistService.name);

    constructor(
        private readonly prisma: PrismaService,
        private readonly veiculosService: VeiculosService
    ) {}

    async envioDeCheckList(dados: CheckListDto) {

        const motoristaExiste = await this.prisma.motoristas.findFirst({
            where: { matricula: dados.matricula },
        });

        const veiculoExiste = await this.prisma.veiculo.findFirst({
            where: { placa_veiculo: dados.placa_veiculo }
        });

        if (!motoristaExiste) {
            throw new NotFoundException('Motorista não encontrado para a matrícula informada.');
        }

        if (!veiculoExiste) {
            throw new NotFoundException('Veículo não encontrado para a placa informada.');
        }

        return this.prisma.checklist.create({
            data: {
                nome_motorista: dados.nome_motorista.trim(),
                matricula: dados.matricula.trim(),
                placa_veiculo: dados.placa_veiculo.trim().toLocaleLowerCase(),
                quilometragem: dados.quilometragem,
                tem_defeito: dados.tem_defeito,
                defeito_selecionado: dados.tem_defeito ? dados.defeito_selecionado?.trim() || null : null,
                detalhes_defeitos: dados.tem_defeito ? dados.detalhes_defeitos?.trim() || null : null,
            },
        });
    }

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
