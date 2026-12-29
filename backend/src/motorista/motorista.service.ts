import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { VeiculosService } from '../veiculos/veiculos.service';
import CriarMotorista from './dto/criarMotoristas.dto';
import AtualizarMotoristaDto from './dto/atualizarMotorista.dto';
import { ListarMotoristasDto } from './dto/listarMotoristas.dto';

const DIAS_ATENCAO_CNH = 60;

@Injectable()
export class MotoristaService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly veiculosService: VeiculosService,
    ) {}

    private calcularSituacaoCnh(validade: Date): 'valida' | 'atencao' | 'vencida' {
        const dataValidade = validade.toISOString().slice(0, 10);
        const hoje = new Date();
        const dataHoje = hoje.toISOString().slice(0, 10);

        if (dataValidade < dataHoje) return 'vencida';

        const limite = new Date(hoje);
        limite.setDate(limite.getDate() + DIAS_ATENCAO_CNH);
        return dataValidade <= limite.toISOString().slice(0, 10) ? 'atencao' : 'valida';
    }

    async listarMotoristas(
        usuarioAtual: number,
        { pagina = 1, limite = 20, busca, situacao }: ListarMotoristasDto = {},
    ) {
        await this.veiculosService.validarUsuarioAtivo(usuarioAtual);

        const take = Math.min(Math.max(limite, 1), 100);
        const page = Math.max(pagina, 1);
        const termo = busca?.trim();

        const hoje = new Date();
        const inicioHoje = new Date(`${hoje.toISOString().slice(0, 10)}T00:00:00.000Z`);
        const limiteAtencao = new Date(inicioHoje);
        limiteAtencao.setUTCDate(limiteAtencao.getUTCDate() + DIAS_ATENCAO_CNH);

        const whereValidade: Prisma.motoristasWhereInput =
            situacao === 'vencida'
                ? { validade: { lt: inicioHoje } }
                : situacao === 'atencao'
                  ? { validade: { gte: inicioHoje, lte: limiteAtencao } }
                  : situacao === 'valida'
                    ? { validade: { gt: limiteAtencao } }
                    : {};

        const where: Prisma.motoristasWhereInput = {
            ...whereValidade,
            ...(termo && {
                OR: [
                    { nome: { contains: termo } },
                    { matricula: { contains: termo } },
                    { cpf: { contains: termo.replace(/\D/g, '') || termo } },
                ],
            }),
        };

        const [motoristas, total] = await this.prisma.$transaction([
            this.prisma.motoristas.findMany({
                where,
                select: {
                    id: true,
                    nome: true,
                    cpf: true,
                    data_nascimento: true,
                    matricula: true,
                    n_registro_cnh: true,
                    categoria: true,
                    validade: true,
                    situacao: true,
                    primeira_habilitacao: true,
                    data_emissao: true,
                    secretaria: true,
                },
                orderBy: {
                    nome: "asc"
                },
                skip: (page - 1) * take,
                take,
            }),
            this.prisma.motoristas.count({ where }),
        ]);

        const itens = motoristas.map((m) => ({
            ...m,
            situacao: this.calcularSituacaoCnh(m.validade),
        }));

        return { itens, total, pagina: page, limite: take };
    };

    async criarMotorista(
        usuarioAtual: number, 
        dados: CriarMotorista
    ) {
        await this.veiculosService.validarUsuarioAtivo(usuarioAtual);

        const categoria_da_cnh_string = Array.isArray(dados.categoria) 
        ? dados.categoria.join(",")
        : dados.categoria;

        console.log(typeof categoria_da_cnh_string, categoria_da_cnh_string);

        const dataValidade = new Date(dados.validade);

        return await this.prisma.motoristas.create({
            data: {
                nome: dados.nome,
                cpf: dados.cpf,
                data_nascimento: new Date(dados.data_nascimento),
                matricula: dados.matricula,
                n_registro_cnh: dados.n_registro_cnh,
                categoria: categoria_da_cnh_string,
                validade: dataValidade,
                situacao: this.calcularSituacaoCnh(dataValidade),
                primeira_habilitacao: new Date(dados.primeira_habilitacao),
                data_emissao: new Date(dados.data_emissao),
                secretaria: dados.secretaria,
            },
            select: {
                id: true,
                nome: true,
                cpf: true,
                data_nascimento: true,
                matricula: true,
                n_registro_cnh: true,
                categoria: true,
                validade: true,
                situacao: true,
                primeira_habilitacao: true,
                data_emissao: true,
                secretaria: true,
            }
        });
    };

    async contagemUsuarios(usuarioLogado: number) {
        await this.veiculosService.validarUsuarioAtivo(usuarioLogado);

        return this.prisma.motoristas.count();
    }

    async removerMotorista(
        usuarioAtual: number, 
        usuarioSelecionado: number
    ) {
        await this.veiculosService.validarUsuarioAtivo(usuarioAtual);

        const usuario = await this.prisma.motoristas.findUnique({
            where: {
                id: usuarioSelecionado,
            },
        });

        if (!usuario) {
            throw new BadRequestException("Motorista não encontrado");
        }

        return await this.prisma.motoristas.delete({
            where: {
                id: usuarioSelecionado,
            }
        });
    };

    async atualizarMotorista(
        usuarioAtual: number,
        dados: AtualizarMotoristaDto,
        usuarioSelecionado: number
    ) {
        await this.veiculosService.validarUsuarioAtivo(usuarioAtual);

        const usuario = await this.prisma.motoristas.findUnique({
            where: { id: usuarioSelecionado },
        });

        if (!usuario) {
            throw new BadRequestException("Motorista não encontrado");
        }

        const novaValidade = dados.validade ? new Date(dados.validade) : undefined;
        const situacaoCalculada = novaValidade
            ? this.calcularSituacaoCnh(novaValidade)
            : dados.situacao;

        return this.prisma.motoristas.update({
            where: { id: usuarioSelecionado },
            // o Prisma ignora campos undefined, então só muda o que foi enviado
            data: {
                nome: dados.nome,
                cpf: dados.cpf,
                data_nascimento: dados.data_nascimento ? new Date(dados.data_nascimento) : undefined,
                matricula: dados.matricula,
                n_registro_cnh: dados.n_registro_cnh,
                categoria: Array.isArray(dados.categoria) ? dados.categoria.join(",") : undefined,
                validade: novaValidade,
                situacao: situacaoCalculada,
                primeira_habilitacao: dados.primeira_habilitacao ? new Date(dados.primeira_habilitacao) : undefined,
                data_emissao: dados.data_emissao ? new Date(dados.data_emissao) : undefined,
                secretaria: dados.secretaria,
            },
            select: {
                id: true,
                nome: true,
                cpf: true,
                data_nascimento: true,
                matricula: true,
                n_registro_cnh: true,
                categoria: true,
                validade: true,
                situacao: true,
                primeira_habilitacao: true,
                data_emissao: true,
                secretaria: true,
            },
        });
    }

    async buscarPorMatricula(matricula: string) {
        
        const motorista = await this.prisma.motoristas.findFirst({
            where: { matricula: matricula.trim() },
            select: {
                matricula: true,
                nome: true,
            },
        });

        if (!motorista) {
            throw new NotFoundException('Motorista não encontrado.');
        }

        return motorista;
    }

    async listarDetalhesMotorista(usuarioAtual: number, usuarioSelecionado: number) {
        await this.veiculosService.validarUsuarioAtivo(usuarioAtual);

        const usuario = await this.prisma.motoristas.findUnique({
            where: { id: usuarioSelecionado },
        });

        if (!usuario) {
            throw new BadRequestException("Motorista não encontrado");
        }

        return await this.prisma.motoristas.findFirst({
            where: {
                id: usuarioSelecionado,
            },
            select: {
                id: true,
                nome: true,
                cpf: true,
                data_nascimento: true,
                matricula: true,
                n_registro_cnh: true,
                categoria: true,
                validade: true,
                situacao: true,
                primeira_habilitacao: true,
                data_emissao: true,
                secretaria: true,
            }
        });
    }
}