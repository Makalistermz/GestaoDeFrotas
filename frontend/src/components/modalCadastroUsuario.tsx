import { useRef, useState, type ChangeEvent, type FocusEvent, type SubmitEvent } from 'react';
import './css/modalCadastroUsuario.css';
import ModalFeedback from './modalFeedback';
import { apiFetch } from '../service/api';

type ModalCadastroUsuarioProps = {
    aberto?: boolean;
    aoFechar?: () => void;
};

const icone = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    viewBox: '0 0 24 24',
    'aria-hidden': true,
};

type CampoFormulario = 'nome' | 'email' | 'cpf' | 'matricula' | 'telefone' | 'senha';

type DadosFormulario = Record<CampoFormulario, string>;

const dadosIniciais: DadosFormulario = {
    nome: '',
    email: '',
    cpf: '',
    matricula: '',
    telefone: '',
    senha: '',
};

const mascararCpf = (valor: string) => {
    const numeros = valor.replace(/\D/g, '').slice(0, 11);
    return numeros
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
};

const mascararTelefone = (valor: string) => {
    const numeros = valor.replace(/\D/g, '').slice(0, 11);

    if (numeros.length <= 10) {
        return numeros
            .replace(/^(\d{2})(\d)/, '($1) $2')
            .replace(/(\d{4})(\d)/, '$1-$2');
    }

    return numeros
        .replace(/^(\d{2})(\d)/, '($1) $2')
        .replace(/(\d{5})(\d)/, '$1-$2');
};

const validarCampo = (campo: CampoFormulario, valor: string) => {
    const valorLimpo = valor.trim();

    switch (campo) {
        case 'nome':
            return valorLimpo.length >= 3 ? '' : 'Informe o nome completo do usuário.';
        case 'email':
            return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valorLimpo) ? '' : 'Informe um e-mail válido.';
        case 'cpf':
            return valorLimpo ? '' : 'Informe o CPF do usuário.';
        case 'matricula':
            return !valor || /^\d{1,20}$/.test(valor) ? '' : 'A matrícula deve conter até 20 números.';
        case 'telefone': {
            const quantidadeNumeros = valor.replace(/\D/g, '').length;
            return quantidadeNumeros === 10 || quantidadeNumeros === 11
                ? ''
                : 'Informe um telefone com DDD válido.';
        }
        case 'senha':
            return valor.length >= 8 ? '' : 'A senha deve ter ao menos 8 caracteres.';
    }
};

export default function ModalCadastroUsuario({
    aberto = true,
    aoFechar = () => undefined,
}: ModalCadastroUsuarioProps) {
    const [dados, setDados] = useState<DadosFormulario>(dadosIniciais);
    const [erros, setErros] = useState<Partial<Record<CampoFormulario, string>>>({});
    const [enviando, setEnviando] = useState(false);
    const enviandoRef = useRef(false);
    const [feedBack, setFeedback] = useState({
        aberto: false,
        tipo: "erro" as "erro" | "sucesso",
        mensagem: ""
    });

    function atualizarCampo(campo: CampoFormulario, valor: string) {
        const valorFormatado = campo === 'cpf'
            ? mascararCpf(valor)
            : campo === 'telefone'
                ? mascararTelefone(valor)
                : campo === 'matricula'
                    ? valor.replace(/\D/g, '').slice(0, 20)
                    : valor;

        setDados((estadoAtual) => ({ ...estadoAtual, [campo]: valorFormatado }));

        if (erros[campo]) {
            setErros((estadoAtual) => ({
                ...estadoAtual,
                [campo]: validarCampo(campo, valorFormatado),
            }));
        }
    }

    function aoAlterarCampo(evento: ChangeEvent<HTMLInputElement>) {
        atualizarCampo(evento.target.name as CampoFormulario, evento.target.value);
    }

    function aoSairDoCampo(evento: FocusEvent<HTMLInputElement>) {
        const campo = evento.target.name as CampoFormulario;
        setErros((estadoAtual) => ({
            ...estadoAtual,
            [campo]: validarCampo(campo, dados[campo]),
        }));
    }
    
    async function enviarFormulario(evento: SubmitEvent<HTMLFormElement>) {
        evento.preventDefault();

        if (enviandoRef.current) return;

        const perfil = new FormData(evento.currentTarget).get('perfil');

        const novosErros = Object.fromEntries(
            (Object.keys(dados) as CampoFormulario[])
                .map((campo) => [campo, validarCampo(campo, dados[campo])])
                .filter(([, erro]) => erro)
        ) as Partial<Record<CampoFormulario, string>>;

        setErros(novosErros);
        if (Object.keys(novosErros).length > 0) return;

        enviandoRef.current = true;
        setEnviando(true);

        try {
            const resposta = await apiFetch("/auth/sing-up", {
                method: "POST",
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    nome: dados.nome.trim(),
                    cpf: dados.cpf.replace(/\D/g, ''),
                    telefone: dados.telefone.replace(/\D/g, ''),
                    email: dados.email.trim(),
                    matricula: dados.matricula ? Number(dados.matricula) : undefined,
                    senha: dados.senha,
                    tipo_usuario: perfil,
                }),
            });

            const conteudoResposta = await resposta.text();
            const resultado = conteudoResposta ? JSON.parse(conteudoResposta) : {};

            if (!resposta.ok) {
                throw new Error(
                    resultado.message ||
                    resultado.error ||
                    "Não foi possivel cadastrar o usuário"
                );
            }

            setDados(dadosIniciais);
            setErros({});
            setFeedback({
                aberto: true,
                tipo: "sucesso",
                mensagem: "Usuário cadastrado com sucesso"
            });
        } catch (error) {
            setFeedback({
                aberto: true,
                tipo: "erro",
                mensagem: error instanceof Error ? error.message : "Não foi possível cadastrar o usuário",
            });
        } finally {
            enviandoRef.current = false;
            setEnviando(false);
        }
    }

    if (!aberto) return null;

    return (
        <div className="modal-cadastro-fundo display-flex" onClick={aoFechar}>
            <section
                className="modal-cadastro position-relative cs-fade-in"
                role="dialog"
                aria-modal="true"
                aria-labelledby="modal-cadastro-titulo"
                aria-describedby="modal-cadastro-descricao"
                onClick={(evento) => evento.stopPropagation()}
            >
                <header className="modal-cadastro-cabecalho display-flex">
                    <div>
                        <span className="modal-cadastro-sobrancelha">Administração</span>
                        <h2 id="modal-cadastro-titulo">Cadastrar usuário</h2>
                        <p id="modal-cadastro-descricao">
                            Crie um acesso para um novo usuário do sistema.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="modal-cadastro-fechar display-grid"
                        onClick={aoFechar}
                        aria-label="Fechar cadastro de usuário"
                    >
                        <svg {...icone} width={20} height={20}>
                            <path d="M18 6 6 18M6 6l12 12" />
                        </svg>
                    </button>
                </header>

                <form className="modal-cadastro-form display-grid" onSubmit={enviarFormulario} noValidate>
                    <div className="modal-cadastro-campo">
                        <label className="display-block" htmlFor="novo-usuario-nome">Nome completo</label>
                        <div className="modal-cadastro-input position-relative">
                            <span className="modal-cadastro-icone position-absolute" aria-hidden="true">
                                <svg {...icone} width={18} height={18}>
                                    <circle cx="12" cy="8" r="4" />
                                    <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
                                </svg>
                            </span>
                            <input id="novo-usuario-nome" name="nome" type="text" placeholder="Nome do usuário" value={dados.nome} onChange={aoAlterarCampo} onBlur={aoSairDoCampo} aria-invalid={Boolean(erros.nome)} aria-describedby={erros.nome ? 'erro-nome' : undefined} required />
                        </div>
                        {erros.nome && <p id="erro-nome" className="modal-cadastro-erro">{erros.nome}</p>}
                    </div>

                    <div className="modal-cadastro-campo">
                        <label className="display-block" htmlFor="novo-usuario-email">E-mail institucional</label>
                        <div className="modal-cadastro-input position-relative">
                            <span className="modal-cadastro-icone position-absolute" aria-hidden="true">
                                <svg {...icone} width={18} height={18}>
                                    <rect x="3" y="5" width="18" height="14" rx="2" />
                                    <path d="m3 7 9 6 9-6" />
                                </svg>
                            </span>
                            <input id="novo-usuario-email" name="email" type="email" placeholder="nome@prefeitura.gov.br" value={dados.email} onChange={aoAlterarCampo} onBlur={aoSairDoCampo} aria-invalid={Boolean(erros.email)} aria-describedby={erros.email ? 'erro-email' : undefined} required />
                        </div>
                        {erros.email && <p id="erro-email" className="modal-cadastro-erro">{erros.email}</p>}
                    </div>

                    <div className="modal-cadastro-campos-duplos display-grid">
                        <div className="modal-cadastro-campo">
                            <label className='display-block' htmlFor="novo-usuario-cpf">CPF</label>
                            <div className="modal-cadastro-input position-relative">
                                <span className="modal-cadastro-icone position-absolute" aria-hidden="true">
                                    <svg {...icone} width={18} height={18}>
                                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
                                        <path d="M14 2v6h6" />
                                        <circle cx="9" cy="13" r="1.5" />
                                        <path d="M6.8 18a2.5 2.5 0 0 1 4.4 0M14 13h3M14 17h3" />
                                    </svg>
                                </span>
                                <input id="novo-usuario-cpf" name="cpf" type="text" inputMode="numeric" placeholder="000.000.000-00" value={dados.cpf} onChange={aoAlterarCampo} onBlur={aoSairDoCampo} aria-invalid={Boolean(erros.cpf)} aria-describedby={erros.cpf ? 'erro-cpf' : undefined} required />
                            </div>
                            {erros.cpf && <p id="erro-cpf" className="modal-cadastro-erro">{erros.cpf}</p>}
                        </div>

                        <div className="modal-cadastro-campo">
                            <label className='display-block' htmlFor="novo-usuario-matrícula">Matrícula</label>
                            <div className="modal-cadastro-input position-relative">
                                <span className="modal-cadastro-icone position-absolute" aria-hidden="true">
                                    <svg {...icone} width={18} height={18}>
                                        <rect x="3" y="4" width="18" height="16" rx="2" />
                                        <path d="M8 2v4M16 2v4M5 8h14M7 12h10M7 16h6" />
                                    </svg>
                                </span>
                                <input id="novo-usuario-matrícula" name="matricula" type="text" inputMode="numeric" placeholder="Matrícula do usuário" value={dados.matricula} onChange={aoAlterarCampo} onBlur={aoSairDoCampo} aria-invalid={Boolean(erros.matricula)} aria-describedby={erros.matricula ? 'erro-matricula' : undefined} />
                            </div>
                            {erros.matricula && <p id="erro-matricula" className="modal-cadastro-erro">{erros.matricula}</p>}
                        </div>
                    </div>

                    <div className="modal-cadastro-campos-duplos display-grid">
                        <div className="modal-cadastro-campo">
                            <label className="display-block" htmlFor="novo-usuario-telefone">Telefone</label>
                            <div className="modal-cadastro-input position-relative">
                                <span className="modal-cadastro-icone position-absolute" aria-hidden="true">
                                    <svg {...icone} width={18} height={18}>
                                        <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .3 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.4 1.8.6 2.8.7a2 2 0 0 1 1.8 2.1Z" />
                                    </svg>
                                </span>
                                <input id="novo-usuario-telefone" name="telefone" type="tel" inputMode="numeric" placeholder="(00) 00000-0000" value={dados.telefone} onChange={aoAlterarCampo} onBlur={aoSairDoCampo} aria-invalid={Boolean(erros.telefone)} aria-describedby={erros.telefone ? 'erro-telefone' : undefined} required />
                            </div>
                            {erros.telefone && <p id="erro-telefone" className="modal-cadastro-erro">{erros.telefone}</p>}
                        </div>

                        <div className="modal-cadastro-campo">
                            <label className="display-block" htmlFor="novo-usuario-perfil">Perfil de acesso</label>
                            <select id="novo-usuario-perfil" name="perfil" defaultValue="user">
                                <option value="user">Usuário</option>
                                <option value="admin">Administrador</option>
                            </select>
                        </div>
                    </div>

                    <div className="modal-cadastro-campo">
                        <label className="display-block" htmlFor="novo-usuario-senha">Senha provisória</label>
                        <div className="modal-cadastro-input position-relative">
                            <span className="modal-cadastro-icone position-absolute" aria-hidden="true">
                                <svg {...icone} width={18} height={18}>
                                    <rect x="4" y="10" width="16" height="11" rx="2" />
                                    <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                                </svg>
                            </span>
                            <input id="novo-usuario-senha" name="senha" type="password" placeholder="Mínimo de 8 caracteres" value={dados.senha} onChange={aoAlterarCampo} onBlur={aoSairDoCampo} aria-invalid={Boolean(erros.senha)} aria-describedby={erros.senha ? 'erro-senha' : undefined} minLength={8} required />
                        </div>
                        {erros.senha && <p id="erro-senha" className="modal-cadastro-erro">{erros.senha}</p>}
                    </div>

                    <p className="modal-cadastro-aviso">
                        O usuário receberá um E-mail para a troca da senha.
                    </p>

                    <footer className="modal-cadastro-acoes display-flex">
                        <button type="button" className="modal-cadastro-cancelar btn-cs-contorno" onClick={aoFechar}>
                            Cancelar
                        </button>
                        <button 
                            type="submit" 
                            className="modal-cadastro-salvar display-flex btn-cs-primaria-grad" 
                            disabled={enviando}
                        >
                            <svg {...icone} width={18} height={18}>
                                <path d="M12 5v14M5 12h14" />
                            </svg>
                            {enviando ? 'Cadastrando...' : 'Cadastrar usuário'}
                        </button>
                    </footer>
                </form>
            </section>
            <ModalFeedback
                aberto={feedBack.aberto}
                tipo={feedBack.tipo}
                mensagem={feedBack.mensagem}
                aoFechar={() => {
                    setFeedback((estadoAtual) => ({
                        ...estadoAtual,
                        aberto: false
                    }))
                }}
            />
        </div>
    );
}
