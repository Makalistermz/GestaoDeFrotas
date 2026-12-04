import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ListaVeiculosDto } from './dto/listarVeiculos.dto';
import { CriaVeiculosDto } from './dto/criaVeiculos.dto';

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
}
