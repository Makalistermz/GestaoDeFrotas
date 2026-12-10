import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { VeiculosService } from '../veiculos/veiculos.service';
import VinculaUsuarioMotorista from './dto/vinculaUsuarioMotorista.dto';

@Injectable()
export class MotoristaService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly veiculosService: VeiculosService,
    ) {}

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

        if (usuario?.matricula === null && dados.matricula === null) {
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
}