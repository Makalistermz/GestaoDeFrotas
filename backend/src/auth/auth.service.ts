import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { LoginDto } from './dto/login.dto';
import { UsersService } from '../users/users.service';
import { PrismaService } from '../prisma/prisma.service';
import { EmailService } from '../email/email.service';
import { 
    Injectable,
    UnauthorizedException,
    BadRequestException,
    NotFoundException,
    ForbiddenException,
    ConflictException,
} from '@nestjs/common';
import { CadastrarUsuarioDto } from './dto/criarUsuario.dto';
import { AlterarUsuarioDto } from './dto/alterarUsuario.dto';
import { UAParser } from 'ua-parser-js';

// Interface para tipar o usuário recebido (ajuste conforme sua entidade/model)
export interface UsuarioAutenticado {
    id: number | string;
    email: string;
    tipo_usuario: string;
    senha?: string | null;
}

export interface LoginResponse {
    access_token: string;
}

@Injectable()
export class AuthService {
    constructor(
        private users: UsersService,
        private jwt: JwtService,
        private readonly prisma: PrismaService,
        private readonly emailService: EmailService
    ) {}

    async login(dto: LoginDto, ip: string, userAgent: string) {
        const user = await this.users.encontrarPorEmailOuMatricula(dto.login);

        const r =  new UAParser(userAgent).getResult();
        const navegador = `${r.browser.name ?? '?'}`
        const sistema = `${r.os.name ?? '?'}`

        const dataFormatada = new Date(Date.now() - 3 * 60 * 60 * 1000);

        // Garante que user.senha existe antes de comparar no bcrypt
        if (!user || !user.senha || !(await bcrypt.compare(dto.senha, user.senha))) {
            
            //resgistra o erro na pagina de login
            await this.prisma.logs.create({
                data: {
                    usuario_id: user?.id != null ? Number(user.id) : null,
                    email_matricula: dto.login,
                    dataHora: dataFormatada,
                    acao: 'login',
                    status: 'falha',
                    ip: ip,
                    navegador: navegador,
                    sistema: sistema,
                },
            });

            throw new UnauthorizedException('Credenciais inválidas');
        }

        return this.concluirLogin(user, ip, navegador, sistema);
    }

    async concluirLogin(
        user: UsuarioAutenticado, 
        ip: string, 
        navegador: string, 
        sistema: string,
    ): Promise<LoginResponse> {
        const payload = {
            sub: user.id,
            tipo: user.tipo_usuario,
        };

        const dataFormatada = new Date(Date.now() - 3 * 60 * 60 * 1000);

        await this.prisma.logs.create({
            data: {
                usuario_id: user?.id != null ? Number(user.id) : null,
                email_matricula: user.email,
                dataHora: dataFormatada,
                acao: 'login',
                status: 'sucesso',
                ip: ip,
                navegador: navegador,
                sistema: sistema
            },
        });

        return {
            access_token: await this.jwt.signAsync(payload),
        };
    }

    async cadastrarUsuario(dados: CadastrarUsuarioDto, usuarioLogado: number) {
        const senhaHash = await bcrypt.hash(
            dados.senha,
            12
        );

        const emailMinusculo = dados.email.trim().toLocaleLowerCase();

        const nome = dados.nome.trim()

        const temMaiuscula = /[A-Z]/.test(dados.senha);
        const temNumero = /[0-9]/.test(dados.senha);
        const temEspecial = /[^0-9A-Za-z\s]/.test(dados.senha);
        const temTamanhoMinimo = dados.senha.length >= 8;

        if (!temTamanhoMinimo) {
            throw new BadRequestException("A senha deve ter, no mínimo, 8 caracteres.");
        } else if (!temEspecial) {
            throw new BadRequestException("Adicione pelo menos um caractere especial");
        } else if (!temNumero) {
            throw new BadRequestException("Adicione pelo menos um número");
        } else if (!temMaiuscula) {
            throw new BadRequestException("Adicione pelo menos uma letra maiúscula");
        }

        const emailExistente = await this.prisma.pessoas.findFirst({
            where: {
                email: emailMinusculo
            },
        });

        const cpfExistente = await this.prisma.pessoas.findFirst({
            where: {
                cpf: dados.cpf
            },
        });

        const usuario = await this.prisma.pessoas.findFirst({
            where: {
                id: usuarioLogado,
            },
        });

        const matriculaExistente = dados.matricula 
         ? await this.prisma.pessoas.findFirst({
            where: {
                matricula: dados.matricula //caso exista matricula null no banco vai retornar que ja exite pessoa com a matricula 
            },
         })
         : null;

        if (emailExistente) {
            throw new BadRequestException("Já existe uma pessoa cadastrada com esse E-mail");
        };

        if (cpfExistente) {
            throw new BadRequestException("Já existe uma pessoa cadastrada com esse CPF");
        };

        if (matriculaExistente) {
            throw new BadRequestException("Já existe uma pessoa cadastrada com essa matricula");
        };

        if (usuario?.tipo_usuario !== "admin") {
            throw new ForbiddenException("Você não tem permissão para criar usuário!");
        }

        await this.prisma.pessoas.create({
            data: {
                nome: nome,
                cpf: dados.cpf,
                telefone: dados.telefone,
                matricula: dados.matricula,
                email: emailMinusculo,
                senha: senhaHash,
                tipo_usuario: dados.tipo_usuario,
            },
        });

        try {
            await this.emailService.enviarEmailDeCadastro(emailMinusculo, nome);
        } catch (error) {
            console.error('Falha ao enviar e-mail de cadastro', error);
        }
    };

    async listarPerfil(usuarioLogado: number) {
        const usuario = await this.prisma.pessoas.findUnique({
            where: {
                id: usuarioLogado,
            },
            select: {
                id: true,
                nome: true,
                telefone: true,
                email: true,
                matricula: true,
                tipo_usuario: true,
            },
        });

        if (!usuario) {
            throw new NotFoundException('Usuário não encontrado');
        }

        return usuario;
    };

    async listarUsuarios(usuarioLogado: number) {
        const usuarioAtual = await this.prisma.pessoas.findFirst({
            where: {
                id: usuarioLogado,
            },
            select: { 
                tipo_usuario: true, 
                ativo: true 
            },
        });

        if (!usuarioAtual || !usuarioAtual.ativo) {
            throw new UnauthorizedException('Usuário não autenticado ou inativo.');
        }

        if (usuarioAtual?.tipo_usuario !== "admin") {
            throw new ForbiddenException("Você não tem permissão de ver os usuários do sistema.");
        };

        return await this.prisma.pessoas.findMany({
            select: {
                id: true,
                nome: true,
                email: true,
                telefone: true,
                matricula: true,
                tipo_usuario: true,
                ativo: true,
            },
            orderBy: {
                nome: 'asc',
            },
        });
    }

    async contagemUsuarios(usuarioLogado: number) {
        const usuarioAtual = await this.prisma.pessoas.findFirst({
            where: {
                id: usuarioLogado,
            },
            select: { 
                tipo_usuario: true, 
                ativo: true 
            },
        });

        if (!usuarioAtual || !usuarioAtual.ativo) {
            throw new UnauthorizedException('Usuário não autenticado ou inativo.');
        }

        if (usuarioAtual?.tipo_usuario !== "admin") {
            throw new ForbiddenException("Você não tem permissão de ver os usuários do sistema.");
        };

        return this.prisma.pessoas.count();
    }

    async alterarUsuario(dados: AlterarUsuarioDto, usuarioAtual: number, usuarioAlterado: number) {
        const usuarioLogado = await this.prisma.pessoas.findFirst({
            where: {
                id: usuarioAtual,
            },
            select: {
                tipo_usuario: true,
                ativo: true
            }
        });

        const usuario = await this.prisma.pessoas.findFirst({
            where: {
                id: usuarioAlterado,
            },
            select: {
                ativo: true,
            }
        });

        if (!usuarioLogado || !usuarioLogado.ativo) {
            throw new UnauthorizedException('Usuário não autenticado ou inativo.');
        }

        if (usuarioLogado?.tipo_usuario !== "admin") {
            throw new ForbiddenException("Você não tem permissão para alterar o usuário");
        };

        if (!usuario) {
            throw new NotFoundException("Usuário não encontrado")
        }

        if (!usuario.ativo) {
            throw new ConflictException("Reative o usuário antes de alterar seus dados")
        }

        const usuarioComMesmoEmail = await this.prisma.pessoas.findFirst({
            where: {
                email: dados.email,
                id: { not: usuarioAlterado } //Ignora o próprio usuário que está sendo editado
            },
            select: {
                id: true,
            },
        });

        if (usuarioComMesmoEmail) {
            throw new ConflictException("Já existe outro usuário com este e-mail.");
        }

        return await this.prisma.pessoas.update({
            where: {
                id: usuarioAlterado
            },
            data: {
                nome: dados.nome,
                email: dados.email,
                telefone: dados.telefone,
                matricula: dados.matricula,
                tipo_usuario: dados.tipo_usuario
            },
        });
    }

    async alterarStatusUsuario(usuarioAlterado: number, usuarioAtual: number) {
        const usuarioLogado = await this.prisma.pessoas.findUnique({
            where: {
                id: usuarioAtual,
            },
            select: {
                tipo_usuario: true,
                ativo: true,
            },
        });

        const usuario = await this.prisma.pessoas.findUnique({
            where: {
                id: usuarioAlterado,
            },
            select: {
                id: true,
                ativo: true,
            },
        });

        if (!usuarioLogado || !usuarioLogado.ativo) {
            throw new UnauthorizedException('Usuário não autenticado ou inativo.');
        };

        if (usuarioLogado?.tipo_usuario !== "admin") {
            throw new ForbiddenException(
                "Você não tem permissão para alterar o status do usuário"
            );
        };

        if (!usuario) {
            throw new NotFoundException("Usuário não encontrado");
        };

        return await this.prisma.pessoas.update({
            where: {
                id: usuarioAlterado,
            },
            data: {
                matricula: null,
                tipo_usuario: "user",
                ativo: !usuario.ativo
            },
            select: {
                id: true,
                ativo: true,
            },
        });
    }

    async listarLogs(usuarioAtual: number) {
        const usuarioLogado = await this.prisma.pessoas.findUnique({
            where: {
                id: usuarioAtual
            },
            select: {
                ativo: true
            },
        });

        if (!usuarioLogado || !usuarioLogado.ativo) {
            throw new UnauthorizedException('Usuário não autenticado ou inativo.');
        };

        return await this.prisma.logs.findMany({
            select: {
                id: true,
                usuario_id: true,
                email_matricula: true,
                dataHora: true,
                acao: true,
                status: true,
                ip: true,
                navegador: true,
                sistema: true,
                pessoas: {
                    select: {
                        nome: true
                    },
                },
            },
            orderBy: {
                dataHora: "desc",
            },
        });
    };

    async listarUsuariocomum(usuarioAtual: number) {
        const usuarioLogado = await this.prisma.pessoas.findUnique({
            where: {
                id: usuarioAtual
            },
            select: {
                ativo: true
            },
        });

        if (!usuarioLogado || !usuarioLogado.ativo) {
            throw new UnauthorizedException('Usuário não autenticado ou inativo.');
        };

        return await this.prisma.pessoas.findMany({
            where: {
                tipo_usuario: "user",
                motorista: false
            },
            select: {
                id: true,
                nome: true,
                matricula: true,
                ativo: true,
                motorista: true,
            }
        });
    }
}
