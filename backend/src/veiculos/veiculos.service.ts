import { Injectable, BadRequestException, NotFoundException, UnauthorizedException, OnModuleInit } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ListaVeiculosDto } from './dto/listarVeiculos.dto';
import { CriaVeiculosDto } from './dto/criaVeiculos.dto';
import { AtualizarVeiculoDto } from './dto/atualizaVeiculos.dto';

type Plano = {
    km_atual: number;
    ultima_manutencao_km: number | null;
    ultima_manutencao_data: Date | null;
    proxima_manutencao_km: number | null;
    proxima_manutencao_data: Date | null;
};

// Só o dia, sem hora
const dia = (d: Date) => Date.parse(d.toISOString().slice(0, 10));
// Hoje no horário de Brasília
const hojeBrasilia = () => dia(new Date(Date.now() - 3 * 60 * 60 * 1000));

// Regra única: avisa nos últimos 10% do intervalo
function avaliarPlano(v: Plano) {
    const hoje = hojeBrasilia();
    const { km_atual, ultima_manutencao_km: uk, proxima_manutencao_km: pk } = v;
    const ud = v.ultima_manutencao_data && dia(v.ultima_manutencao_data);
    const pd = v.proxima_manutencao_data && dia(v.proxima_manutencao_data);

    const kmVencido = pk != null && km_atual >= pk;
    const dataVencida = pd != null && hoje >= pd;
    const kmPerto = pk != null && uk != null && km_atual >= pk - (pk - uk) * 0.1;
    const dataPerto = pd != null && ud != null && hoje >= pd - (pd - ud) * 0.1;

    return { kmVencido, dataVencida, kmPerto, dataPerto };
}

@Injectable()
export class VeiculosService implements OnModuleInit {
    constructor(private readonly prisma: PrismaService) {}

    async validarUsuarioAtivo(usuarioAtual: number) {
        const usuarioLogado = await this.prisma.pessoas.findUnique({
            where: {
                id: usuarioAtual,
            },
            select: {
                ativo: true,
            },
        });

        if (!usuarioLogado || !usuarioLogado.ativo) {
            throw new UnauthorizedException('Usuário não autenticado ou inativo.');
        }
    }

    calcularStatus(v: Plano): 'em_dia' | 'atencao' | 'vencida' {
        const a = avaliarPlano(v);
        if (a.kmVencido || a.dataVencida) return 'vencida';
        if (a.kmPerto || a.dataPerto) return 'atencao';
        return 'em_dia';
    }

    // Roda ao iniciar o servidor
    async onModuleInit() {
        await this.atualizarStatusDaFrota();
    }

    // E todo dia à meia-noite
    @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT, { timeZone: 'America/Sao_Paulo' })
    async atualizarStatusDaFrota() {
        const veiculos = await this.prisma.veiculo.findMany();

        for (const v of veiculos) {
            const status = this.calcularStatus(v);
            if (status !== v.status) {
                await this.prisma.veiculo.update({ where: { id: v.id }, data: { status } });
            }
        }
    }

    async criaVeiculos(dados: CriaVeiculosDto, usuarioAtual: number) {
        await this.validarUsuarioAtivo(usuarioAtual);

        const existente = await this.prisma.veiculo.findFirst({
            where: { placa_veiculo: dados.placa_veiculo },
            select: { id: true },
        });
        if (existente) {
            throw new BadRequestException('Já existe um veículo registrado com essa placa');
        }

        // O plano de manutenção é opcional, mas vem completo ou não vem
        const partesDoPlano = [
            dados.ultima_manutencao_km,
            dados.ultima_manutencao_data,
            dados.proxima_manutencao_km,
            dados.proxima_manutencao_data,
        ].filter((parte) => parte !== undefined && parte !== null);

        if (partesDoPlano.length > 0 && partesDoPlano.length < 4) {
            throw new BadRequestException(
                'Informe o plano de manutenção completo: Km e data da última e da próxima manutenção',
            );
        }

        const temPlano = partesDoPlano.length === 4;

        let status: 'em_dia' | 'atencao' | 'vencida' = 'em_dia'; // sem plano, não há o que vencer
        let intervalo_km: number | null = null;
        let intervalo_meses: number | null = null;
        let ultima_manutencao_data: Date | undefined;
        let proxima_manutencao_data: Date | undefined;

        if (temPlano) {
            ultima_manutencao_data = new Date(dados.ultima_manutencao_data!);
            proxima_manutencao_data = new Date(dados.proxima_manutencao_data!);
            const ultimaKm = dados.ultima_manutencao_km!;
            const proximaKm = dados.proxima_manutencao_km!;

            if (proxima_manutencao_data <= ultima_manutencao_data) {
                throw new BadRequestException('A data da próxima manutenção deve ser depois da última');
            }
            if (proximaKm <= ultimaKm) {
                throw new BadRequestException('O Km da próxima manutenção deve ser maior que o da última');
            }

            intervalo_km = proximaKm - ultimaKm;
            intervalo_meses =
                (proxima_manutencao_data.getFullYear() - ultima_manutencao_data.getFullYear()) * 12
                + proxima_manutencao_data.getMonth() - ultima_manutencao_data.getMonth();

            status = this.calcularStatus({
                km_atual: dados.km_atual ?? 0,
                ultima_manutencao_km: ultimaKm,
                ultima_manutencao_data,
                proxima_manutencao_km: proximaKm,
                proxima_manutencao_data,
            });
        }

        const {
            ultima_manutencao_data: _ultimaTexto,
            proxima_manutencao_data: _proximaTexto,
            ...resto
        } = dados;

        try {
            return await this.prisma.veiculo.create({
                data: {
                    ...resto, // nome, placa, plano (Km), observações e os dados de cadastro
                    km_atual: dados.km_atual ?? 0,
                    ultima_manutencao_data,
                    proxima_manutencao_data,
                    intervalo_km,
                    intervalo_meses,
                    status,
                },
                select: { id: true, nome_veiculo: true, placa_veiculo: true, status: true },
            });
        } catch (e) {
            // Se dois cadastros chegarem juntos, o banco barra pela unicidade
            if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
                throw new BadRequestException('Já existe um veículo registrado com essa placa');
            }
            throw e;
        }
    }

    async listaInfoVeiculos(
        usuarioAtual: number, 
        { 
            pagina = 1, limite = 20, 
            busca, status 
        }: ListaVeiculosDto
    ) {
        await this.validarUsuarioAtivo(usuarioAtual);

        const take = Math.min(limite, 50);
        const where: Prisma.veiculoWhereInput = {
            ...(status && { status }),
            ...(busca && {
                OR: [
                    { nome_veiculo: { contains: busca } },
                    { placa_veiculo: { contains: busca } },
                    { manutencao: { contains: busca } },
                ],
            }),
        };

        const [itens, total] = await this.prisma.$transaction([
            this.prisma.veiculo.findMany({
                where,
                select: {
                    id: true,
                    nome_veiculo: true,
                    placa_veiculo: true,
                    manutencao: true,
                    km_atual: true,
                    proxima_manutencao_km: true,
                    proxima_manutencao_data: true,
                    status: true,
                    n_do_auto: true, // só para a marca "Multa"
                },
                orderBy: { nome_veiculo: 'asc' },
                skip: (pagina - 1) * take,
                take,
            }),
            this.prisma.veiculo.count({ where }),
        ]);

        return { itens, total, pagina, limite: take };
    }

    async detalhesVeiculo(usuarioAtual: number, id: number) {
        await this.validarUsuarioAtivo(usuarioAtual);
        return this.prisma.veiculo.findUnique({ where: { id } }); // todos os campos
    }

    async excluirVeiculo(usuarioAtual: number, id: number) {
        await this.validarUsuarioAtivo(usuarioAtual);

        await this.prisma.veiculo.deleteMany({ where: { id } });
    };

    private toDate(v?: string | null) {
        return v === undefined ? undefined : v === null ? null : new Date(v);
    }

    async atualizarVeiculo(usuarioAtual: number, id: number, dados: AtualizarVeiculoDto) {
        await this.validarUsuarioAtivo(usuarioAtual);

        const atual = await this.prisma.veiculo.findUnique({
            where: { id },
            select: {
                km_atual: true,
                ultima_manutencao_km: true,
                ultima_manutencao_data: true,
                proxima_manutencao_km: true,
                proxima_manutencao_data: true,
                status: true,
            },
        });
        if (!atual) throw new NotFoundException('Veículo não encontrado');

        // Valor final de cada campo: o enviado, ou o que já estava salvo
        const ultimaKm = dados.ultima_manutencao_km ?? atual.ultima_manutencao_km;
        const proximaKm = dados.proxima_manutencao_km ?? atual.proxima_manutencao_km;
        const kmAtual = dados.km_atual ?? atual.km_atual;
        const ultimaData = dados.ultima_manutencao_data
            ? new Date(dados.ultima_manutencao_data) : atual.ultima_manutencao_data;
        const proximaData = dados.proxima_manutencao_data
            ? new Date(dados.proxima_manutencao_data) : atual.proxima_manutencao_data;

        // Veículo cadastrado sem plano de manutenção continua podendo ser editado;
        // mas se for informar o plano, tem que ser completo
        const partesDoPlano = [ultimaKm, proximaKm, ultimaData, proximaData]
            .filter((parte) => parte !== undefined && parte !== null);
        const temPlano = partesDoPlano.length === 4;

        if (partesDoPlano.length > 0 && !temPlano) {
            throw new BadRequestException(
                'Informe o plano de manutenção completo: Km e data da última e da próxima manutenção',
            );
        }

        let status = atual.status;
        let intervalo: { intervalo_km: number; intervalo_meses: number } | undefined;

        if (temPlano) {
            if (proximaData! <= ultimaData!) {
                throw new BadRequestException('A data da próxima manutenção deve ser depois da última');
            }
            if (proximaKm! <= ultimaKm!) {
                throw new BadRequestException('O Km da próxima manutenção deve ser maior que o da última');
            }

            status = this.calcularStatus({
                km_atual: kmAtual,
                ultima_manutencao_km: ultimaKm!,
                ultima_manutencao_data: ultimaData!,
                proxima_manutencao_km: proximaKm!,
                proxima_manutencao_data: proximaData!,
            });

            intervalo = {
                intervalo_km: proximaKm! - ultimaKm!,
                intervalo_meses:
                    (proximaData!.getFullYear() - ultimaData!.getFullYear()) * 12
                    + proximaData!.getMonth() - ultimaData!.getMonth(),
            };
        }

        const {
            ultima_manutencao_data, proxima_manutencao_data,
            data_infracao, data_emissao, vencimento,
            ...resto
        } = dados;

        return this.prisma.veiculo.update({
            where: { id },
            data: {
                ...resto,
                ultima_manutencao_data: this.toDate(ultima_manutencao_data) ?? undefined,
                proxima_manutencao_data: this.toDate(proxima_manutencao_data) ?? undefined,
                ...intervalo,
                data_infracao: this.toDate(data_infracao),
                data_emissao: this.toDate(data_emissao),
                vencimento: this.toDate(vencimento),
                status,
            },
            select: { id: true, nome_veiculo: true, placa_veiculo: true, status: true },
        });
    }

    async contarVeiculo(usuarioAtual: number) {
        await this.validarUsuarioAtivo(usuarioAtual);

        return await this.prisma.veiculo.count();
    };

    async contagemDeStatusVeiculo(usuarioAtual: number) {
        await this.validarUsuarioAtivo(usuarioAtual);

        const [em_dia, atencao, vencida] = await this.prisma.$transaction([
            this.prisma.veiculo.count({ where: { status: 'em_dia' } }),
            this.prisma.veiculo.count({ where: { status: 'atencao' } }),
            this.prisma.veiculo.count({ where: { status: 'vencida' } }),
        ]);

        return { em_dia, atencao, vencida };
    }

    async contagemDeStatusVencido(usuarioAtual: number) {
        await this.validarUsuarioAtivo(usuarioAtual);

        return await this.prisma.veiculo.count({
            where: {
                status: 'vencida'
            },
        });
    };

    async manutencoesProximas(usuarioAtual: number) {
        await this.validarUsuarioAtivo(usuarioAtual);

        const hoje = hojeBrasilia();
        const veiculos = await this.prisma.veiculo.findMany();

        return veiculos
            .map((v) => {
                const a = avaliarPlano(v);
                const vencida = a.kmVencido || a.dataVencida;
                const porKm = vencida ? a.kmVencido : a.kmPerto;
                const porData = vencida ? a.dataVencida : a.dataPerto;
                if (!porKm && !porData) return null;

                const faltamKm = v.proxima_manutencao_km == null ? null : v.proxima_manutencao_km - v.km_atual;
                const faltamDias = v.proxima_manutencao_data == null
                    ? null
                    : Math.round((dia(v.proxima_manutencao_data) - hoje) / 86_400_000);

                return {
                    id: v.id,
                    nome: v.nome_veiculo,
                    placa: v.placa_veiculo,
                    servico: v.manutencao,
                    proximaData: v.proxima_manutencao_data?.toISOString() ?? null,
                    faltamKm,
                    faltamDias,
                    motivo: porKm && porData ? 'ambos' : porKm ? 'km' : 'data',
                    vencida,
                    urgencia: Math.min(
                        porKm ? faltamKm! / 1000 : Infinity,
                        porData ? faltamDias! / 30 : Infinity,
                    ),
                };
            })
            .filter((m) => m !== null)
            .sort((a, b) => Number(b.vencida) - Number(a.vencida) || a.urgencia - b.urgencia)
            .slice(0, 5);
    }
}