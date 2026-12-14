import { useEffect, useMemo, useState } from "react";
import Paginacao from "../components/paginacao";
import "../css/logAcesso.css";
import { apiFetch } from "../service/api";

type Acao = "login" | "senha_recuperacao" | "senha_troca";
type StatusLog = "sucesso" | "falha";

interface Usuario {
    nome: string,
    email: string,
};

interface LogAcesso {
    id: number
    usuario: Usuario;
    dataHora: string;
    acao: Acao;
    status: StatusLog;
    ip: string;
    navegador: string;
    sistema: string;
}

function separarDataHora(dataHora: string) {
    const [data, hora = ""] = dataHora.replace("T", " ").split(" ");
    return { data: data.split("-").reverse().join("/"), hora: hora.slice(0, 5) };
}

const ACOES: Record<Acao, string> = {
    login: "Login",
    senha_recuperacao: "Recuperação de senha",
    senha_troca: "Troca de senha",
};

async function buscarLogs(): Promise<LogAcesso[]> {
    try {
        const resposta = await apiFetch("/auth/list-logs");

        const resultado = await resposta.json();

        if(!resposta.ok) {
            throw new Error(
                resultado.message ||
                resultado.error ||
                "Não foi possivel carregar os logs"
            );
        };

        return resultado.map((l: any) => ({
            id: l.id,
            usuario: {
                nome: l.pessoas?.nome ?? "Usuário desconhecido",
                email: l.email_matricula,
            },
            dataHora: l.dataHora,
            acao: l.acao,
            status: l.status,
            ip: l.ip,
            navegador: l.navegador,
            sistema: l.sistema,
        }));

    } catch (error) {
        console.error(error);
        throw error;
    };
}

export default function LogAcesso() {
    const [logs, setLogs] = useState<LogAcesso[]>([]);
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState("");

    const [busca, setBusca] = useState("");
    const [acao, setAcao] = useState<"todas" | Acao>("todas");
    const [status, setStatus] = useState<"todos" | StatusLog>("todos");
    const [de, setDe] = useState("");
    const [ate, setAte] = useState("");
    const [porPagina, setPorPagina] = useState(10);
    const [pagina, setPagina] = useState(1);

    useEffect(() => {
        buscarLogs()
            .then(setLogs)
            .catch(() => setErro("Não foi possível carregar o log de acesso."))
            .finally(() => setCarregando(false));
    }, []);

    const filtrados = useMemo(() => {
        const termo = busca.trim().toLowerCase();

        return logs
            .filter((l) => {
                if (termo && !`${l.usuario.nome} ${l.usuario.email} ${l.ip}`.toLowerCase().includes(termo)) return false;
                if (acao !== "todas" && l.acao !== acao) return false;
                if (status !== "todos" && l.status !== status) return false;

                const dia = l.dataHora.slice(0, 10);
                if (de && dia < de) return false;
                if (ate && dia > ate) return false;

                return true;
            })
            .sort((a, b) => b.dataHora.localeCompare(a.dataHora));
    }, [logs, busca, acao, status, de, ate]);

    // Volta para a primeira página quando muda filtro ou quantidade por página
    useEffect(() => setPagina(1), [busca, acao, status, de, ate, porPagina]);

    const totalPaginas = Math.max(1, Math.ceil(filtrados.length / porPagina));
    const inicio = (pagina - 1) * porPagina;
    const visiveis = filtrados.slice(inicio, inicio + porPagina);

    const temFiltro = busca || acao !== "todas" || status !== "todos" || de || ate;

    const limpar = () => {
        setBusca("");
        setAcao("todas");
        setStatus("todos");
        setDe("");
        setAte("");
    };

    const exportarCsv = () => {
        const cab = ["Data/hora", "Usuário", "E-mail", "Ação", "Status", "IP", "Dispositivo"];

        const linhas = filtrados.map((l) => {
            const { data, hora } = separarDataHora(l.dataHora);
            return [`${data} ${hora}`, l.usuario.nome, l.usuario.email, ACOES[l.acao], l.status === "sucesso" ? "Sucesso" : "Falha", l.ip, `${l.navegador} - ${l.sistema}`];
        });

        const csv = [cab, ...linhas].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(";")).join("\n");

        const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");

        a.href = url;
        a.download = "log-de-acesso.csv";
        a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <div className="logs-page cs-fade-in">
            <header className="display-flex logs-header">
                <div>
                    <h1>Log de acesso</h1>
                    <p>Acompanhe entradas, saídas e tentativas de acesso ao sistema</p>
                </div>
                <button type="button" className="display-flex logs-btn-primary btn-cs-primaria-grad" onClick={exportarCsv} disabled={!filtrados.length}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M12 3v12" />
                        <path d="m7 10 5 5 5-5" />
                        <path d="M5 21h14" />
                    </svg>
                    Exportar CSV
                </button>
            </header>

            <section className="logs-card">
                <div className="display-flex logs-filtros">
                    <input
                        className="logs-input logs-busca"
                        type="text"
                        placeholder="Buscar por nome, e-mail ou IP"
                        value={busca}
                        onChange={(e) => setBusca(e.target.value)}
                    />

                    <select className="logs-input" value={acao} onChange={(e) => setAcao(e.target.value as typeof acao)}>
                        <option value="todas">Ação: Todas</option>
                        {Object.entries(ACOES).map(([valor, rotulo]) => (
                            <option key={valor} value={valor}>{rotulo}</option>
                        ))}
                    </select>

                    <select className="logs-input" value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
                        <option value="todos">Status: Todos</option>
                        <option value="sucesso">Sucesso</option>
                        <option value="falha">Falha</option>
                    </select>

                    <label className="display-flex logs-data">
                        <span>De</span>
                        <input className="logs-input" type="date" value={de} max={ate || undefined} onChange={(e) => setDe(e.target.value)} />
                    </label>
                    <label className="display-flex logs-data">
                        <span>Até</span>
                        <input className="logs-input" type="date" value={ate} min={de || undefined} onChange={(e) => setAte(e.target.value)} />
                    </label>

                    {temFiltro && (
                        <button type="button" className="logs-limpar" onClick={limpar}>
                            Limpar filtros
                        </button>
                    )}
                </div>

                <div className="logs-tabela-wrap">
                    <table className="logs-tabela">
                        <thead>
                            <tr>
                                <th>Data/hora</th>
                                <th>Usuário</th>
                                <th>E-mail</th>
                                <th>Ação</th>
                                <th>IP</th>
                                <th>Dispositivo</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {carregando && (
                                <tr><td colSpan={7} className="logs-vazio">Carregando…</td></tr>
                            )}
                            {!carregando && erro && (
                                <tr><td colSpan={7} className="logs-vazio logs-erro">{erro}</td></tr>
                            )}
                            {!carregando && !erro && visiveis.length === 0 && (
                                <tr><td colSpan={7} className="logs-vazio">Nenhum registro encontrado.</td></tr>
                            )}
                            {visiveis.map((l) => {
                                const { data, hora } = separarDataHora(l.dataHora);

                                return (
                                    <tr key={l.id}>
                                        <td className="logs-datahora">
                                            <strong className="display-block">{data}</strong>
                                            <span className="display-block">{hora}</span>
                                        </td>
                                        <td className="logs-nome">{l.usuario.nome}</td>
                                        <td>{l.usuario.email}</td>
                                        <td>{ACOES[l.acao]}</td>
                                        <td className="logs-mono">{l.ip}</td>
                                        <td>{l.navegador} - {l.sistema}</td>
                                        <td>
                                            <span className={`cs-status ${l.status === "sucesso" ? "sucesso" : "erro"}`}>
                                                {l.status === "sucesso" ? "Sucesso" : "Falha"}
                                            </span>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                <Paginacao
                    paginaAtual={pagina}
                    totalPaginas={totalPaginas}
                    totalItens={filtrados.length}
                    porPagina={porPagina}
                    aoMudarPagina={setPagina}
                    aoMudarPorPagina={setPorPagina}
                    opcoesPorPagina={[10, 25, 50, 100]}
                    nomeSingular="registro"
                    nomePlural="registros"
                />
            </section>
        </div>
    );
}