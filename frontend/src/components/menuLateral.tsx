import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import brasao from '../assets/brasao.webp';
import Icone, { type NomeIcone } from './icone';
import './css/menuLateral.css';
import { apiFetch } from '../service/api';

type UsuarioLogado = {
    id: number,
    nome: string,
    telefone: string,
    email: string,
    matricula: number,
    tipo_usuario: "user" | "admin",
};

type ItemMenu = {
    rotulo: string;
    para: string;
    icone: NomeIcone;
};

type GrupoMenu = {
    titulo: string;
    itens: ItemMenu[];
};

// Para criar uma nova opção no menu, é só incluir um item aqui
const grupos: GrupoMenu[] = [
    {
        titulo: 'Geral',
        itens: [
            { rotulo: 'Início', para: '/home', icone: 'inicio' },
        ],
    },
    {
        titulo: 'Operação',
        itens: [
            { rotulo: 'Veículos', para: '/veiculos', icone: 'caminhao' },
            { rotulo: 'Motoristas', para: '/motoristas', icone: 'motorista' },
        ],
    },
];

const gruposParaAdmin: GrupoMenu[] = [
    {
        titulo: "Administração",
        itens: [
            { rotulo: 'Usuários', para: '/usuarios', icone: 'usuarios' },
            { rotulo: 'Check-List', para: '/checkList', icone: 'lista' },
            { rotulo: 'Logs', para: '/acessos', icone: 'chave' },
        ],
    },
];

export default function MenuLateral() {
    const [usuarioLogado, setUsuarioLogado] = useState<UsuarioLogado | null>(null);
    const [menuAberto, setMenuAberto] = useState(false);
    const [telaPequena, setTelaPequena] = useState(
        () => window.matchMedia('(max-width: 520px)').matches
    );
    const { pathname } = useLocation();

    // Placeholder da busca mais curto em telas pequenas
    useEffect(() => {
        const consulta = window.matchMedia('(max-width: 520px)');
        const atualizar = () => setTelaPequena(consulta.matches);

        consulta.addEventListener('change', atualizar);
        return () => consulta.removeEventListener('change', atualizar);
    }, []);
    const navegar = useNavigate();

    // No celular, fecha o menu ao trocar de página
    useEffect(() => {
        setMenuAberto(false);
    }, [pathname]);

    // Fecha o menu com a tecla Esc
    useEffect(() => {
        if (!menuAberto) return;

        function aoTeclar(evento: KeyboardEvent) {
            if (evento.key === 'Escape') setMenuAberto(false);
        }

        document.addEventListener('keydown', aoTeclar);
        return () => document.removeEventListener('keydown', aoTeclar);
    }, [menuAberto]);

    function sair() {
        navegar('/');
        localStorage.removeItem('access_token')
    }

    // carrega informações do usuario logado
    useEffect(() => {
        let ativo = true;

        async function carregarUsuarioLogado() {
            try {
                const resposta = await apiFetch("/auth/profile");

                if (!resposta.ok) {
                    localStorage.removeItem('access_token');
                    navegar('/');
                    throw new Error("Não foi possivel buscar o usuário logado");
                };

                const dados: UsuarioLogado = await resposta.json();

                if (ativo) setUsuarioLogado(dados);

            } catch (error) {
                console.error("Erro:", error);
            };
        };

        carregarUsuarioLogado();

        return () => {
            ativo = false; // evita atualizar o estado se o componente sair da tela
        };
    }, [navegar]);

    const gruposVisiveis = usuarioLogado?.tipo_usuario === "admin"
        ? [...grupos, ...gruposParaAdmin]
        : grupos;

    return (
        <div className="adm display-grid main">
            <aside
                id="menu-lateral"
                className={`adm-menu display-flex${menuAberto ? ' aberto' : ''}`}
                aria-label="Menu principal"
            >
                <div className="adm-marca display-flex">
                    <div className="adm-logo display-grid">
                        <img src={brasao} alt="Brasão da prefeitura" />
                    </div>
                    <div className="adm-marca-texto">
                        <strong className="display-block cs-titulo">Gestão de Frotas</strong>
                        <span>SECTRAN</span>
                    </div>
                    <button
                        type="button"
                        className="adm-fechar"
                        onClick={() => setMenuAberto(false)}
                        aria-label="Fechar menu"
                    >
                        <Icone nome="fechar" tamanho={20} />
                    </button>
                </div>

                <nav className="adm-nav">
                    {gruposVisiveis.map((grupo) => (
                        <div className="adm-grupo" key={grupo.titulo}>
                            <p className="adm-grupo-titulo">{grupo.titulo}</p>

                            {grupo.itens.map((item) => (
                                <NavLink
                                    key={item.para}
                                    to={item.para}
                                    className={({ isActive }) => `adm-item display-flex position-relative${isActive ? ' ativo' : ''}`}
                                >
                                    <Icone nome={item.icone} />
                                    <span>{item.rotulo}</span>
                                </NavLink>
                            ))}
                        </div>
                    ))}
                </nav>

                <div className="adm-usuario display-flex">
                    <div className="adm-avatar display-grid">
                        <Icone nome="motorista" tamanho={20} />
                    </div>
                    <div className="adm-usuario-texto">
                        <strong className="display-block">{usuarioLogado?.nome}</strong>
                        <span>{usuarioLogado?.tipo_usuario === "admin" 
                            ? "Administrador" 
                            : "Usuário"
                        }</span>
                    </div>
                    <button type="button" className="adm-sair display-grid" onClick={sair} aria-label="Sair" title="Sair">
                        <Icone nome="sair" tamanho={20} />
                    </button>
                </div>
            </aside>

            {menuAberto && <div className="adm-sombra" onClick={() => setMenuAberto(false)} />}

            <div className="adm-conteudo display-flex">
                <header className="adm-topo display-flex">
                    <button
                        type="button"
                        className="adm-icone-botao adm-hamburguer"
                        onClick={() => setMenuAberto(true)}
                        aria-label="Abrir menu"
                        aria-expanded={menuAberto}
                        aria-controls="menu-lateral"
                    >
                        <Icone nome="menu" tamanho={22} />
                    </button>

                    <label className="adm-busca position-relative">
                        <Icone nome="busca" />
                        <input
                            type="search"
                            placeholder={telaPequena ? 'Buscar…' : 'Buscar veículo, placa ou motorista'}
                            aria-label="Buscar veículo, placa ou motorista"
                        />
                    </label>

                    <div className="adm-topo-acoes display-flex">
                        <button type="button" className="adm-icone-botao adm-sino display-grid position-relative" aria-label="Notificações: 4 novas">
                            <Icone nome="sino" tamanho={20} />
                            <span className="adm-sino-ponto position-absolute" aria-hidden="true" />
                        </button>
                    </div>
                </header>

                <main className="adm-main">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
