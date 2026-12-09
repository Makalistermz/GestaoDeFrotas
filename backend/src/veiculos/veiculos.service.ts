import { BadRequestException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ListaVeiculosDto } from './dto/listarVeiculos.dto';
import { CriaVeiculosDto } from './dto/criaVeiculos.dto';
import { AtualizarVeiculoDto } from './dto/atualizaVeiculos.dto';

@Injectable()
export class VeiculosService {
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

    calcularStatus(v: {
        km_atual: number;
        ultima_manutencao_km: number;
        ultima_manutencao_data: Date;
        proxima_manutencao_km: number;
        proxima_manutencao_data: Date;
    }) {
        const PERCENTUAL_AVISO = 0.1; // avisa nos últimos 10% do intervalo

        const intervaloKm = v.proxima_manutencao_km - v.ultima_manutencao_km;
        const intervaloMs =
            v.proxima_manutencao_data.getTime() - v.ultima_manutencao_data.getTime();

        const margemKm = intervaloKm * PERCENTUAL_AVISO;
        const inicioAviso = new Date(
            v.proxima_manutencao_data.getTime() - intervaloMs * PERCENTUAL_AVISO,
        );
        const hoje = new Date();

        if (v.km_atual >= v.proxima_manutencao_km || hoje >= v.proxima_manutencao_data) {
            return 'vencida';
        }
        if (v.km_atual >= v.proxima_manutencao_km - margemKm || hoje >= inicioAviso) {
            return 'atencao';
        }
        return 'em_dia';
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

        const ultima_manutencao_data = new Date(dados.ultima_manutencao_data);
        const proxima_manutencao_data = new Date(dados.proxima_manutencao_data);

        if (proxima_manutencao_data <= ultima_manutencao_data) {
            throw new BadRequestException('A data da próxima manutenção deve ser depois da última');
        }
        if (dados.proxima_manutencao_km <= dados.ultima_manutencao_km) {
            throw new BadRequestException('O Km da próxima manutenção deve ser maior que o da última');
        }
        const calculoIntervaloKm = dados.proxima_manutencao_km - dados.ultima_manutencao_km;
        const calculoIntervaloMeses =
            (proxima_manutencao_data.getFullYear() - ultima_manutencao_data.getFullYear()) * 12
            + proxima_manutencao_data.getMonth() - ultima_manutencao_data.getMonth();

        const status = this.calcularStatus({
            km_atual: dados.km_atual,
            ultima_manutencao_km: dados.ultima_manutencao_km,
            ultima_manutencao_data,
            proxima_manutencao_km: dados.proxima_manutencao_km,
            proxima_manutencao_data,
        });

        try {
            return await this.prisma.veiculo.create({
                data: {
                    nome_veiculo: dados.nome_veiculo,
                    placa_veiculo: dados.placa_veiculo,
                    manutencao: dados.manutencao,
                    km_atual: dados.km_atual,
                    ultima_manutencao_km: dados.ultima_manutencao_km,
                    ultima_manutencao_data,
                    proxima_manutencao_km: dados.proxima_manutencao_km,
                    proxima_manutencao_data,
                    intervalo_km: calculoIntervaloKm,
                    intervalo_meses: calculoIntervaloMeses,
                    status,
                    observacoes: dados.observacoes,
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

        if (!ultimaData || !proximaData) {
            throw new BadRequestException('As datas da última e da próxima manutenção são obrigatórias');
        }
        if (ultimaKm == null || proximaKm == null) {
            throw new BadRequestException('Os Km da última e da próxima manutenção são obrigatórios');
        }
        if (proximaData <= ultimaData) {
            throw new BadRequestException('A data da próxima manutenção deve ser depois da última');
        }
        if (proximaKm <= ultimaKm) {
            throw new BadRequestException('O Km da próxima manutenção deve ser maior que o da última');
        }

        const status = this.calcularStatus({
            km_atual: kmAtual,
            ultima_manutencao_km: ultimaKm,
            ultima_manutencao_data: ultimaData,
            proxima_manutencao_km: proximaKm,
            proxima_manutencao_data: proximaData,
        });

        const {
            ultima_manutencao_data, proxima_manutencao_data,
            data_infracao, data_emissao, vencimento,
            ...resto
        } = dados;

        const calculoIntervaloKm = proximaKm - ultimaKm;
        const calculoIntervaloMeses =
            (proximaData.getFullYear() - ultimaData.getFullYear()) * 12
            + proximaData.getMonth() - ultimaData.getMonth();

        return this.prisma.veiculo.update({
            where: { id },
            data: {
                ...resto,
                ultima_manutencao_data: this.toDate(ultima_manutencao_data) ?? undefined,
                proxima_manutencao_data: this.toDate(proxima_manutencao_data) ?? undefined,
                intervalo_km: calculoIntervaloKm,
                intervalo_meses: calculoIntervaloMeses,
                data_infracao: this.toDate(data_infracao),
                data_emissao: this.toDate(data_emissao),
                vencimento: this.toDate(vencimento),
                status,
            },
            select: { id: true, nome_veiculo: true, placa_veiculo: true, status: true },
        });
    }

    async contarVeiculo() {
        return await this.prisma.veiculo.count();
    }
}
