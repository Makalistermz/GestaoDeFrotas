import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { VeiculosService } from '../veiculos/veiculos.service';
import VinculaUsuarioMotorista from './dto/vinculaUsuarioMotorista.dto';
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

    async adicionarMotorista(
        usuarioAtual: number, 
        dados: VinculaUsuarioMotorista, 
        usuarioSelecionado: number
    ) {
        await this.veiculosService.validarUsuarioAtivo(usuarioAtual);

        const usuario = await this.prisma.pessoas.findUnique({
            where: {
                id: usuarioSelecionado,
            },
            select: {
                ativo: true,
                matricula: true,
            },
        });

        if (!usuario) {
            throw new BadRequestException("Usuário não encontrado");
        }

        if (usuario?.ativo === false) {
            throw new BadRequestException("Não é possivel vincular usuário desativado como motorista.");
        };

        if (!usuario.matricula && !dados.matricula) {
            throw new BadRequestException("Adicione a matricula do usuário");
        };

        const categoria_da_cnh_string = Array.isArray(dados.categoria_da_cnh) 
        ? dados.categoria_da_cnh.join(",")
        : dados.categoria_da_cnh;

        return await this.prisma.pessoas.update({
            where: {
                id: usuarioSelecionado,
            },
            data: {
                motorista: true,
                matricula: dados.matricula,
                categoria_da_cnh: categoria_da_cnh_string,
                validade_cnh: new Date(dados.validade_cnh),
                numero_cnh: dados.numero_cnh,
            },
            select: {
                id: true,
                nome: true,
                matricula: true,
                motorista: true,
                categoria_da_cnh: true,
                validade_cnh: true,
                numero_cnh: true,
            }
        });
    };

    async removerComoMotorista(
        usuarioAtual: number, 
        usuarioSelecionado: number
    ) {
        await this.veiculosService.validarUsuarioAtivo(usuarioAtual);

        const usuario = await this.prisma.pessoas.findUnique({
            where: {
                id: usuarioSelecionado,
            },
            select: {
                ativo: true,
                matricula: true,
                motorista: true,
            },
        });

        if (!usuario) {
            throw new BadRequestException("Usuário não encontrado");
        }

        if (usuario?.ativo === false) {
            throw new BadRequestException("Não é possivel desvincular usuário desativado como motorista.");
        };

        if (usuario.motorista === false) {
            throw new BadRequestException(
                "Não é possivel desvincular um usuário que não é motorista"
            )
        }

        return await this.prisma.pessoas.update({
            where: {
                id: usuarioSelecionado,
            },
            data: {
                motorista: false,
                categoria_da_cnh: null,
                validade_cnh: null,
                numero_cnh: null,
            },
            select: {
                id: true,
                nome: true,
            },
        });
    };

    async atualizarMotorista(
        usuarioAtual: number,
        dados: AtualizarMotoristaDto,
        usuarioSelecionado: number
    ) {
        await this.veiculosService.validarUsuarioAtivo(usuarioAtual);

        const { categoria_da_cnh, validade_cnh, numero_cnh } = dados;

        if (!categoria_da_cnh && !validade_cnh && !numero_cnh) {
            throw new BadRequestException("Informe ao menos um campo para atualizar.");
        }

        const usuario = await this.prisma.pessoas.findUnique({
            where: { id: usuarioSelecionado },
            select: { ativo: true, motorista: true },
        });

        if (!usuario) {
            throw new BadRequestException("Usuário não encontrado");
        }

        if (!usuario.ativo) {
            throw new BadRequestException("Não é possível atualizar um usuário desativado.");
        }

        if (!usuario.motorista) {
            throw new BadRequestException("Este usuário não é motorista.");
        }

        return this.prisma.pessoas.update({
            where: { id: usuarioSelecionado },
            // o Prisma ignora campos undefined, então só muda o que foi enviado
            data: {
                categoria_da_cnh: categoria_da_cnh?.join(","),
                validade_cnh: validade_cnh ? new Date(validade_cnh) : undefined,
                numero_cnh,
            },
            select: {
                id: true,
                nome: true,
                matricula: true,
                categoria_da_cnh: true,
                validade_cnh: true,
                numero_cnh: true,
            },
        });
    }

    async listarDetalhesMotorista(usuarioAtual: number, usuarioSelecionado: number) {
        await this.veiculosService.validarUsuarioAtivo(usuarioAtual);

        const usuario = await this.prisma.pessoas.findUnique({
            where: { id: usuarioSelecionado },
            select: { ativo: true, motorista: true },
        });

        if (!usuario) {
            throw new BadRequestException("Usuário não encontrado");
        }

        if (!usuario.ativo) {
            throw new BadRequestException("Não é possível ver detalhes de um usuário desativado.");
        }

        if (!usuario.motorista) {
            throw new BadRequestException("Este usuário não é motorista.");
        }

        return await this.prisma.pessoas.findFirst({
            where: {
                id: usuarioSelecionado,
                motorista: true,
            },
            select: {
                id: true,
                nome: true,
                matricula: true,
                categoria_da_cnh: true,
                validade_cnh: true,
                numero_cnh: true,
            },
        });
    }
}