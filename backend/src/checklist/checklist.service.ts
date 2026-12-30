import { BadRequestException, ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { VeiculosService } from '../veiculos/veiculos.service';
import CheckListDto from './dto/checklist.dto';
import { ListarChecklistDto } from './dto/listarChecklist.dto';
import { DefeitoChecklistDto } from './dto/atualizar-defeitos.dto';

@Injectable()
export class ChecklistService {
    private readonly logger = new Logger(ChecklistService.name);

    constructor(
        private readonly prisma: PrismaService,
        private readonly veiculosService: VeiculosService
    ) {}

    async envioDeCheckList(dados: CheckListDto) {

        const motorista = await this.prisma.motoristas.findFirst({
            where: { matricula: dados.matricula },
            select: {
                categoria: true
            }
        });

        const veiculo = await this.prisma.veiculo.findFirst({
            where: { placa_veiculo: dados.placa_veiculo },
            select: {
                id: true,
                categoria_minima_cnh: true,
                km_atual: true,
                ultima_manutencao_km: true,
                ultima_manutencao_data: true,
                proxima_manutencao_km: true,
                proxima_manutencao_data: true,
            }
        });

        if (!motorista) {
            throw new NotFoundException('Motorista não encontrado para a matrícula informada.');
        }

        if (!veiculo) {
            throw new NotFoundException('Veículo não encontrado para a placa informada.');
        }

        // Ordem progressiva da CNH para carros/utilitários/ônibus/caminhões (A é tratada à parte)
        const HIERARQUIA = ['b', 'c', 'd', 'e'];

        // Converte string salva no banco (ex.: "A, B") em array normalizado (['a', 'b'])
        const categoriasMotorista = motorista.categoria
            .toLowerCase()
            .split(',')
            .map((c) => c.trim());

        // Categoria mínima exigida pelo veículo (pode ser null/undefined se não definida)
        const minima = veiculo.categoria_minima_cnh?.toLowerCase();

        if (minima === 'a') {
            // Moto é independente da hierarquia B–E: precisa ter 'a' explicitamente
            if (!categoriasMotorista.includes('a')) {
                throw new ForbiddenException('Motorista não possui categoria A para dirigir este veículo.');
            }
        } else if (minima) {
            // Compara o índice da categoria exigida com a maior categoria válida do motorista
            // (se a categoria não estiver na hierarquia, indexOf retorna -1)
            const nivelMinimo = HIERARQUIA.indexOf(minima);
            const maiorNivelMotorista = Math.max(...categoriasMotorista.map((c) => HIERARQUIA.indexOf(c)));

            if (maiorNivelMotorista < nivelMinimo) {
                throw new ForbiddenException(
                    `Senhor(a) ${dados.nome_motorista} você não possui categoria mínima (${minima.toUpperCase()}) para dirigir este veículo.`
                );
            }
        }

        if (veiculo.km_atual > dados.quilometragem) {
            throw new BadRequestException(`Olá, ${dados.nome_motorista}. A quilometragem informada é inferior à quilometragem atual do veículo.`)
        }

        const [checklist] = await this.prisma.$transaction([
            this.prisma.checklist.create({
                data: {
                    nome_motorista: dados.nome_motorista.trim(),
                    matricula: dados.matricula.trim(),
                    placa_veiculo: dados.placa_veiculo.trim().toLocaleLowerCase(),
                    quilometragem: dados.quilometragem,
                    tem_defeito: dados.tem_defeito,
                    defeito_selecionado: dados.tem_defeito ? dados.defeito_selecionado?.trim() || null : null,
                    detalhes_defeitos: dados.tem_defeito ? dados.detalhes_defeitos?.trim() || null : null,
                    checklist_defeitos: dados.tem_defeito
                        ? {
                            create: (dados.defeito_selecionado ?? '')
                                .split(',')
                                .map((item_defeito) => item_defeito.trim())
                                .filter(Boolean)
                                .map((item_defeito) => ({ item_defeito })),
                        }
                        : undefined,
                },
            }),
            this.prisma.veiculo.update({
                where: { id: veiculo.id },
                data: {
                    km_atual: dados.quilometragem,
                    status: this.veiculosService.calcularStatus({ ...veiculo, km_atual: dados.quilometragem }),
                },
            }),
        ]);

        return checklist;
    };

    async buscaDeCheckList(
        usuarioAtual: number,
        { pagina = 1, limite = 20, busca, defeito }: ListarChecklistDto = {},
    ) {
        await this.veiculosService.validarUsuarioAtivo(usuarioAtual);

        const take = Math.min(Math.max(limite, 1), 100);
        const page = Math.max(pagina, 1);
        const termo = busca?.trim();

        const where: Prisma.checklistWhereInput = {
            ...(defeito !== undefined && { tem_defeito: defeito }),
            ...(termo && {
                OR: [
                    { nome_motorista: { contains: termo } },
                    { matricula: { contains: termo } },
                    { placa_veiculo: { contains: termo } },
                ],
            }),
        };

        const [itens, total] = await this.prisma.$transaction([
            this.prisma.checklist.findMany({
                where,
                select: {
                    id: true,
                    nome_motorista: true,
                    matricula: true,
                    placa_veiculo: true,
                    quilometragem: true,
                    tem_defeito: true,
                    defeito_selecionado: true,
                    detalhes_defeitos: true,
                    criado_em: true,
                    checklist_defeitos: {
                        select: {
                            item_defeito: true,
                            status: true,
                        },
                        orderBy: { id: 'asc' },
                    },
                    checklist_avarias_fotos: {
                        select: {
                            id: true,
                            mime_type: true,
                            criado_em: true,
                        },
                    },
                },
                orderBy: {
                    id: 'desc',
                },
                skip: (page - 1) * take,
                take,
            }),
            this.prisma.checklist.count({ where }),
        ]);

        return { itens, total, pagina: page, limite: take };
    }

    async defeitosPorMes(usuarioAtual: number) {
        await this.veiculosService.validarUsuarioAtivo(usuarioAtual);

        // Brasília é UTC-3: o mês começa às 03:00 UTC
        const agora = new Date(Date.now() - 3 * 60 * 60 * 1000);
        const inicioDoMes = (recuo: number) =>
            new Date(Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth() - recuo, 1, 3));

        const inicio = inicioDoMes(5);
        const fim = inicioDoMes(-1);

        const linhas = await this.prisma.$queryRaw<
            { mes: string; total: bigint | number; comDefeito: bigint | number }[]
        >`
            SELECT
                DATE_FORMAT(DATE_SUB(criado_em, INTERVAL 3 HOUR), '%Y-%m') AS mes,
                COUNT(*) AS total,
                SUM(CASE WHEN tem_defeito = 1 THEN 1 ELSE 0 END) AS comDefeito
            FROM checklist
            WHERE criado_em >= ${inicio} AND criado_em < ${fim}
            GROUP BY mes
        `;

        const mapa = new Map(
            linhas.map((l) => [
                l.mes,
                { total: Number(l.total), comDefeito: Number(l.comDefeito) },
            ]),
        );

        return [5, 4, 3, 2, 1, 0].map((recuo) => {
            const mes = inicioDoMes(recuo).toISOString().slice(0, 7);
            const valores = mapa.get(mes) ?? { total: 0, comDefeito: 0 };
            return { mes, total: valores.total, comDefeito: valores.comDefeito };
        });
    }

    async atualizarDefeitos(checklistId: number, defeitos: DefeitoChecklistDto[], usuarioAtual: number) {
        await this.veiculosService.validarUsuarioAtivo(usuarioAtual);
        const checklist = await this.prisma.checklist.findUnique({
            where: { id: checklistId },
            select: { defeito_selecionado: true, tem_defeito: true },
        });
        if (!checklist) throw new NotFoundException('Checklist não encontrado.');
        if (!checklist.tem_defeito) throw new BadRequestException('Este checklist não possui defeitos.');

        const itensDoChecklist = (checklist.defeito_selecionado ?? '').split(',').map((item) => item.trim()).filter(Boolean);
        const nomesEnviados = defeitos.map((defeito) => defeito.item_defeito.trim());
        if (new Set(nomesEnviados).size !== nomesEnviados.length ||
            itensDoChecklist.length !== nomesEnviados.length ||
            itensDoChecklist.some((item) => !nomesEnviados.includes(item))) {
            throw new BadRequestException('Os defeitos enviados não correspondem ao checklist.');
        }

        return this.prisma.$transaction(async (tx) => {
            await tx.checklist_defeitos.deleteMany({ where: { checklist_id: checklistId } });
            await tx.checklist_defeitos.createMany({
                data: defeitos.map((defeito) => ({
                    checklist_id: checklistId,
                    item_defeito: defeito.item_defeito.trim(),
                    status: defeito.status,
                    atualizado_em: new Date(),
                })),
            });
            return tx.checklist_defeitos.findMany({ where: { checklist_id: checklistId }, orderBy: { id: 'asc' } });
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
