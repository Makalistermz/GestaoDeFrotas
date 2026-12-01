import { useState, type SubmitEvent } from 'react';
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

export default function ModalCadastroUsuario({
    aberto = true,
    aoFechar = () => undefined,
}: ModalCadastroUsuarioProps) {
    const [feedBack, setFeedback] = useState({
        aberto: false,
        tipo: "erro" as "erro" | "sucesso",
        mensagem: ""
    });
    
    async function enviarFormulario(evento: SubmitEvent<HTMLFormElement>) {
        evento.preventDefault();

        const formulario = evento.currentTarget

        const dadosFormulario = new FormData(formulario);

        try {
            const resposta = await apiFetch("/auth/sing-up", {
                method: "POST",
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    nome: dadosFormulario.get("nome"),
                    cpf: dadosFormulario.get("cpf"),
                    telefone: dadosFormulario.get("telefone"),
                    email: dadosFormulario.get("email"),
                    matricula: dadosFormulario.get("matricula"),
                    senha: dadosFormulario.get("senha"),
                }),
            });

            const resultado = await resposta.json()

            if (!resposta.ok) {
                throw new Error(
                    resultado.message ||
                    resultado.error ||
                    "Não foi possivel cadastrar o usuário"
                );
            }

            formulario.reset();
            setFeedback({
                aberto: true,
                tipo: "sucesso",
                mensagem: "Usuário cadastrado com sucesso"
            });
        } catch (error) {
            setFeedback({
                aberto: true,
                tipo: "erro",
                mensagem: `${error}`
            });
        }
    }

    if (!aberto) return null;

    return (
        <div className="modal-cadastro-fundo display-flex" onClick={aoFechar}>
            <section
                className="modal-cadastro position-relative"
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

                <form className="modal-cadastro-form display-grid" onSubmit={enviarFormulario}>
                    <div className="modal-cadastro-campo">
                        <label className="display-block" htmlFor="novo-usuario-nome">Nome completo</label>
                        <div className="modal-cadastro-input position-relative">
                            <span className="modal-cadastro-icone position-absolute" aria-hidden="true">
                                <svg {...icone} width={18} height={18}>
                                    <circle cx="12" cy="8" r="4" />
                                    <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
                                </svg>
                            </span>
                            <input id="novo-usuario-nome" name="nome" type="text" placeholder="Nome do usuário" required />
                        </div>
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
                            <input id="novo-usuario-email" name="email" type="email" placeholder="nome@prefeitura.gov.br" required />
                        </div>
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
                                <input id="novo-usuario-cpf" name="cpf" type="number" placeholder="000.000.000-00" maxLength={11} />
                            </div>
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
                                <input id="novo-usuario-matrícula" name="matrícula" type="number" placeholder="Matrícula do usuário" />
                            </div>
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
                                <input id="novo-usuario-telefone" name="telefone" type="tel" placeholder="(00) 00000-0000" />
                            </div>
                        </div>

                        <div className="modal-cadastro-campo">
                            <label className="display-block" htmlFor="novo-usuario-perfil">Perfil de acesso</label>
                            <select id="novo-usuario-perfil" name="perfil" defaultValue="usuario">
                                <option value="usuario">Usuário</option>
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
                            <input id="novo-usuario-senha" name="senha" type="password" placeholder="Mínimo de 8 caracteres" minLength={8} required />
                        </div>
                    </div>

                    <p className="modal-cadastro-aviso">
                        O usuário receberá um E-mail para a troca da senha.
                    </p>

                    <footer className="modal-cadastro-acoes display-flex">
                        <button type="button" className="modal-cadastro-cancelar" onClick={aoFechar}>
                            Cancelar
                        </button>
                        <button type="submit" className="modal-cadastro-salvar display-flex">
                            <svg {...icone} width={18} height={18}>
                                <path d="M12 5v14M5 12h14" />
                            </svg>
                            Cadastrar usuário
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
