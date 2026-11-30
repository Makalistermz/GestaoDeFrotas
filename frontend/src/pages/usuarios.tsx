import { useState } from "react";
import "../css/usuarios.css";
import ModalCadastroUsuario from "../components/modalCadastroUsuario";

type Perfil = "Administrador" | "Gestor" | "Motorista";

interface Usuario {
    id: number;
    nome: string;
    email: string;
    perfil: Perfil;
    ativo: boolean;
}

// Dados de exemplo: substitua pela resposta da sua API
const USUARIOS_EXEMPLO: Usuario[] = [
    { id: 1, nome: "Usuário Exemplo Um", email: "usuario1@exemplo.com", perfil: "Administrador", ativo: true },
    { id: 2, nome: "Usuário Exemplo Dois", email: "usuario2@exemplo.com", perfil: "Gestor", ativo: true },
    { id: 3, nome: "Usuário Exemplo Três", email: "usuario3@exemplo.com", perfil: "Motorista", ativo: false },
];

// Remove acentos para a busca encontrar "tres" em "Três"
const normalizar = (texto: string) =>
    texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export default function Usuarios() {
    const [usuarios, setUsuarios] = useState<Usuario[]>(USUARIOS_EXEMPLO);
    const [busca, setBusca] = useState("");
    const [modalCadastroAberto, setModalCadastroAberto] = useState(false);

    const termo = normalizar(busca.trim());
    const filtrados = usuarios.filter((u) =>
        normalizar(`${u.nome} ${u.email} ${u.perfil}`).includes(termo)
    );

    function criarUsuario() {
        setModalCadastroAberto(true);
    }

    function editarUsuario(usuario: Usuario) {
        // TODO: abrir a edição deste usuário
        console.log("Editar", usuario.id);
    }

    function alternarStatus(id: number) {
        // TODO: salvar a alteração na API
        setUsuarios((lista) =>
            lista.map((u) => (u.id === id ? { ...u, ativo: !u.ativo } : u))
        );
    }

    return (
        <div className="usuarios">
            <header className="usuarios-header">
                <div>
                    <h1>Usuários</h1>
                    <p>Cadastre e gerencie os usuários do sistema</p>
                </div>
                <div>
                    <button type="button" className="usuarios-criar" onClick={criarUsuario}>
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
                        placeholder="Buscar por nome, e-mail ou perfil"
                        aria-label="Buscar usuários"
                        value={busca}
                        onChange={(e) => setBusca(e.target.value)}
                    />
                </div>

                <table className="usuarios-tabela">
                    <thead>
                        <tr>
                            <th scope="col">Nome</th>
                            <th scope="col">E-mail</th>
                            <th scope="col">Perfil</th>
                            <th scope="col">Status</th>
                            <th scope="col" className="usuarios-col-acoes">Ações</th>
                        </tr>
                    </thead>

                    <tbody>
                        {filtrados.map((usuario) => (
                            <tr key={usuario.id}>
                                <td data-label="Nome" className="usuarios-nome">{usuario.nome}</td>
                                <td data-label="E-mail">{usuario.email}</td>
                                <td data-label="Perfil">{usuario.perfil}</td>
                                <td data-label="Status">
                                    <span className={usuario.ativo ? undefined : "usuarios-inativo"}>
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
                                            onClick={() => alternarStatus(usuario.id)}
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
                                <td colSpan={5} className="usuarios-vazio">
                                    Nenhum usuário encontrado.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>

                <p className="usuarios-rodape" aria-live="polite">
                    Mostrando {filtrados.length} de {usuarios.length}{" "}
                    {usuarios.length === 1 ? "usuário" : "usuários"}
                </p>
            </main>

            <ModalCadastroUsuario
                aberto={modalCadastroAberto}
                aoFechar={() => setModalCadastroAberto(false)}
            />

        </div>
    );
}