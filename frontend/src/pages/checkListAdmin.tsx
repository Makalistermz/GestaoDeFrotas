import { useEffect, useState } from "react";
import Paginacao from "../components/paginacao";
import "../css/checkListAdmin.css";
import { apiFetch } from "../service/api";
import ModalConfirmacao from "../components/modalConfirmacao";
import ModalFeedback from "../components/modalFeedback";

interface FotoCheckList {
    id: number;
    mime_type: string;
    criado_em: string | null;
}

interface CheckList {
    id: number;
    nome_motorista: string; // motorista que preencheu
    matricula: string;
    placa_veiculo: string;
    quilometragem: number;
    tem_defeito: boolean;
    defeito_selecionado: string | null; // item escolhido na lista de defeitos
    detalhes_defeitos: string | null;
    criado_em: string | null;
    checklist_avarias_fotos: FotoCheckList[]; // metadados das fotos (até 3)
}

type Filtro = "todos" | "com_defeito" | "sem_defeito";
type Item = [rotulo: string, valor: string];

// Data e hora: aqui o fuso importa, então converte para o horário local
const dataHora = (iso: string | null | undefined) =>
    iso ? new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—";

const km = (n: number) => `${Number(n).toLocaleString("pt-BR")} km`;

const dadosDoEnvio = (c: CheckList): Item[] => [
    ["Motorista", c.nome_motorista],
    ["Matrícula", c.matricula || "—"],
    ["Placa", c.placa_veiculo.toUpperCase()],
    ["Quilometragem", km(c.quilometragem)],
    ["Enviado em", dataHora(c.checklist_avarias_fotos[0]?.criado_em)],
];

const situacao = (c: CheckList): Item[] => [
    ["Defeito no veículo", c.tem_defeito ? "Sim" : "Não"],
    ["Item com defeito", c.tem_defeito ? c.defeito_selecionado || "Não informado" : "—"],
    ["Detalhes", c.detalhes_defeitos || "—"],
];

// A rota da foto exige login (admin). Um <img src> direto não leva a autenticação,
// então a foto é baixada pelo apiFetch e mostrada a partir de um endereço local (blob).
function FotoAvaria({ id, indice }: { id: number; indice: number }) {
    const [url, setUrl] = useState<string | null>(null);
    const [falhou, setFalhou] = useState(false);

    useEffect(() => {
        const controle = new AbortController();
        let urlCriada: string | null = null;

        setUrl(null);
        setFalhou(false);

        apiFetch(`/checklist/avarias/fotos/${id}`, { signal: controle.signal })
            .then((r) => {
                if (!r.ok) throw new Error("Foto indisponível");
                return r.blob();
            })
            .then((blob) => {
                if (controle.signal.aborted) return;
                urlCriada = URL.createObjectURL(blob);
                setUrl(urlCriada);
            })
            .catch((e: Error) => {
                if (e.name !== "AbortError") setFalhou(true);
            });

        return () => {
            controle.abort();
            if (urlCriada) URL.revokeObjectURL(urlCriada);
        };
    }, [id]);

    if (falhou) {
        return <span className="checklists-foto-aviso" role="alert">Não foi possível carregar a foto {indice}</span>;
    }

    if (!url) {
        return <span className="checklists-foto-aviso" aria-busy="true">Carregando...</span>;
    }

    return (
        <a href={url} target="_blank" rel="noreferrer" aria-label={`Abrir foto ${indice}`}>
            <img src={url} alt={`Foto ${indice} do check-list`} />
        </a>
    );
}

export default function CheckListAdmin() {
    const [busca, setBusca] = useState("");
    const [buscaAplicada, setBuscaAplicada] = useState("");
    const [filtro, setFiltro] = useState<Filtro>("todos");
    const [pagina, setPagina] = useState(1);
    const [porPagina, setPorPagina] = useState(10);

    const [checkLists, setCheckLists] = useState<CheckList[]>([]);
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState<string | null>(null);
    const [recarregar, setRecarregar] = useState(0); // muda para refazer a busca depois de uma ação

    const [aberto, setAberto] = useState<CheckList | null>(null);
    const [removendo, setRemovendo] = useState<CheckList | null>(null);
    const [carregandoAcao, setCarregandoAcao] = useState(false);

    const [feedback, setFeedBack] = useState({
        aberto: false,
        tipo: "erro" as "erro" | "sucesso",
        mensagem: "",
    });

    // Espera 400 ms depois da última tecla antes de aplicar a busca
    useEffect(() => {
        const t = setTimeout(() => {
            setBuscaAplicada(busca.trim().toLowerCase());
            setPagina(1);
        }, 400);
        return () => clearTimeout(t);
    }, [busca]);

    useEffect(() => {
        const controle = new AbortController();
        setCarregando(true);
        setErro(null);

        apiFetch("/checklist", { signal: controle.signal })
            .then(async (r) => {
                if (!r.ok) {
                    const corpo = await r.json().catch(() => null);
                    throw new Error(corpo?.message ?? "Não foi possível carregar os check-lists.");
                }
                return r.json() as Promise<CheckList[]>;
            })
            .then((dados) => {
                setCheckLists(dados);
            })
            .catch((e: Error) => {
                if (e.name !== "AbortError") setErro(e.message);
            })
            .finally(() => {
                if (!controle.signal.aborted) setCarregando(false);
            });

        return () => controle.abort();
    }, [recarregar]);

    const filtrados = checkLists.filter((c) => {
        if (filtro === "com_defeito" && !c.tem_defeito) return false;
        if (filtro === "sem_defeito" && c.tem_defeito) return false;

        if (!buscaAplicada) return true;
        return (
            c.nome_motorista.toLowerCase().includes(buscaAplicada) ||
            c.matricula.toLowerCase().includes(buscaAplicada) ||
            c.placa_veiculo.toLowerCase().includes(buscaAplicada)
        );
    });

    const total = filtrados.length;
    const totalPaginas = Math.max(1, Math.ceil(total / porPagina));
    const paginaSegura = Math.min(pagina, totalPaginas);
    const exibidos = filtrados.slice((paginaSegura - 1) * porPagina, paginaSegura * porPagina);

    useEffect(() => {
        if (!aberto) return;
        const aoTeclar = (e: KeyboardEvent) => {
            if (e.key === "Escape") setAberto(null);
        };
        window.addEventListener("keydown", aoTeclar);
        return () => window.removeEventListener("keydown", aoTeclar);
    }, [aberto]);

    async function remover(checkList: CheckList) {
        setCarregandoAcao(true);

        try {
            const resposta = await apiFetch(`/checklist/${checkList.id}`, {
                method: "DELETE",
            });

            if (!resposta.ok) {
                const corpo = await resposta.json().catch(() => null);
                const mensagem = Array.isArray(corpo?.message) ? corpo.message.join(". ") : corpo?.message;
                throw new Error(mensagem || corpo?.error || "Não foi possível remover o check-list");
            }

            if (aberto?.id === checkList.id) setAberto(null);

            if (exibidos.length === 1 && paginaSegura > 1) {
                setPagina((p) => p - 1);
            } else {
                setRecarregar((n) => n + 1);
            }

            setFeedBack({
                aberto: true,
                tipo: "sucesso",
                mensagem: "Check-list removido com sucesso!",
            });
        } catch (error) {
            setFeedBack({
                aberto: true,
                tipo: "erro",
                mensagem: error instanceof Error ? error.message : "Não foi possível remover o check-list",
            });
        } finally {
            setRemovendo(null);
            setCarregandoAcao(false);
        }
    }

    return (
        <div className="motoristas cs-fade-in">
            <header className="motoristas-header display-flex">
                <div>
                    <h1>Check-lists</h1>
                    <p>Acompanhe as inspeções enviadas pelos motoristas e os defeitos encontrados</p>
                </div>
            </header>

            <main className="motoristas-card">
                <div className="motoristas-toolbar display-flex">
                    <input
                        type="search"
                        className="motoristas-busca"
                        placeholder="Buscar por motorista, matrícula ou placa"
                        aria-label="Buscar check-lists"
                        value={busca}
                        onChange={(e) => setBusca(e.target.value)}
                    />
                    <select
                        className="motoristas-filtro"
                        aria-label="Filtrar pela situação do veículo"
                        value={filtro}
                        onChange={(e) => {
                            setFiltro(e.target.value as Filtro);
                            setPagina(1);
                        }}
                    >
                        <option value="todos">Todos os check-lists</option>
                        <option value="com_defeito">Com defeito</option>
                        <option value="sem_defeito">Sem defeito</option>
                    </select>
                </div>

                <table className="motoristas-tabela">
                    <thead>
                        <tr>
                            <th scope="col">Enviado em</th>
                            <th scope="col">Motorista</th>
                            <th scope="col">Matrícula</th>
                            <th scope="col">Placa</th>
                            <th scope="col">Quilometragem</th>
                            <th scope="col">Situação</th>
                            <th scope="col" className="motoristas-col-acoes">Ações</th>
                        </tr>
                    </thead>

                    <tbody>
                        {!carregando && !erro && exibidos.map((c) => (
                            <tr key={c.id}>
                                <td data-label="Enviado em">{dataHora(c.criado_em)}</td>
                                <td data-label="Motorista" className="motoristas-nome">{c.nome_motorista.toUpperCase()}</td>
                                <td data-label="Matrícula">{c.matricula || "—"}</td>
                                <td data-label="Placa">{c.placa_veiculo.toUpperCase()}</td>
                                <td data-label="Quilometragem">{km(c.quilometragem)}</td>
                                <td data-label="Situação">
                                    <span className={`cs-status ${c.tem_defeito ? "erro" : "sucesso"}`}>
                                        {c.tem_defeito ? "Com defeito" : "Sem defeito"}
                                    </span>
                                </td>
                                <td data-label="Ações" className="motoristas-col-acoes">
                                    <div className="motoristas-acoes">
                                        <button type="button" className="perigo" onClick={() => setRemovendo(c)}>
                                            Remover
                                        </button>
                                        <button type="button" className="detalhes" onClick={() => setAberto(c)}>
                                            Detalhes
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}

                        {carregando && (
                            <tr>
                                <td colSpan={7} className="motoristas-vazio">Carregando check-lists...</td>
                            </tr>
                        )}

                        {!carregando && erro && (
                            <tr>
                                <td colSpan={7} className="motoristas-vazio" role="alert">{erro}</td>
                            </tr>
                        )}

                        {!carregando && !erro && exibidos.length === 0 && (
                            <tr>
                                <td colSpan={7} className="motoristas-vazio">
                                    Nenhum check-list encontrado.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>

                <Paginacao
                    paginaAtual={paginaSegura}
                    totalPaginas={totalPaginas}
                    totalItens={total}
                    porPagina={porPagina}
                    aoMudarPagina={setPagina}
                    aoMudarPorPagina={(quantidade) => {
                        setPorPagina(quantidade);
                        setPagina(1);
                    }}
                    nomeSingular="check-list"
                    nomePlural="check-lists"
                />
            </main>

            {aberto && (
                <>
                    <div className="veiculos-fundo" onClick={() => setAberto(null)} />
                    <aside className="veiculos-cortina" role="dialog" aria-modal="true" aria-label={`Check-list de ${aberto.nome_motorista}`}>
                        <div className="veiculos-cortina-topo display-flex">
                            <div>
                                <h2>{aberto.placa_veiculo.toUpperCase()}</h2>
                                <p>{aberto.nome_motorista} · {aberto.tem_defeito ? "Com defeito" : "Sem defeito"}</p>
                            </div>
                            <div className="veiculos-cortina-acoes display-flex">
                                <button type="button" onClick={() => setAberto(null)} aria-label="Fechar">
                                    Fechar
                                </button>
                            </div>
                        </div>

                        {([["Dados do envio", dadosDoEnvio(aberto)], ["Situação do veículo", situacao(aberto)]] as [string, Item[]][]).map(
                            ([titulo, itens]) => (
                                <section key={titulo}>
                                    <h3>{titulo}</h3>
                                    <dl>
                                        {itens.map(([rotulo, valor]) => (
                                            <div key={rotulo} className="display-flex">
                                                <dt>{rotulo}</dt>
                                                <dd>{valor}</dd>
                                            </div>
                                        ))}
                                    </dl>
                                </section>
                            )
                        )}

                        <section>
                            <h3>Fotos</h3>
                            {aberto.checklist_avarias_fotos.length === 0 ? (
                                <p className="checklists-sem-fotos">Nenhuma foto enviada.</p>
                            ) : (
                                <div className="checklists-fotos">
                                    {aberto.checklist_avarias_fotos.map((foto, i) => (
                                        <FotoAvaria key={foto.id} id={foto.id} indice={i + 1} />
                                    ))}
                                </div>
                            )}
                        </section>
                    </aside>
                </>
            )}

            <ModalConfirmacao
                aberto={removendo !== null}
                perigo
                carregando={carregandoAcao}
                titulo="Remover check-list?"
                mensagem={
                    <>
                        O check-list de <strong>{removendo?.nome_motorista}</strong> (placa {removendo?.placa_veiculo.toUpperCase()}) e as fotos
                        dele serão apagados. Essa ação não pode ser desfeita.
                    </>
                }
                textoConfirmar="Remover"
                aoCancelar={() => setRemovendo(null)}
                aoConfirmar={async () => {
                    if (removendo) await remover(removendo);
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