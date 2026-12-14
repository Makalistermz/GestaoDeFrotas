import { useEffect, useState } from "react";
import "../css/usuarios.css";
import ModalCadastroUsuario from "../components/modalCadastroUsuario";
import Paginacao from "../components/paginacao";
import { apiFetch } from "../service/api";
import type { SubmitEvent } from "react";
import ModalFeedback from "../components/modalFeedback";

const icone = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    viewBox: '0 0 24 24',
    'aria-hidden': true,
};

type Perfil = "user" | "admin";
type FiltroPerfil = "todos" | Perfil;
type FiltroStatus = "todos" | "ativos" | "inativos";

interface Usuario {
    id: number;
    nome: string;
    email: string;
    telefone: string;
    matricula: string;
    tipo_usuario: Perfil;
    ativo: boolean;
}

// Remove acentos para a busca encontrar "tres" em "Três"
const normalizar = (texto: string) =>
    texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const formatarTelefone = (telefone: string) => {
    const numeros = telefone.replace(/\D/g, "");

    if (numeros.length === 11) {
        return numeros.replace(/^(\d{2})(\d{5})(\d{4})$/, "($1) $2-$3");
    }

    if (numeros.length === 10) {
        return numeros.replace(/^(\d{2})(\d{4})(\d{4})$/, "($1) $2-$3");
    }

    return telefone;
};

export default function Usuarios() {
    const [usuarios, setUsuarios] = useState<Usuario[]>([]);
    const [busca, setBusca] = useState("");
    const [modalCadastroAberto, setModalCadastroAberto] = useState(false);
    const [filtroPerfil, setFiltroPerfil] = useState<FiltroPerfil>("todos");
    const [filtroStatus, setFiltroStatus] = useState<FiltroStatus>("todos");
    const [pagina, setPagina] = useState(1);
    const [porPagina, setPorPagina] = useState(10);
    const [modalEdicaoAberto, setModalEdicaoAberto] = useState(false);
    const [usuarioSelecionado, setUsuarioSelecionado] = useState<Usuario | null>(null);
    const [feedBack, setFeedback] = useState({
        aberto: false,
        tipo: "erro" as "erro" | "sucesso",
        mensagem: ""
    });

    const termo = normalizar(busca.trim());
    const filtrados = usuarios.filter((u) => {
        const bateBusca = normalizar(`${u.nome} ${u.email} ${u.tipo_usuario}`).includes(termo);
        const batePerfil = filtroPerfil === "todos" || u.tipo_usuario === filtroPerfil;
        const bateStatus = filtroStatus === "todos" || u.ativo === (filtroStatus === "ativos");

        return bateBusca && batePerfil && bateStatus;
    });

    const totalPaginas = Math.max(1, Math.ceil(filtrados.length / porPagina));
    // Evita ficar numa página que deixou de existir
    const paginaAtual = Math.min(pagina, totalPaginas);
    const inicio = (paginaAtual - 1) * porPagina;
    const paginados = filtrados.slice(inicio, inicio + porPagina);

    useEffect(() => {
        async function listarUsuarios() {
            try {
                const resposta = await apiFetch("/auth/list-users");

                const resultado = await resposta.json();

                if (!resposta.ok) {
                    throw new Error(
                        resultado.message ||
                        resultado.error ||
                        "Não foi possivel listar os usuários do sistema"
                    );
                };

                setUsuarios(resultado);

            } catch (error) {
                console.error(`${error}`);
            };
        };

        listarUsuarios()
    }, []);

    function criarUsuario() {
        setModalCadastroAberto(true);
    }

    function editarUsuario(usuario: Usuario) {
        setUsuarioSelecionado(usuario);
        setModalEdicaoAberto(true);
    }

    async function alternarStatus(usuario: Usuario) {
        try {
            const resposta = await apiFetch(`/auth/${usuario.id}/modify-user-status`, {
                method: "PATCH",
            });

            const resultado = await resposta.json();

            if (!resposta.ok) {
                throw new Error(
                    resultado.message ||
                    resultado.error ||
                    "Não foi possível alterar o status do usuário"
                );
            }

            setUsuarios((lista) =>
                lista.map((u) =>
                    u.id === usuario.id ? { ...u, ativo: resultado.ativo } : u
                )
            );

            setFeedback({
                aberto: true,
                tipo: "sucesso",
                mensagem: `Usuário ${resultado.ativo ? "ativado" : "desativado"} com sucesso`,
            });
        } catch (error) {
            setFeedback({
                aberto: true,
                tipo: "erro",
                mensagem: error instanceof Error ? error.message : "Erro inesperado",
            });
        }
    }

    async function salvarEdicao(evento: SubmitEvent<HTMLFormElement>) {
        evento.preventDefault()
        if (!usuarioSelecionado) return

        const campos = new FormData(evento.currentTarget)

        const dados = {
            nome: String(campos.get('nome')).trim(),
            email: String(campos.get('email')).trim(),
            telefone: String(campos.get('telefone')).replace(/\D/g, ''),
            matricula: String(campos.get('matricula')).trim() || null,
            tipo_usuario: String(campos.get('tipo_usuario')),
        }

        try {
            const resposta = await apiFetch(`/auth/${usuarioSelecionado.id}/modify-user`, {
                method: "PATCH",
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(dados),
            });

            const resultado = await resposta.json();

            if (!resposta.ok) {
                throw new Error(
                    resultado.message ||
                    resultado.error ||
                    "Não foi possivel editar o usuário"
                );
            }

            setFeedback({
                aberto: true,
                tipo: "sucesso",
                mensagem: "Usuário alterado com sucesso"
            });

        } catch (error) {
            setFeedback({
                aberto: true,
                tipo: "erro",
                mensagem: error instanceof Error ? error.message : "Erro inesperado",
            });
        }
    }

    return (
        <div className="usuarios cs-fade-in">
            <header className="usuarios-header">
                <div>
                    <h1>Usuários</h1>
                    <p>Cadastre e gerencie os usuários do sistema</p>
                </div>
                <div>
                    <button type="button" className="usuarios-criar btn-cs-primaria-grad" onClick={criarUsuario}>
                        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                            <path d="M8 2v12M2 8h12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                        </svg>
                        Criar usuário
                    </button>
                </div>
            </header>

            <main className="usuarios-card">
                <div className="usuarios-toolbar">
                    <input
                        type="search"
                        className="usuarios-busca"
                        placeholder="Buscar por nome ou e-mail"
                        aria-label="Buscar usuários"
                        value={busca}
                        onChange={(e) => {
                            setBusca(e.target.value);
                            setPagina(1);
                        }}
                    />

                    <select
                        className="usuarios-filtro"
                        aria-label="Filtrar por perfil"
                        value={filtroPerfil}
                        onChange={(e) => {
                            setFiltroPerfil(e.target.value as FiltroPerfil);
                            setPagina(1);
                        }}
                    >
                        <option value="todos">Perfil: Todos</option>
                        <option value="admin">Administrador</option>
                        <option value="user">Usuário</option>
                    </select>

                    <select
                        className="usuarios-filtro"
                        aria-label="Filtrar por status"
                        value={filtroStatus}
                        onChange={(e) => {
                            setFiltroStatus(e.target.value as FiltroStatus);
                            setPagina(1);
                        }}
                    >
                        <option value="todos">Status: Todos</option>
                        <option value="ativos">Ativos</option>
                        <option value="inativos">Inativos</option>
                    </select>
                </div>

                <table className="usuarios-tabela">
                    <thead>
                        <tr>
                            <th scope="col">Nome</th>
                            <th scope="col">E-mail</th>
                            <th scope="col">Telefone</th>
                            <th scope="col">Matrícula</th>
                            <th scope="col">Perfil</th>
                            <th scope="col">Status</th>
                            <th scope="col" className="usuarios-col-acoes">Ações</th>
                        </tr>
                    </thead>

                    <tbody>
                        {paginados.map((usuario) => (
                            <tr key={usuario.id}>
                                <td data-label="Nome" className="usuarios-nome">{usuario.nome}</td>
                                <td data-label="E-mail">{usuario.email}</td>
                                <td data-label="Telefone">{formatarTelefone(usuario.telefone)}</td>
                                <td data-label="Matrícula">{usuario.matricula === null 
                                    ? "Usuário sem matrícula"
                                    : usuario.matricula
                                }</td>
                                <td data-label="Perfil">{usuario.tipo_usuario === "admin" 
                                    ? "Administrador"
                                    : "Usuário"
                                }</td>
                                <td data-label="Status">
                                    <span className={`cs-status ${usuario.ativo ? "sucesso" : "neutro"}`}>
                                        {usuario.ativo ? "Ativo" : "Inativo"}
                                    </span>
                                </td>
                                <td data-label="Ações" className="usuarios-col-acoes">
                                    <div className="usuarios-acoes">
                                        <button
                                            type="button"
                                            onClick={() => editarUsuario(usuario)}
                                            aria-label={`Editar ${usuario.nome}`}
                                        >
                                            Editar
                                        </button>
                                        <button
                                            type="button"
                                            className={usuario.ativo ? "perigo" : ""}
                                            onClick={() => alternarStatus(usuario)}
                                            aria-label={`${usuario.ativo ? "Desativar" : "Ativar"} ${usuario.nome}`}
                                        >
                                            {usuario.ativo ? "Desativar" : "Ativar"}
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}

                        {filtrados.length === 0 && (
                            <tr>
                                <td colSpan={7} className="usuarios-vazio">
                                    Nenhum usuário encontrado.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>

                {modalEdicaoAberto && usuarioSelecionado && (
                    <div
                        className="editar-overlay"
                        onMouseDown={(e) => {
                            if (e.target === e.currentTarget) setModalEdicaoAberto(false)
                        }}
                        onKeyDown={(e) => {
                            if (e.key === 'Escape') setModalEdicaoAberto(false)
                        }}
                    >
                        <div
                            className="editar-painel"
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="editar-titulo"
                            tabIndex={-1}
                        >
                            <header className="editar-header">
                                <div>
                                    <strong id="editar-titulo" className="cs-titulo">Editar usuário</strong>
                                    <span>{usuarioSelecionado.nome}</span>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => setModalEdicaoAberto(false)}
                                    aria-label="Fechar"
                                >
                                    <svg {...icone} width={20} height={20}>
                                        <path d="M18 6 6 18M6 6l12 12" />
                                    </svg>
                                </button>
                            </header>

                            <form
                                key={usuarioSelecionado.id}
                                className="editar-form"
                                onSubmit={salvarEdicao}
                            >
                                <div className="editar-conteudo">
                                    <div className="editar-campo">
                                        <label htmlFor="editar-nome">Nome completo</label>
                                        <input
                                            id="editar-nome"
                                            name="nome"
                                            type="text"
                                            defaultValue={usuarioSelecionado.nome}
                                            required
                                            autoFocus
                                        />
                                    </div>

                                    <div className="editar-campo">
                                        <label htmlFor="editar-email">E-mail</label>
                                        <input
                                            id="editar-email"
                                            name="email"
                                            type="email"
                                            defaultValue={usuarioSelecionado.email}
                                            required
                                        />
                                    </div>

                                    <div className="editar-campos-linha">
                                        <div className="editar-campo">
                                            <label htmlFor="editar-telefone">Telefone</label>
                                            <input
                                                id="editar-telefone"
                                                name="telefone"
                                                type="tel"
                                                defaultValue={formatarTelefone(usuarioSelecionado.telefone)}
                                            />
                                        </div>

                                        <div className="editar-campo">
                                            <label htmlFor="editar-matricula">Matrícula</label>
                                            <input
                                                id="editar-matricula"
                                                name="matricula"
                                                type="text"
                                                placeholder="Sem matrícula"
                                                defaultValue={usuarioSelecionado.matricula ?? ''}
                                            />
                                        </div>
                                    </div>

                                    <div className="editar-campo">
                                        <label htmlFor="editar-perfil">Perfil</label>
                                        <select
                                            id="editar-perfil"
                                            name="tipo_usuario"
                                            defaultValue={usuarioSelecionado.tipo_usuario}
                                        >
                                            <option value="user">Usuário</option>
                                            <option value="admin">Administrador</option>
                                        </select>
                                    </div>
                                </div>

                                <footer className="editar-footer">
                                    <button type="button" className="btn-cs-contorno" onClick={() => setModalEdicaoAberto(false)}>
                                        Cancelar
                                    </button>
                                    <button type="submit" className="btn-cs-primaria-grad">Salvar alterações</button>
                                </footer>
                            </form>
                        </div>
                    </div>
                )}

                <Paginacao
                    paginaAtual={paginaAtual}
                    totalPaginas={totalPaginas}
                    totalItens={filtrados.length}
                    porPagina={porPagina}
                    aoMudarPagina={setPagina}
                    aoMudarPorPagina={(quantidade) => {
                        setPorPagina(quantidade);
                        setPagina(1);
                    }}
                    nomeSingular="usuário"
                    nomePlural="usuários"
                />
            </main>

            <ModalCadastroUsuario
                aberto={modalCadastroAberto}
                aoFechar={() => setModalCadastroAberto(false)}
            />

            <ModalFeedback
                aberto={feedBack.aberto}
                tipo={feedBack.tipo}
                mensagem={feedBack.mensagem}
                aoFechar={() => {
                    setFeedback((estadoAtual) => ({
                        ...estadoAtual,
                        aberto: false
                    }));
                }}
            />

        </div>
    );
}