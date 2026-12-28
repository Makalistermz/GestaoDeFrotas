import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useSearchParams } from "react-router";
import Paginacao from "../components/paginacao";
import "../css/veiculos.css";
import { apiFetch } from "../service/api";
import ModalConfirmacao from "../components/modalConfirmacao";
import ModalFeedback from "../components/modalFeedback";
import ModalCadastroVeiculos from "../components/modalCadastroVeiculos";
import FormEdicaoVeiculo from "../components/formEdicaoVeiculo";
import { imprimirQrCodes } from "../utils/imprimirQrCodes";
import { exportarPlanilha, lerPlanilha, type VeiculoPlanilha } from "../utils/planilhaVeiculos";

type Status = "em_dia" | "atencao" | "vencida";

type Selecionado = { id: number; placa: string; nome: string };

const ROTULO_STATUS: Record<Status, string> = {
    em_dia: "Em dia",
    atencao: "Atenção",
    vencida: "Vencida",
};

interface ItemApi {
    id: number;
    nome_veiculo: string;
    placa_veiculo: string;
    manutencao: string;
    km_atual: number;
    proxima_manutencao_km: number;
    proxima_manutencao_data: string;
    status: Status;
    n_do_auto: string | null;
}

interface RespostaApi {
    itens: ItemApi[];
    total: number;
    pagina: number;
    limite: number;
}

interface Veiculo {
    id: number;
    veiculo: string;
    placa: string;
    tipoManutencao: string;
    kmAtual: number;
    proximaKm: number;
    proximaData: string;
    status: Status;
    numeroAuto?: string | null;
    marca?: string;
    modelo?: string;
    tipoVeiculo?: string;
    cor?: string;
    anoFabricacao?: number;
    exercicio?: number;
    secretaria?: string;
    categoriaMinimaCnh?: string;
    renavam?: string;
    chassi?: string;
    numeroCrv?: string;
    numeroSegurancaCrv?: string;
    codigoSegurancaCrv?: string;
    motor?: string;
    potenciaCilindrada?: string;
    carroceria?: string;
    // A cortina de detalhes usa os campos abaixo, que a listagem não traz
    dataUltimaManutencao?: string;
    kmManutencao?: number;
    intervaloKm?: number;
    intervaloMeses?: number;
    observacoes?: string;
    dataInfracao?: string;
    codigoRenainf?: string;
    dataEmissao?: string;
    motorista?: string;
    vencimento?: string;
}

const paraVeiculo = (i: ItemApi): Veiculo => ({
    id: i.id,
    veiculo: i.nome_veiculo,
    placa: i.placa_veiculo,
    tipoManutencao: i.manutencao,
    kmAtual: Number(i.km_atual),
    proximaKm: Number(i.proxima_manutencao_km),
    proximaData: i.proxima_manutencao_data,
    status: i.status,
    numeroAuto: i.n_do_auto,
});

interface DetalheApi {
    ultima_manutencao_data: string | null;
    ultima_manutencao_km: number | null;
    intervalo_km: number | null;
    intervalo_meses: number | null;
    observacoes: string | null;
    n_do_auto: string | null;
    data_infracao: string | null;
    cod_renainf: string | null;
    data_emissao: string | null;
    motorista: string | null;
    vencimento: string | null;
    marca_veiculo: string | null;
    modelo: string | null;
    tipo_veiculo: string | null;
    cor: string | null;
    ano_fabricacao_veiculo: number | null;
    exercicio: number | null;
    secretaria: string | null;
    categoria_minima_cnh: string | null;
    renavam: string | null;
    chassi: string | null;
    n_crv: string | null;
    n_seguranca_crv: string | null;
    cod_seguranca_crv: string | null;
    motor: string | null;
    potencia_cilindrada: string | null;
    carroceria: string | null;
}

// null/undefined vira undefined (Number(null) daria 0)
const numero = (n: number | null | undefined) => (n == null ? undefined : Number(n));

const paraDetalhes = (d: DetalheApi): Partial<Veiculo> => ({
    dataUltimaManutencao: d.ultima_manutencao_data ?? undefined,
    kmManutencao: numero(d.ultima_manutencao_km),
    intervaloKm: numero(d.intervalo_km),
    intervaloMeses: numero(d.intervalo_meses),
    observacoes: d.observacoes ?? undefined,
    numeroAuto: d.n_do_auto,
    dataInfracao: d.data_infracao ?? undefined,
    codigoRenainf: d.cod_renainf ?? undefined,
    dataEmissao: d.data_emissao ?? undefined,
    motorista: d.motorista ?? undefined,
    vencimento: d.vencimento ?? undefined,
    marca: d.marca_veiculo ?? undefined,
    modelo: d.modelo ?? undefined,
    tipoVeiculo: d.tipo_veiculo ?? undefined,
    cor: d.cor ?? undefined,
    anoFabricacao: numero(d.ano_fabricacao_veiculo),
    exercicio: numero(d.exercicio),
    secretaria: d.secretaria ?? undefined,
    categoriaMinimaCnh: d.categoria_minima_cnh ?? undefined,
    renavam: d.renavam ?? undefined,
    chassi: d.chassi ?? undefined,
    numeroCrv: d.n_crv ?? undefined,
    numeroSegurancaCrv: d.n_seguranca_crv ?? undefined,
    codigoSegurancaCrv: d.cod_seguranca_crv ?? undefined,
    motor: d.motor ?? undefined,
    potenciaCilindrada: d.potencia_cilindrada ?? undefined,
    carroceria: d.carroceria ?? undefined,
});

// Usa só os 10 primeiros caracteres (AAAA-MM-DD) para evitar erro de fuso
const data = (iso?: string) =>
    iso ? iso.slice(0, 10).split("-").reverse().join("/") : "—";

const km = (n?: number) => (n === undefined ? "—" : `${n.toLocaleString("pt-BR")} km`);

type Item = [rotulo: string, valor: string];

export default function Veiculos() {
    const [searchParams] = useSearchParams();
    const buscaUrl = searchParams.get("busca") ?? "";

    const [busca, setBusca] = useState(buscaUrl);
    const [buscaAplicada, setBuscaAplicada] = useState(buscaUrl.trim());
    const [status, setStatus] = useState<"Todos" | Status>("Todos");
    const [pagina, setPagina] = useState(1);
    const [porPagina, setPorPagina] = useState(10);

    useEffect(() => {
        if (!buscaUrl) return;
        setBusca(buscaUrl);
        setBuscaAplicada(buscaUrl.trim());
        setStatus("Todos");
        setPagina(1);
    }, [buscaUrl]);

    const [veiculos, setVeiculos] = useState<Veiculo[]>([]);
    const [carregandoDetalhes, setCarregandoDetalhes] = useState(false);
    const [erroDetalhes, setErroDetalhes] = useState<string | null>(null);
    const [total, setTotal] = useState(0);
    const [carregando, setCarregando] = useState(true);
    const [recarregar, setRecarregar] = useState(0); // muda para refazer a busca (ex.: depois de excluir)
    const [erro, setErro] = useState<string | null>(null);

    const [aberto, setAberto] = useState<Veiculo | null>(null);
    const [excluindo, setExcluindo] = useState<Veiculo | null>(null);
    const [carregandoExclusao, setCarregandoExclusao] = useState(false);
    const [modalCadastroAberto, setModalCadastroAberto] = useState(false);

    const [editando, setEditando] = useState(false);
    const [alterado, setAlterado] = useState(false);
    const [descarte, setDescarte] = useState<"cancelar" | "fechar" | null>(null);

    const [escolherParaGerarQrCode, setEscolherParaGerarQrCode] = useState(false);
    const [selecionados, setSelecionados] = useState<Selecionado[]>([]);

    const inputArquivo = useRef<HTMLInputElement>(null);
    const [importando, setImportando] = useState<string | null>(null); // texto de progresso
    const [exportando, setExportando] = useState<string | null>(null);

    const [feedback, setFeedBack] = useState({
        aberto: false,
        tipo: "erro" as "erro" | "sucesso",
        mensagem: "",
    });

    // Espera 400 ms depois da última tecla antes de buscar
    useEffect(() => {
        const t = setTimeout(() => {
            setBuscaAplicada(busca.trim());
            setPagina(1);
        }, 400);
        return () => clearTimeout(t);
    }, [busca]);

    useEffect(() => {
        const controle = new AbortController();
        setCarregando(true);
        setErro(null);

        const params = new URLSearchParams({ pagina: String(pagina), limite: String(porPagina) });
        if (buscaAplicada) params.set("busca", buscaAplicada);
        if (status !== "Todos") params.set("status", status);

        apiFetch(`/veiculos?${params}`, { signal: controle.signal })
            .then(async (r) => {
                if (!r.ok) {
                    const corpo = await r.json().catch(() => null);
                    throw new Error(corpo?.message ?? "Não foi possível carregar os veículos.");
                }
                return r.json() as Promise<RespostaApi>;
            })
            .then((d) => {
                setVeiculos(d.itens.map(paraVeiculo));
                setTotal(d.total);
            })
            .catch((e: Error) => {
                if (e.name !== "AbortError") setErro(e.message);
            })
            .finally(() => {
                if (!controle.signal.aborted) setCarregando(false);
            });

        return () => controle.abort();
    }, [pagina, porPagina, buscaAplicada, status, recarregar]);

    const totalPaginas = Math.max(1, Math.ceil(total / porPagina));

    const idsDaPagina = veiculos.map((v) => v.id);
    const marcadosNaPagina = veiculos.filter((v) => selecionados.some((s) => s.id === v.id)).length;
    const todosMarcados = veiculos.length > 0 && marcadosNaPagina === veiculos.length;

    function alternarTodos(marcar: boolean) {
        setSelecionados((atual) => {
            const deOutrasPaginas = atual.filter((s) => !idsDaPagina.includes(s.id));
            const daPagina = veiculos.map((v) => ({ id: v.id, placa: v.placa, nome: v.veiculo }));
            return marcar ? [...deOutrasPaginas, ...daPagina] : deOutrasPaginas;
        });
    }

    function alternarVeiculo(v: Veiculo, marcar: boolean) {
        setSelecionados((atual) =>
            marcar
                ? [...atual, { id: v.id, placa: v.placa, nome: v.veiculo }]
                : atual.filter((s) => s.id !== v.id)
        );
    }

    function criarVeiculo() {
        setModalCadastroAberto(true);
    };

    async function excluirVeiculo(veiculoId: number) {
        setCarregandoExclusao(true);

        try {
            const resposta = await apiFetch(`/veiculos/${veiculoId}`, {
                method: "DELETE",
            });

            if (!resposta.ok) {
                // Só lê o corpo quando deu erro: no sucesso a resposta pode vir vazia
                const corpo = await resposta.json().catch(() => null);
                const mensagem = Array.isArray(corpo?.message) ? corpo.message.join(". ") : corpo?.message;
                throw new Error(mensagem || corpo?.error || "Não foi possível excluir o veículo");
            }
            
            setSelecionados((atual) => atual.filter((s) => s.id !== veiculoId));

            // Se era o último item da página, volta uma página; senão, recarrega a atual
            if (veiculos.length === 1 && pagina > 1) {
                setPagina((p) => p - 1);
            } else {
                setRecarregar((n) => n + 1);
            }

            setFeedBack({
                aberto: true,
                tipo: "sucesso",
                mensagem: "Veículo excluído com sucesso!",
            });
        } catch (error) {
            setFeedBack({
                aberto: true,
                tipo: "erro",
                mensagem: error instanceof Error ? error.message : "Não foi possível excluir o veículo",
            });
        } finally {
            setExcluindo(null);
            setCarregandoExclusao(false);
        }
    }

    const idAberto = aberto?.id;

    useEffect(() => {
        if (idAberto === undefined) return;
        const controle = new AbortController();

        const carregarDetalhesVeiculo = async () => {
            setCarregandoDetalhes(true);
            setErroDetalhes(null);

            try {
                const resposta = await apiFetch(`/veiculos/${idAberto}`, { signal: controle.signal });
                const resultado = await resposta.json().catch(() => null);

                if (!resposta.ok || !resultado) {
                    throw new Error(resultado?.message || "Não foi possível obter os detalhes do veículo");
                }

                if (controle.signal.aborted) return;

                setAberto((atual) =>
                    atual?.id === idAberto
                        ? { ...atual, ...paraVeiculo(resultado), ...paraDetalhes(resultado) }
                        : atual
                );
            } catch (error) {
                if (controle.signal.aborted) return;
                setErroDetalhes(error instanceof Error ? error.message : "Não foi possível obter os detalhes do veículo");
            } finally {
                if (!controle.signal.aborted) setCarregandoDetalhes(false);
            }
        };

        void carregarDetalhesVeiculo();
        return () => controle.abort();
    }, [idAberto, recarregar]);

    const manutencao = (v: Veiculo): Item[] => [
        ["Tipo de manutenção", v.tipoManutencao],
        ["Data da última manutenção", data(v.dataUltimaManutencao)],
        ["Km da manutenção", km(v.kmManutencao)],
        ["Km atual", km(v.kmAtual)],
        ["Intervalo (Km)", km(v.intervaloKm)],
        ["Intervalo (meses)", v.intervaloMeses === undefined ? "—" : `${v.intervaloMeses} meses`],
        ["Próxima manutenção (Km)", km(v.proximaKm)],
        ["Próxima manutenção (data)", data(v.proximaData)],
        ["Observações", v.observacoes || "—"],
    ];

    const infracao = (v: Veiculo): Item[] => [
        ["Nº do Auto", v.numeroAuto || "—"],
        ["Data da infração", data(v.dataInfracao)],
        ["Cód. RENAINF", v.codigoRenainf || "—"],
        ["Data da emissão", data(v.dataEmissao)],
        ["Motorista", v.motorista || "—"],
        ["Vencimento", data(v.vencimento)],
    ];

    // Para números de documento não dá para usar toLocaleString (viraria "1.234.567")
    const texto = (v?: string | number | null) => (v === undefined || v === null || v === "" ? "—" : String(v));

    const identificacao = (v: Veiculo): Item[] => [
        ["Marca", texto(v.marca)],
        ["Modelo", texto(v.modelo)],
        ["Tipo de veículo", texto(v.tipoVeiculo)],
        ["Cor", texto(v.cor)],
        ["Ano de fabricação", texto(v.anoFabricacao)],
        ["Exercício", texto(v.exercicio)],
        ["Secretaria", texto(v.secretaria)],
        ["Categoria mínima da CNH", v.categoriaMinimaCnh ? v.categoriaMinimaCnh.toUpperCase() : "—"],
    ];

    const documentacao = (v: Veiculo): Item[] => [
        ["Renavam", texto(v.renavam)],
        ["Chassi", texto(v.chassi)],
        ["Nº do CRV", texto(v.numeroCrv)],
        ["Nº de segurança do CRV", texto(v.numeroSegurancaCrv)],
        ["Cód. de segurança do CRV", texto(v.codigoSegurancaCrv)],
    ];

    const motorizacao = (v: Veiculo): Item[] => [
        ["Motor", texto(v.motor)],
        ["Potência / cilindrada", texto(v.potenciaCilindrada)],
        ["Carroceria", texto(v.carroceria)],
    ];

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
    
    async function gerarQrCode() {
        try {
            await imprimirQrCodes(
                selecionados.map((s) => ({ conteudo: s.placa, legenda: s.placa }))
            );

            setEscolherParaGerarQrCode(false);
        } catch (e) {
            setFeedBack({
                aberto: true,
                tipo: "erro",
                mensagem: e instanceof Error ? e.message : "Não foi possível gerar os QR Codes.",
            });
        }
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

                const resposta = await apiFetch("/veiculos", {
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

            const resumo = `${criados} ${criados === 1 ? "veículo importado" : "veículos importados"}.`;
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

    async function exportar() {
        setExportando("Buscando veículos...");

        try {
            const lerJson = async <T,>(caminho: string): Promise<T> => {
                const resposta = await apiFetch(caminho);
                const corpo = await resposta.json().catch(() => null);
                if (!resposta.ok || !corpo) {
                    throw new Error(corpo?.message ?? "Não foi possível carregar os veículos.");
                }
                return corpo as T;
            };

            // 1) Todas as páginas da busca atual (o back limita a 50 por página)
            const params = new URLSearchParams({ limite: "50" });
            if (buscaAplicada) params.set("busca", buscaAplicada);
            if (status !== "Todos") params.set("status", status);

            const ids: number[] = [];
            for (let p = 1; ; p++) {
                params.set("pagina", String(p));
                const resposta = await lerJson<RespostaApi>(`/veiculos?${params}`);
                ids.push(...resposta.itens.map((i) => i.id));
                if (resposta.itens.length === 0 || ids.length >= resposta.total) break;
            }

            // 2) Detalhe de cada veículo, 5 por vez
            const completos: VeiculoPlanilha[] = new Array(ids.length);
            let proximo = 0;
            let prontos = 0;

            const trabalhar = async () => {
                while (proximo < ids.length) {
                    const i = proximo++;
                    completos[i] = await lerJson<VeiculoPlanilha>(`/veiculos/${ids[i]}`);
                    setExportando(`Exportando ${++prontos} de ${ids.length}...`);
                }
            };
            await Promise.all(Array.from({ length: Math.min(5, ids.length) }, trabalhar));

            exportarPlanilha(completos, (s) => ROTULO_STATUS[s as Status] ?? s);
        } catch (error) {
            setFeedBack({
                aberto: true,
                tipo: "erro",
                mensagem: error instanceof Error ? error.message : "Não foi possível exportar a planilha.",
            });
        } finally {
            setExportando(null);
        }
    }

    return (
        <div className="veiculos cs-fade-in">
            <header className="veiculos-header display-flex">
                <div>
                    <h1>Veículos</h1>
                    <p>Acompanhe manutenções e infrações da frota</p>
                </div>
                <div>
                    <div className="acoes_header_veiculos display-flex" style={{ gap: "10px" }}>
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
                            disabled={carregando || total === 0 || exportando !== null}
                        >
                            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                                <path d="M8 2v9M4.5 7.5 8 11l3.5-3.5M2 11v3h12v-3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                            {exportando ?? "Exportar planilha"}
                        </button>

                        <button 
                            type="button" 
                            className="gerar-qr_code btn-cs-contorno" 
                            onClick={() => setEscolherParaGerarQrCode(true)}
                        >
                            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                                <path d="M2 2h2v2H2z"/>
                                <path d="M6 0v6H0V0zM5 1H1v4h4zM4 12H2v2h2z"/>
                                <path d="M6 10v6H0v-6zm-5 1v4h4v-4zm11-9h2v2h-2z"/>
                                <path d="M10 0v6h6V0zm5 1v4h-4V1zM8 1V0h1v2H8v2H7V1zm0 5V4h1v2zM6 8V7h1V6h1v2h1V7h5v1h-4v1H7V8zm0 0v1H2V8H1v1H0V7h3v1zm10 1h-1V7h1zm-1 0h-1v2h2v-1h-1zm-4 0h2v1h-1v1h-1zm2 3v-1h-1v1h-1v1H9v1h3v-2zm0 0h3v1h-2v1h-1zm-4-1v1h1v-2H7v1z"/>
                                <path d="M7 12h1v3h4v1H7zm9 2v2h-3v-1h2v-1z"/>
                            </svg>
                            Gerar QR Code
                        </button>
                        <button type="button" className="veiculos-criar btn-cs-primaria-grad" onClick={criarVeiculo}>
                            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                                <path d="M8 2v12M2 8h12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                            </svg>
                            Novo veículo
                        </button>
                    </div>
                </div>
            </header>

            <main className="veiculos-card">
                <div className="veiculos-toolbar display-flex">
                    <input
                        type="search"
                        className="veiculos-busca"
                        placeholder="Buscar por veículo, placa ou manutenção"
                        aria-label="Buscar veículos"
                        value={busca}
                        onChange={(e) => setBusca(e.target.value)}
                    />
                    <select
                        className="veiculos-filtro"
                        aria-label="Filtrar por status"
                        value={status}
                        onChange={(e) => {
                            setStatus(e.target.value as "Todos" | Status);
                            setPagina(1);
                        }}
                    >
                        <option value="Todos">Todos os status</option>
                        <option value="em_dia">Em dia</option>
                        <option value="atencao">Atenção</option>
                        <option value="vencida">Vencida</option>
                    </select>
                </div>

                <table className="veiculos-tabela">
                    <thead>
                        <tr>
                            <th scope="col">
                                {escolherParaGerarQrCode && (
                                    <input
                                        type="checkbox"
                                        aria-label="Marcar todos os veículos desta página"
                                        checked={todosMarcados}
                                        disabled={carregando || erro !== null}
                                        ref={(el) => {
                                            // traço quando só alguns estão marcados
                                            if (el) el.indeterminate = marcadosNaPagina > 0 && !todosMarcados;
                                        }}
                                        onChange={(e) => alternarTodos(e.target.checked)}
                                    />
                                )}
                                {escolherParaGerarQrCode ? "Todos os veículos" : "Veículo"}
                            </th>
                            <th scope="col">Placa</th>
                            <th scope="col">Manutenção</th>
                            <th scope="col">Km atual</th>
                            <th scope="col">Próx. (Km)</th>
                            <th scope="col">Próx. (data)</th>
                            <th scope="col">Status</th>
                            <th scope="col" className="veiculos-col-acoes">Ações</th>
                        </tr>
                    </thead>

                    <tbody>
                        {!carregando && !erro && veiculos.map((v) => (
                            <tr key={v.id}>
                                <td data-label="Veículo" className="veiculos-nome">
                                    {escolherParaGerarQrCode && (
                                        <input
                                            type="checkbox"
                                            aria-label={`Selecionar ${v.veiculo}, placa ${v.placa}`}
                                            checked={selecionados.some((s) => s.id === v.id)}
                                            onChange={(e) => alternarVeiculo(v, e.target.checked)}
                                        />
                                    )}
                                    {v.veiculo}
                                    {v.numeroAuto && <span className="cs-status erro veiculos-multa">Multa</span>}
                                </td>
                                <td data-label="Placa">{v.placa}</td>
                                <td data-label="Manutenção">{v.tipoManutencao}</td>
                                <td data-label="Km atual">{km(v.kmAtual)}</td>
                                <td data-label="Próx. (Km)">{km(v.proximaKm)}</td>
                                <td data-label="Próx. (data)">{data(v.proximaData)}</td>
                                <td data-label="Status">
                                    <span
                                        className={`cs-status ${
                                            v.status === "em_dia"
                                                ? "sucesso"
                                                : v.status === "atencao"
                                                    ? "aviso"
                                                    : "erro"
                                        }`}
                                    >
                                        {ROTULO_STATUS[v.status]}
                                    </span>
                                </td>
                                <td data-label="Ações" className="veiculos-col-acoes">
                                    <div className="veiculos-acoes">
                                        <button type="button" onClick={() => setAberto(v)}>
                                            Detalhes
                                        </button>
                                        <button type="button" className="btn-excluir" onClick={() => setExcluindo(v)}>
                                            Excluir
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}

                        {carregando && (
                            <tr>
                                <td colSpan={8} className="veiculos-vazio">Carregando veículos...</td>
                            </tr>
                        )}

                        {!carregando && erro && (
                            <tr>
                                <td colSpan={8} className="veiculos-vazio" role="alert">{erro}</td>
                            </tr>
                        )}

                        {!carregando && !erro && veiculos.length === 0 && (
                            <tr>
                                <td colSpan={8} className="veiculos-vazio">
                                    Nenhum veículo encontrado.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>

                <Paginacao
                    paginaAtual={pagina}
                    totalPaginas={totalPaginas}
                    totalItens={total}
                    porPagina={porPagina}
                    aoMudarPagina={setPagina}
                    aoMudarPorPagina={(quantidade) => {
                        setPorPagina(quantidade);
                        setPagina(1);
                    }}
                    nomeSingular="veículo"
                    nomePlural="veículos"
                />
            </main>

            { escolherParaGerarQrCode && (
                <footer className="roda_pe-botoes-qr_code">
                    <button
                        type="button"
                        className="btn-qr_code btn-cs-destaque"
                        onClick={() => {
                            setEscolherParaGerarQrCode(false);
                            setSelecionados([]);
                        }}
                    >
                        Cancelar
                    </button>

                    <button
                        type="button"
                        className="btn-qr_code btn-cs-primaria-grad"
                        disabled={selecionados.length === 0}
                        onClick={gerarQrCode}
                    >
                        Criar ({selecionados.length})
                    </button>
                </footer>
            )}

            {aberto && (
                <>
                    <div className="veiculos-fundo" onClick={() => sairDaEdicao("fechar")} />
                    <aside className="veiculos-cortina" role="dialog" aria-modal="true" aria-label={`Detalhes de ${aberto.veiculo}`}>
                        <div className="veiculos-cortina-topo display-flex">
                            <div>
                                <h2>{aberto.veiculo}</h2>
                                <p>{aberto.placa} · {ROTULO_STATUS[aberto.status]}</p>
                            </div>
                            <div className="veiculos-cortina-acoes display-flex">
                                {!editando && (
                                    <button
                                        type="button"
                                        className="veiculos-editar"
                                        disabled={carregandoDetalhes || erroDetalhes !== null}
                                        onClick={() => setEditando(true)}
                                    >
                                        Editar
                                    </button>
                                )}
                                <button type="button" onClick={() => sairDaEdicao("fechar")} aria-label="Fechar">
                                    Fechar
                                </button>
                            </div>
                        </div>

                        {editando ? (
                            <FormEdicaoVeiculo
                                veiculo={aberto}
                                aoMudarAlteracao={setAlterado}
                                aoCancelar={() => sairDaEdicao("cancelar")}
                                aoSalvar={() => {
                                    descartar("cancelar");
                                    setRecarregar((n) => n + 1);
                                    setFeedBack({ aberto: true, tipo: "sucesso", mensagem: "Veículo atualizado com sucesso!" });
                                }}
                            />
                        ) : (
                            ([
                                ["Identificação", identificacao(aberto)],
                                ["Documentação", documentacao(aberto)],
                                ["Motorização", motorizacao(aberto)],
                                ["Manutenção", manutencao(aberto)],
                                ["Infração", infracao(aberto)],
                            ] as [string, Item[]][]).map(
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

            <canvas id="canvas"></canvas>

            <ModalConfirmacao
                aberto={excluindo !== null}
                perigo
                carregando={carregandoExclusao}
                titulo="Excluir veículo?"
                mensagem={<>O veículo <strong>{excluindo?.veiculo}</strong> e o histórico dele serão apagados. Essa ação não pode ser desfeita.</>}
                textoConfirmar="Excluir"
                aoCancelar={() => setExcluindo(null)}
                aoConfirmar={async () => {
                    if (excluindo) await excluirVeiculo(excluindo.id);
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
                    }))
                }}
            />

            <ModalCadastroVeiculos 
                aberto={modalCadastroAberto}
                aoFechar={() => setModalCadastroAberto(false)}
            />
        </div>
    );
}