import "./css/paginacao.css";

const OPCOES_PADRAO = [10, 25, 50];

interface PaginacaoProps {
    paginaAtual: number;
    totalPaginas: number;
    totalItens: number;
    porPagina: number;
    aoMudarPagina: (pagina: number) => void;
    aoMudarPorPagina: (quantidade: number) => void;
    opcoesPorPagina?: number[];
    nomeSingular?: string;
    nomePlural?: string;
}

// Mostra a primeira, a última e as vizinhas da página atual: 1 … 4 5 6 … 12
const gerarPaginas = (atual: number, total: number) => {
    const paginas: (number | "...")[] = [];

    for (let p = 1; p <= total; p++) {
        if (p === 1 || p === total || Math.abs(p - atual) <= 1) {
            paginas.push(p);
        } else if (paginas[paginas.length - 1] !== "...") {
            paginas.push("...");
        }
    }

    return paginas;
};

export default function Paginacao({
    paginaAtual,
    totalPaginas,
    totalItens,
    porPagina,
    aoMudarPagina,
    aoMudarPorPagina,
    opcoesPorPagina = OPCOES_PADRAO,
    nomeSingular = "item",
    nomePlural = "itens",
}: PaginacaoProps) {
    const primeiro = totalItens === 0 ? 0 : (paginaAtual - 1) * porPagina + 1;
    const ultimo = Math.min(paginaAtual * porPagina, totalItens);

    return (
        <div className="paginacao">
            <p className="paginacao-resumo" aria-live="polite">
                Mostrando {primeiro}–{ultimo} de {totalItens}{" "}
                {totalItens === 1 ? nomeSingular : nomePlural}
            </p>

            <div className="paginacao-controles">
                <label className="paginacao-por-pagina">
                    Por página
                    <select
                        value={porPagina}
                        onChange={(e) => aoMudarPorPagina(Number(e.target.value))}
                    >
                        {opcoesPorPagina.map((opcao) => (
                            <option key={opcao} value={opcao}>{opcao}</option>
                        ))}
                    </select>
                </label>

                <nav className="paginacao-paginas" aria-label="Paginação">
                    <button
                        type="button"
                        aria-label="Página anterior"
                        disabled={paginaAtual === 1}
                        onClick={() => aoMudarPagina(paginaAtual - 1)}
                    >
                        ‹
                    </button>

                    {gerarPaginas(paginaAtual, totalPaginas).map((p, i) =>
                        p === "..." ? (
                            <span key={`reticencias-${i}`}>…</span>
                        ) : (
                            <button
                                key={p}
                                type="button"
                                className={p === paginaAtual ? "atual" : undefined}
                                aria-current={p === paginaAtual ? "page" : undefined}
                                onClick={() => aoMudarPagina(p)}
                            >
                                {p}
                            </button>
                        )
                    )}

                    <button
                        type="button"
                        aria-label="Próxima página"
                        disabled={paginaAtual === totalPaginas}
                        onClick={() => aoMudarPagina(paginaAtual + 1)}
                    >
                        ›
                    </button>
                </nav>
            </div>
        </div>
    );
}