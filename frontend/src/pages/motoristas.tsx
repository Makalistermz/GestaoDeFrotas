import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { useSearchParams } from "react-router";
import Paginacao from "../components/paginacao";
import "../css/motorista.css";
import "../css/veiculos.css"; // a cortina lateral (veiculos-fundo, veiculos-cortina...) é a mesma da página de veículos
import { apiFetch } from "../service/api";
import ModalConfirmacao from "../components/modalConfirmacao";
import ModalFeedback from "../components/modalFeedback";
import ModalCadastrarMotorista from "../components/modalCadastrarMotorista";
import FormEdicaoMotorista from "../components/formEdicaoMotoristas";
import { exportarPlanilha, lerPlanilha } from "../utils/planilhaMotoristas";
import { mascaraCpf } from "../utils/mascaras";

interface Motorista {
    id: number;
    nome: string;
    cpf: string | null;
    data_nascimento: string | null;
    matricula: string | null;
    n_registro_cnh: string | null;
    categoria: string | null; // "a,b"
    validade: string | null;
    situacao: string | null; // gravada no cadastro, pode ficar velha: a tela recalcula pela validade
    primeira_habilitacao: string | null;
    data_emissao: string | null;
    secretaria: string | null;
}

type Situacao = "vencida" | "atencao" | "valida" | "sem_data";
type Filtro = "todas" | Exclude<Situacao, "sem_data">;
type Item = [rotulo: string, valor: string];

const DIAS_AVISO = 30; // a CNH aparece como "vence em breve" nos últimos 30 dias

const CLASSE_SITUACAO: Record<Situacao, string> = {
    valida: "sucesso",
    atencao: "aviso",
    vencida: "erro",
    sem_data: "neutro",
};

const normalizar = (texto: string) =>
    texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// Usa só AAAA-MM-DD para evitar erro de fuso
const data = (iso: string | null) =>
    iso ? iso.slice(0, 10).split("-").reverse().join("/") : "—";

// "a,b" -> "A, B"
const categorias = (texto: string | null) =>
    texto
        ? texto.split(",").map((c) => c.trim().toUpperCase()).filter(Boolean).join(", ")
        : "—";

// O CPF vem como número, então devolve os zeros à esquerda que se perderam
const cpfTexto = (cpf: string | null) => (cpf ? `${cpf} ${mascaraCpf(cpf)}` : "");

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

const dadosPessoais = (m: Motorista): Item[] => [
    ["Nome", m.nome],
    ["CPF", m.cpf ? mascaraCpf(m.cpf) : "—"],
    ["Data de nascimento", data(m.data_nascimento)],
    ["Matrícula", m.matricula || "—"],
    ["Secretaria", m.secretaria || "—"],
];

const habilitacao = (m: Motorista): Item[] => [
    ["Nº de registro da CNH", m.n_registro_cnh || "—"],
    ["Categorias", categorias(m.categoria)],
    ["Validade", data(m.validade)],
    ["Situação da CNH", situacaoCnh(m.validade).rotulo],
    ["Primeira habilitação", data(m.primeira_habilitacao)],
    ["Data de emissão", data(m.data_emissao)],
];

export default function Motoristas() {
    const [searchParams] = useSearchParams();
    const buscaUrl = searchParams.get("busca") ?? "";

    const [busca, setBusca] = useState(buscaUrl);
    const [filtro, setFiltro] = useState<Filtro>("todas");
    const [pagina, setPagina] = useState(1);
    const [porPagina, setPorPagina] = useState(10);

    useEffect(() => {
        if (!buscaUrl) return;
        setBusca(buscaUrl);
        setFiltro("todas");
        setPagina(1);
    }, [buscaUrl]);

    const [motoristas, setMotoristas] = useState<Motorista[]>([]);
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState<string | null>(null);
    const [recarregar, setRecarregar] = useState(0); // muda para refazer a busca depois de uma ação

    const [cadastrando, setCadastrando] = useState(false);
    const [removendo, setRemovendo] = useState<Motorista | null>(null);
    const [carregandoAcao, setCarregandoAcao] = useState(false);

    const inputArquivo = useRef<HTMLInputElement>(null);
    const [importando, setImportando] = useState<string | null>(null); // texto de progresso

    // Cortina lateral de detalhes/edição
    const [aberto, setAberto] = useState<Motorista | null>(null);
    const [editando, setEditando] = useState(false);
    const [alterado, setAlterado] = useState(false);
    const [descarte, setDescarte] = useState<"cancelar" | "fechar" | null>(null);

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

    // A listagem já traz todos os campos, então depois de recarregar a cortina aberta pega os dados novos
    useEffect(() => {
        setAberto((atual) => (atual ? motoristas.find((m) => m.id === atual.id) ?? atual : atual));
    }, [motoristas]);

    // A API devolve a lista inteira, então busca, filtro e paginação são feitos aqui
    const termo = normalizar(busca.trim());
    const filtrados = motoristas.filter(
        (m) =>
            (filtro === "todas" || situacaoCnh(m.validade).tipo === filtro) &&
            normalizar(
                `${m.nome} ${m.matricula ?? ""} ${m.n_registro_cnh ?? ""} ${cpfTexto(m.cpf)} ${m.categoria ?? ""}`
            ).includes(termo)
    );

    const totalPaginas = Math.max(1, Math.ceil(filtrados.length / porPagina));
    const paginaAtual = Math.min(pagina, totalPaginas); // se a lista encolher, não fica numa página vazia
    const visiveis = filtrados.slice((paginaAtual - 1) * porPagina, paginaAtual * porPagina);

    function descartar(destino: "cancelar" | "fechar") {
        setEditando(false);
        setAlterado(false);
        setDescarte(null);
        if (destino === "fechar") setAberto(null);
    }

    function sairDaEdicao(destino: "cancelar" | "fechar") {
        if (alterado) setDescarte(destino);
        else descartar(destino);
    }

    useEffect(() => {
        if (!aberto) return;
        const aoTeclar = (e: KeyboardEvent) => {
            if (e.key === "Escape" && descarte === null) sairDaEdicao("fechar");
        };
        window.addEventListener("keydown", aoTeclar);
        return () => window.removeEventListener("keydown", aoTeclar);
    }, [aberto, alterado, descarte]);

    function exportar() {
        // Exporta o que está na tela: respeita a busca e o filtro de situação
        exportarPlanilha(filtrados, (validade) => situacaoCnh(validade).rotulo);
    }

    async function importar(evento: ChangeEvent<HTMLInputElement>) {
        const arquivo = evento.target.files?.[0];
        evento.target.value = ""; // permite escolher o mesmo arquivo de novo
        if (!arquivo) return;

        setImportando("Lendo planilha...");

        try {
            const { registros, erros } = await lerPlanilha(arquivo);
            const falhas = [...erros];
            let criados = 0;

            for (const [i, { linha, dados }] of registros.entries()) {
                setImportando(`Importando ${i + 1} de ${registros.length}...`);

                const resposta = await apiFetch("/motorista", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(dados),
                });

                if (resposta.ok) {
                    criados++;
                    continue;
                }

                const corpo = await resposta.json().catch(() => null);
                const mensagem = Array.isArray(corpo?.message) ? corpo.message.join(". ") : corpo?.message;
                falhas.push(`Linha ${linha}: ${mensagem || "não foi possível cadastrar"}`);
            }

            if (criados > 0) setRecarregar((n) => n + 1);

            const resumo = `${criados} ${criados === 1 ? "motorista importado" : "motoristas importados"}.`;
            const detalhes = falhas.length
                ? ` ${falhas.length} ${falhas.length === 1 ? "linha não entrou" : "linhas não entraram"}: ` +
                  falhas.slice(0, 3).join(" | ") +
                  (falhas.length > 3 ? " ..." : "")
                : "";

            setFeedBack({
                aberto: true,
                tipo: criados > 0 ? "sucesso" : "erro",
                mensagem: resumo + detalhes,
            });
        } catch (error) {
            setFeedBack({
                aberto: true,
                tipo: "erro",
                mensagem: error instanceof Error ? error.message : "Não foi possível ler a planilha.",
            });
        } finally {
            setImportando(null);
        }
    }

    async function remover(motorista: Motorista) {
        setCarregandoAcao(true);

        try {
            const resposta = await apiFetch(`/motorista/${motorista.id}/remover`, {
                method: "DELETE",
            });

            if (!resposta.ok) {
                const corpo = await resposta.json().catch(() => null);
                const mensagem = Array.isArray(corpo?.message) ? corpo.message.join(". ") : corpo?.message;
                throw new Error(mensagem || corpo?.error || "Não foi possível remover o motorista");
            }

            if (aberto?.id === motorista.id) descartar("fechar");

            setRecarregar((n) => n + 1);
            setFeedBack({
                aberto: true,
                tipo: "sucesso",
                mensagem: "Motorista removido com sucesso!",
            });
        } catch (error) {
            setFeedBack({
                aberto: true,
                tipo: "erro",
                mensagem: error instanceof Error ? error.message : "Não foi possível remover o motorista",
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
                    <h1>Motoristas</h1>
                    <p>Gerencie os motoristas da frota e acompanhe a validade das CNHs</p>
                </div>

                <div className="motoristas-header-acoes display-flex">
                    <input
                        ref={inputArquivo}
                        type="file"
                        accept=".xlsx,.xls,.xlsm,.xlsb,.ods,.csv"
                        hidden
                        onChange={importar}
                    />

                    <button
                        type="button"
                        className="btn_export_import"
                        onClick={() => inputArquivo.current?.click()}
                        disabled={importando !== null}
                    >
                        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                            <path d="M8 11V2M4.5 5.5 8 2l3.5 3.5M2 11v3h12v-3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        {importando ?? "Importar planilha"}
                    </button>

                    <button
                        type="button"
                        className="btn_export_import"
                        onClick={exportar}
                        disabled={carregando || filtrados.length === 0}
                    >
                        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                            <path d="M8 2v9M4.5 7.5 8 11l3.5-3.5M2 11v3h12v-3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        Exportar planilha
                    </button>

                    <button
                        type="button"
                        className="motoristas-criar btn-cs-primaria-grad"
                        onClick={() => setCadastrando(true)}
                    >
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
                        placeholder="Buscar por nome, matrícula, CPF ou CNH"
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
                            <th scope="col">CPF</th>
                            <th scope="col">Matrícula</th>
                            <th scope="col">Registro da CNH</th>
                            <th scope="col">Categoria</th>
                            <th scope="col">Validade</th>
                            <th scope="col">Situação da CNH</th>
                            <th scope="col" className="motoristas-col-acoes">Ações</th>
                        </tr>
                    </thead>

                    <tbody>
                        {!carregando && !erro && visiveis.map((m) => {
                            const situacao = situacaoCnh(m.validade);

                            return (
                                <tr key={m.id}>
                                    <td data-label="Motorista" className="motoristas-nome">{m.nome.toUpperCase()}</td>
                                    <td data-label="CPF">{m.cpf ? mascaraCpf(m.cpf) : "—"}</td>
                                    <td data-label="Matrícula">{m.matricula ?? "—"}</td>
                                    <td data-label="Registro da CNH">{m.n_registro_cnh ?? "—"}</td>
                                    <td data-label="Categoria">{categorias(m.categoria)}</td>
                                    <td data-label="Validade">{data(m.validade)}</td>
                                    <td data-label="Situação da CNH">
                                        <span className={`cs-status ${CLASSE_SITUACAO[situacao.tipo]}`}>
                                            {situacao.rotulo}
                                        </span>
                                    </td>
                                    <td data-label="Ações" className="motoristas-col-acoes">
                                        <div className="motoristas-acoes">
                                            <button type="button" className="perigo" onClick={() => setRemovendo(m)}>
                                                Remover
                                            </button>
                                            <button type="button" className="detalhes" onClick={() => setAberto(m)}>
                                                Detalhes
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}

                        {carregando && (
                            <tr>
                                <td colSpan={8} className="motoristas-vazio">Carregando motoristas...</td>
                            </tr>
                        )}

                        {!carregando && erro && (
                            <tr>
                                <td colSpan={8} className="motoristas-vazio" role="alert">{erro}</td>
                            </tr>
                        )}

                        {!carregando && !erro && filtrados.length === 0 && (
                            <tr>
                                <td colSpan={8} className="motoristas-vazio">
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

            {aberto && (
                <>
                    <div className="veiculos-fundo" onClick={() => sairDaEdicao("fechar")} />
                    <aside className="veiculos-cortina" role="dialog" aria-modal="true" aria-label={`Detalhes de ${aberto.nome}`}>
                        <div className="veiculos-cortina-topo display-flex">
                            <div>
                                <h2>{aberto.nome}</h2>
                                <p>{aberto.matricula ?? "Sem matrícula"} · {situacaoCnh(aberto.validade).rotulo}</p>
                            </div>
                            <div className="veiculos-cortina-acoes display-flex">
                                {!editando && (
                                    <button type="button" className="veiculos-editar" onClick={() => setEditando(true)}>
                                        Editar
                                    </button>
                                )}
                                <button type="button" onClick={() => sairDaEdicao("fechar")} aria-label="Fechar">
                                    Fechar
                                </button>
                            </div>
                        </div>

                        {editando ? (
                            <FormEdicaoMotorista
                                key={aberto.id}
                                motorista={aberto}
                                aoMudarAlteracao={setAlterado}
                                aoCancelar={() => sairDaEdicao("cancelar")}
                                aoSalvar={() => {
                                    descartar("cancelar");
                                    setRecarregar((n) => n + 1);
                                    setFeedBack({ aberto: true, tipo: "sucesso", mensagem: "Motorista atualizado com sucesso!" });
                                }}
                            />
                        ) : (
                            ([["Dados pessoais", dadosPessoais(aberto)], ["Habilitação (CNH)", habilitacao(aberto)]] as [string, Item[]][]).map(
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
                            )
                        )}
                    </aside>
                </>
            )}

            <ModalCadastrarMotorista
                aberto={cadastrando}
                aoFechar={() => setCadastrando(false)}
                aoCadastrar={(nome) => {
                    setCadastrando(false);
                    setRecarregar((n) => n + 1);
                    setFeedBack({
                        aberto: true,
                        tipo: "sucesso",
                        mensagem: `${nome} foi cadastrado como motorista da frota.`,
                    });
                }}
            />

            <ModalConfirmacao
                aberto={removendo !== null}
                perigo
                carregando={carregandoAcao}
                titulo="Remover motorista?"
                mensagem={
                    <>
                        <strong>{removendo?.nome}</strong> será removido da frota e todos os dados
                        cadastrados dele serão apagados. Essa ação não pode ser desfeita.
                    </>
                }
                textoConfirmar="Remover"
                aoCancelar={() => setRemovendo(null)}
                aoConfirmar={async () => {
                    if (removendo) await remover(removendo);
                }}
            />

            <ModalConfirmacao
                aberto={descarte !== null}
                perigo
                carregando={false}
                titulo="Descartar alterações?"
                mensagem="As alterações que você fez não foram salvas."
                textoConfirmar="Descartar"
                aoCancelar={() => setDescarte(null)}
                aoConfirmar={async () => {
                    if (descarte) descartar(descarte);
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