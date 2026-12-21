import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { VeiculosService } from '../veiculos/veiculos.service';
import CriarMotorista from './dto/criarMotoristas.dto';
import AtualizarMotoristaDto from './dto/atualizarMotorista.dto';

@Injectable()
export class MotoristaService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly veiculosService: VeiculosService,
    ) {}

    async listarMotoristas(usuarioAtual: number) {
        await this.veiculosService.validarUsuarioAtivo(usuarioAtual);

        return this.prisma.motoristas.findMany({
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
            }
        });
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

        return await this.prisma.motoristas.create({
            data: {
                nome: dados.nome,
                cpf: dados.cpf,
                data_nascimento: new Date(dados.data_nascimento),
                matricula: dados.matricula,
                n_registro_cnh: dados.n_registro_cnh,
                categoria: categoria_da_cnh_string,
                validade: new Date(dados.validade),
                situacao: dados.situacao,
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
                validade: dados.validade ? new Date(dados.validade) : undefined,
                situacao: dados.situacao,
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

    async buscarPorMatricula(usuarioAtual: number, matricula: string) {
        await this.veiculosService.validarUsuarioAtivo(usuarioAtual);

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