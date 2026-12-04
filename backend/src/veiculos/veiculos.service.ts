import { Injectable, UnauthorizedException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ListaVeiculosDto } from './dto/listarVeiculos.dto';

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
