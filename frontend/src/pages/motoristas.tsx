import { useEffect, useState } from "react";
import Paginacao from "../components/paginacao";
import "../css/motorista.css";
import { apiFetch } from "../service/api";
import ModalConfirmacao from "../components/modalConfirmacao";
import ModalFeedback from "../components/modalFeedback";
import ModalCadastrarMotorista from "../components/modalCadastrarMotorista";

interface Motorista {
    id: number;
    nome: string;
    matricula: string | null;
    categoria_da_cnh: string | null; // "A,B"
    validade_cnh: string | null;
    numero_cnh: string | null;
}

type Situacao = "vencida" | "atencao" | "valida" | "sem_data";
type Filtro = "todas" | Exclude<Situacao, "sem_data">;

const DIAS_AVISO = 30; // a CNH aparece como "vence em breve" nos últimos 30 dias

const normalizar = (texto: string) =>
    texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// Usa só AAAA-MM-DD para evitar erro de fuso
const data = (iso: string | null) =>
    iso ? iso.slice(0, 10).split("-").reverse().join("/") : "—";

const categorias = (texto: string | null) =>
    texto ? texto.split(",").map((c) => c.trim()).filter(Boolean).join(", ") : "—";

function diasParaVencer(validade: string) {
    const alvo = new Date(`${validade.slice(0, 10)}T12:00:00`);
    const hoje = new Date();
    hoje.setHours(12, 0, 0, 0);
    return Math.round((alvo.getTime() - hoje.getTime()) / 86400000);
}

function situacaoCnh(validade: string | null): { tipo: Situacao; rotulo: string } {
    if (!validade) return { tipo: "sem_data", rotulo: "Não informada" };

    const dias = diasParaVencer(validade);
    if (dias < 0) return { tipo: "vencida", rotulo: "Vencida" };
    if (dias === 0) return { tipo: "atencao", rotulo: "Vence hoje" };
    if (dias <= DIAS_AVISO) {
        return { tipo: "atencao", rotulo: `Vence em ${dias} ${dias === 1 ? "dia" : "dias"}` };
    }
    return { tipo: "valida", rotulo: "Válida" };
}

export default function Motoristas() {
    const [busca, setBusca] = useState("");
    const [filtro, setFiltro] = useState<Filtro>("todas");
    const [pagina, setPagina] = useState(1);
    const [porPagina, setPorPagina] = useState(10);

    const [motoristas, setMotoristas] = useState<Motorista[]>([]);
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState<string | null>(null);
    const [recarregar, setRecarregar] = useState(0); // muda para refazer a busca depois de uma ação

    const [vinculando, setVinculando] = useState(false);
    const [desvinculando, setDesvinculando] = useState<Motorista | null>(null);
    const [carregandoAcao, setCarregandoAcao] = useState(false);

    const [feedback, setFeedBack] = useState({
        aberto: false,
        tipo: "erro" as "erro" | "sucesso",
        mensagem: "",
    });

    useEffect(() => {
        const controle = new AbortController();
        setCarregando(true);
        setErro(null);

        apiFetch("/motorista", { signal: controle.signal })
            .then(async (r) => {
                if (!r.ok) {
                    const corpo = await r.json().catch(() => null);
                    throw new Error(corpo?.message ?? "Não foi possível carregar os motoristas.");
                }
                return r.json() as Promise<Motorista[]>;
            })
            .then(setMotoristas)
            .catch((e: Error) => {
                if (e.name !== "AbortError") setErro(e.message);
            })
            .finally(() => {
                if (!controle.signal.aborted) setCarregando(false);
            });

        return () => controle.abort();
    }, [recarregar]);

    // A API devolve a lista inteira, então busca, filtro e paginação são feitos aqui
    const termo = normalizar(busca.trim());
    const filtrados = motoristas.filter(
        (m) =>
            (filtro === "todas" || situacaoCnh(m.validade_cnh).tipo === filtro) &&
            normalizar(
                `${m.nome} ${m.matricula ?? ""} ${m.numero_cnh ?? ""} ${m.categoria_da_cnh ?? ""}`
            ).includes(termo)
    );

    const totalPaginas = Math.max(1, Math.ceil(filtrados.length / porPagina));
    const paginaAtual = Math.min(pagina, totalPaginas); // se a lista encolher, não fica numa página vazia
    const visiveis = filtrados.slice((paginaAtual - 1) * porPagina, paginaAtual * porPagina);

    function adicionarMotorista() {
        setVinculando(true);
    }

    async function desvincular(motorista: Motorista) {
        setCarregandoAcao(true);

        try {
            const resposta = await apiFetch(`/motorista/${motorista.id}/desvincular`, {
                method: "PATCH",
            });

            if (!resposta.ok) {
                const corpo = await resposta.json().catch(() => null);
                const mensagem = Array.isArray(corpo?.message) ? corpo.message.join(". ") : corpo?.message;
                throw new Error(mensagem || corpo?.error || "Não foi possível desvincular o motorista");
            }

            setRecarregar((n) => n + 1);
            setFeedBack({
                aberto: true,
                tipo: "sucesso",
                mensagem: "Motorista desvinculado com sucesso!",
            });
        } catch (error) {
            setFeedBack({
                aberto: true,
                tipo: "erro",
                mensagem: error instanceof Error ? error.message : "Não foi possível desvincular o motorista",
            });
        } finally {
            setDesvinculando(null);
            setCarregandoAcao(false);
        }
    }

    return (
        <div className="motoristas cs-fade-in">
            <header className="motoristas-header display-flex">
                <div>
                    <h1>Motoristas</h1>
                    <p>Gerencie os motoristas da frota e acompanhe a validade das CNHs</p>
                </div>
                <div>
                    <button type="button" className="motoristas-criar btn-cs-primaria-grad" onClick={adicionarMotorista}>
                        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                            <path d="M8 2v12M2 8h12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                        </svg>
                        Novo motorista
                    </button>
                </div>
            </header>

            <main className="motoristas-card">
                <div className="motoristas-toolbar display-flex">
                    <input
                        type="search"
                        className="motoristas-busca"
                        placeholder="Buscar por nome, matrícula ou CNH"
                        aria-label="Buscar motoristas"
                        value={busca}
                        onChange={(e) => {
                            setBusca(e.target.value);
                            setPagina(1);
                        }}
                    />
                    <select
                        className="motoristas-filtro"
                        aria-label="Filtrar pela situação da CNH"
                        value={filtro}
                        onChange={(e) => {
                            setFiltro(e.target.value as Filtro);
                            setPagina(1);
                        }}
                    >
                        <option value="todas">Todas as situações</option>
                        <option value="valida">CNH válida</option>
                        <option value="atencao">Vence em breve</option>
                        <option value="vencida">CNH vencida</option>
                    </select>
                </div>

                <table className="motoristas-tabela">
                    <thead>
                        <tr>
                            <th scope="col">Motorista</th>
                            <th scope="col">Matrícula</th>
                            <th scope="col">Nº da CNH</th>
                            <th scope="col">Categoria</th>
                            <th scope="col">Validade</th>
                            <th scope="col">Situação da CNH</th>
                            <th scope="col" className="motoristas-col-acoes">Ações</th>
                        </tr>
                    </thead>

                    <tbody>
                        {!carregando && !erro && visiveis.map((m) => {
                            const situacao = situacaoCnh(m.validade_cnh);

                            return (
                                <tr key={m.id}>
                                    <td data-label="Motorista" className="motoristas-nome">{m.nome}</td>
                                    <td data-label="Matrícula">{m.matricula ?? "—"}</td>
                                    <td data-label="Nº da CNH">{m.numero_cnh ?? "—"}</td>
                                    <td data-label="Categoria">{categorias(m.categoria_da_cnh)}</td>
                                    <td data-label="Validade">{data(m.validade_cnh)}</td>
                                    <td data-label="Situação da CNH">
                                        <span
                                            className={`cs-status ${
                                                situacao.tipo === "valida"
                                                    ? "sucesso"
                                                    : situacao.tipo === "atencao"
                                                        ? "aviso"
                                                        : situacao.tipo === "vencida"
                                                            ? "erro"
                                                            : "neutro"
                                            }`}
                                        >
                                            {situacao.rotulo}
                                        </span>
                                    </td>
                                    <td data-label="Ações" className="motoristas-col-acoes">
                                        <div className="motoristas-acoes">
                                            <button type="button" className="perigo" onClick={() => setDesvinculando(m)}>
                                                Desvincular
                                            </button>
                                            <button type="button" className="detalhes">
                                                Detalhes
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}

                        {carregando && (
                            <tr>
                                <td colSpan={7} className="motoristas-vazio">Carregando motoristas...</td>
                            </tr>
                        )}

                        {!carregando && erro && (
                            <tr>
                                <td colSpan={7} className="motoristas-vazio" role="alert">{erro}</td>
                            </tr>
                        )}

                        {!carregando && !erro && filtrados.length === 0 && (
                            <tr>
                                <td colSpan={7} className="motoristas-vazio">
                                    Nenhum motorista encontrado.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>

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
                    nomeSingular="motorista"
                    nomePlural="motoristas"
                />
            </main>

            <ModalCadastrarMotorista
                aberto={vinculando}
                aoFechar={() => setVinculando(false)}
                idsMotoristas={motoristas.map((m) => m.id)}
                aoVincular={(nome) => {
                    setVinculando(false);
                    setRecarregar((n) => n + 1);
                    setFeedBack({
                        aberto: true,
                        tipo: "sucesso",
                        mensagem: `${nome} agora é motorista da frota.`,
                    });
                }}
            />

            <ModalConfirmacao
                aberto={desvinculando !== null}
                perigo
                carregando={carregandoAcao}
                titulo="Desvincular motorista?"
                mensagem={
                    <>
                        <strong>{desvinculando?.nome}</strong> deixa de ser motorista e os dados da CNH
                        (número, categoria e validade) serão apagados. O usuário continua ativo no sistema.
                    </>
                }
                textoConfirmar="Desvincular"
                aoCancelar={() => setDesvinculando(null)}
                aoConfirmar={async () => {
                    if (desvinculando) await desvincular(desvinculando);
                }}
            />

            <ModalFeedback
                aberto={feedback.aberto}
                tipo={feedback.tipo}
                mensagem={feedback.mensagem}
                aoFechar={() => {
                    setFeedBack((estadoAtual) => ({
                        ...estadoAtual,
                        aberto: false,
                    }));
                }}
            />
        </div>
    );
}