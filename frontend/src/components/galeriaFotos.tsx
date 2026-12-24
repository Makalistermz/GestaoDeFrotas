import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { MouseEvent, PointerEvent, WheelEvent } from "react";
import { apiFetch } from "../service/api";
import "./css/galeriaFotos.css";

export interface Foto {
    id: number;
    mime_type: string;
    criado_em: string | null;
}

interface Arquivo {
    url?: string;
    falhou?: boolean;
}

type Arquivos = Record<number, Arquivo>;

// A rota exige login, então cada foto é baixada pelo apiFetch e vira um blob local.
// A miniatura e o visualizador usam o mesmo endereço (baixa uma vez só).
function useArquivos(fotos: Foto[]) {
    const [arquivos, setArquivos] = useState<Arquivos>({});

    useEffect(() => {
        const controle = new AbortController();
        const urls: string[] = [];
        setArquivos({});

        fotos.forEach(async ({ id }) => {
            try {
                const r = await apiFetch(`/checklist/avarias/fotos/${id}`, { 
                    signal: controle.signal 
                });

                if (!r.ok) throw new Error("Foto indisponível");

                const blob = await r.blob();

                if (controle.signal.aborted) return;

                const url = URL.createObjectURL(blob);
                urls.push(url);

                setArquivos((a) => ({ ...a, [id]: { url } }));

            } catch {
                if (!controle.signal.aborted) setArquivos((a) => ({ ...a, [id]: { falhou: true } }));
            }
        });

        return () => {
            controle.abort();
            urls.forEach((url) => URL.revokeObjectURL(url));
        };
    }, [fotos]);

    return arquivos;
}

const ZOOM_MAX = 5;
const INICIAL = { escala: 1, x: 0, y: 0, giro: 0 };

const caminhos = {
    fechar: "M6 6l12 12M18 6L6 18",
    anterior: "M15 5l-7 7 7 7",
    proxima: "M9 5l7 7-7 7",
    mais: "M12 5v14M5 12h14",
    menos: "M5 12h14",
    girar: "M20 11a8 8 0 10-2.3 6M20 5v6h-6",
    baixar: "M12 4v11m-5-5l5 5 5-5M5 20h14",
};

const Icone = ({ nome }: { nome: keyof typeof caminhos }) => (
    <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d={caminhos[nome]} />
    </svg>
);

interface VisualizadorProps {
    fotos: Foto[];
    arquivos: Arquivos;
    inicial: number;
    titulo: string;
    aoFechar: () => void;
}

function Visualizador({ fotos, arquivos, inicial, titulo, aoFechar }: VisualizadorProps) {
    const [indice, setIndice] = useState(inicial);
    const [vista, setVista] = useState(INICIAL);
    const [arrastando, setArrastando] = useState(false);

    const dialogo = useRef<HTMLDialogElement>(null);
    const palco = useRef<HTMLDivElement>(null);
    const imagem = useRef<HTMLImageElement>(null);
    const dedos = useRef(new Map<number, { x: number; y: number }>());
    const gesto = useRef({ x: 0, moveu: false, fundo: false });

    const foto = fotos[indice];
    const arquivo = arquivos[foto.id];
    const varias = fotos.length > 1;

    function irPara(novo: number) {
        setIndice((novo + fotos.length) % fotos.length);
        setVista(INICIAL);
    }

    // Impede que a imagem ampliada seja arrastada para fora da tela
    function limitar(v: typeof INICIAL) {
        const img = imagem.current;
        const area = palco.current;
        if (!img || !area) return v;

        const deitada = v.giro % 180 !== 0;
        const ajuste = ajusteDoGiro(v.giro);
        const largura = (deitada ? img.offsetHeight : img.offsetWidth) * ajuste * v.escala;
        const altura = (deitada ? img.offsetWidth : img.offsetHeight) * ajuste * v.escala;
        const maxX = Math.max(0, (largura - area.clientWidth) / 2);
        const maxY = Math.max(0, (altura - area.clientHeight) / 2);

        return {
            ...v,
            x: Math.min(maxX, Math.max(-maxX, v.x)),
            y: Math.min(maxY, Math.max(-maxY, v.y)),
        };
    }

    // Encolhe a foto girada em 90° para ela continuar cabendo no palco
    function ajusteDoGiro(giro: number) {
        const img = imagem.current;
        const area = palco.current;
        if (giro % 180 === 0 || !img || !area) return 1;
        return Math.min(1, area.clientWidth / img.offsetHeight, area.clientHeight / img.offsetWidth);
    }

    // Aplica o zoom mantendo parado o ponto que está sob o cursor (ou entre os dedos)
    function ampliar(fator: number, clienteX?: number, clienteY?: number) {
        const area = palco.current?.getBoundingClientRect();
        if (!area) return;
        const px = clienteX === undefined ? 0 : clienteX - area.left - area.width / 2;
        const py = clienteY === undefined ? 0 : clienteY - area.top - area.height / 2;

        setVista((v) => {
            const escala = Math.min(ZOOM_MAX, Math.max(1, v.escala * fator));
            const razao = escala / v.escala;
            if (escala === 1) return { ...v, escala, x: 0, y: 0 };
            return limitar({ ...v, escala, x: px - (px - v.x) * razao, y: py - (py - v.y) * razao });
        });
    }

    const girar = () => setVista((v) => ({ escala: 1, x: 0, y: 0, giro: v.giro + 90 }));

    // showModal prende o foco e fica acima de tudo, sem precisar de z-index
    useLayoutEffect(() => {
        const d = dialogo.current!;
        const rolagem = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        d.showModal();
        return () => {
            d.close();
            document.body.style.overflow = rolagem;
        };
    }, []);

    useEffect(() => {
        const aoTeclar = (e: KeyboardEvent) => {
            // O Esc fecha só o visualizador, não a cortina que está atrás
            if (e.key === "Escape") e.stopPropagation();
            if (e.key === "ArrowLeft" && varias) irPara(indice - 1);
            if (e.key === "ArrowRight" && varias) irPara(indice + 1);
            if (e.ctrlKey || e.metaKey) return;
            if (e.key === "+" || e.key === "=") ampliar(1.4);
            if (e.key === "-") ampliar(1 / 1.4);
            if (e.key === "0") setVista(INICIAL);
            if (e.key.toLowerCase() === "r") girar();
        };
        window.addEventListener("keydown", aoTeclar, true);
        return () => window.removeEventListener("keydown", aoTeclar, true);
    });

    function aoPressionar(e: PointerEvent<HTMLDivElement>) {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        dedos.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

        if (dedos.current.size === 1) {
            gesto.current = { x: e.clientX, moveu: false, fundo: e.target === e.currentTarget };
        } else {
            gesto.current.moveu = true;
        }

        setArrastando(true);
    }

    function aoMover(e: PointerEvent<HTMLDivElement>) {
        const antes = dedos.current.get(e.pointerId);
        if (!antes) return;
        const agora = { x: e.clientX, y: e.clientY };
        const outro = [...dedos.current].find(([id]) => id !== e.pointerId)?.[1];
        dedos.current.set(e.pointerId, agora);

        if (Math.abs(agora.x - gesto.current.x) > 5) gesto.current.moveu = true;

        if (outro) {
            const distanciaAntes = Math.hypot(antes.x - outro.x, antes.y - outro.y);
            const distanciaAgora = Math.hypot(agora.x - outro.x, agora.y - outro.y);

            if (distanciaAntes > 0) {
                ampliar(distanciaAgora / distanciaAntes, (agora.x + outro.x) / 2, (agora.y + outro.y) / 2);
            }
            
        } else if (vista.escala > 1) {
            setVista((v) => limitar({ ...v, x: v.x + agora.x - antes.x, y: v.y + agora.y - antes.y }));
        }
    }

    function aoSoltar(e: PointerEvent<HTMLDivElement>) {
        if (!dedos.current.delete(e.pointerId) || dedos.current.size > 0) return;
        setArrastando(false);

        // Deslizar para o lado troca de foto (só sem zoom)
        const dx = e.clientX - gesto.current.x;
        if (e.type === "pointerup" && vista.escala === 1 && varias && Math.abs(dx) > 60) {
            irPara(indice + (dx < 0 ? 1 : -1));
        }
    }

    const extensao = foto.mime_type.split("/")[1]?.replace("jpeg", "jpg") ?? "jpg";

    return (
        <dialog
            ref={dialogo}
            className="visualizador"
            aria-label={`Fotos do check-list ${titulo}`}
            onCancel={(e) => {
                e.preventDefault();
                aoFechar();
            }}
            onClose={() => {
                // Alguns navegadores fecham no segundo Esc mesmo com preventDefault
                if (!dialogo.current?.open) aoFechar();
            }}
        >
            <header className="visualizador-topo">
                <div className="visualizador-titulo">
                    <strong>{titulo}</strong>
                    <span aria-live="polite">
                        Foto {indice + 1} de {fotos.length}
                        {foto.criado_em &&
                            ` · ${new Date(foto.criado_em).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}`}
                    </span>
                </div>

                <div className="visualizador-acoes">
                    <button type="button" onClick={() => ampliar(1 / 1.4)} aria-label="Diminuir zoom" title="Diminuir zoom (-)">
                        <Icone nome="menos" />
                    </button>
                    <button type="button" className="visualizador-zoom" onClick={() => setVista(INICIAL)} title="Ajustar à tela (0)">
                        {Math.round(vista.escala * 100)}%
                    </button>
                    <button type="button" onClick={() => ampliar(1.4)} aria-label="Aumentar zoom" title="Aumentar zoom (+)">
                        <Icone nome="mais" />
                    </button>
                    <button type="button" onClick={girar} aria-label="Girar" title="Girar (R)">
                        <Icone nome="girar" />
                    </button>
                    {arquivo?.url && (
                        <a
                            href={arquivo.url}
                            download={`check-list-${titulo}-foto-${indice + 1}.${extensao}`}
                            aria-label="Baixar foto"
                            title="Baixar foto"
                        >
                            <Icone nome="baixar" />
                        </a>
                    )}
                    <button type="button" onClick={aoFechar} aria-label="Fechar" title="Fechar (Esc)">
                        <Icone nome="fechar" />
                    </button>
                </div>
            </header>

            <div className="visualizador-meio">
                <div
                    ref={palco}
                    className={`visualizador-palco ${vista.escala > 1 ? "ampliado" : ""}`}
                    onPointerDown={aoPressionar}
                    onPointerMove={aoMover}
                    onPointerUp={aoSoltar}
                    onPointerCancel={aoSoltar}
                    onWheel={(e: WheelEvent) => ampliar(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX, e.clientY)}
                    onDoubleClick={(e: MouseEvent) =>
                        vista.escala > 1 ? setVista((v) => ({ ...v, escala: 1, x: 0, y: 0 })) : ampliar(2.5, e.clientX, e.clientY)
                    }
                    onClick={() => {
                        // Clique no fundo (fora da foto) fecha
                        if (gesto.current.fundo && !gesto.current.moveu && vista.escala === 1) aoFechar();
                    }}
                >
                    {arquivo?.url ? (
                        <img
                            key={foto.id}
                            ref={imagem}
                            src={arquivo.url}
                            alt={`Foto ${indice + 1} do check-list`}
                            draggable={false}
                            style={{
                                transform: `translate(${vista.x}px, ${vista.y}px) scale(${vista.escala * ajusteDoGiro(vista.giro)}) rotate(${vista.giro}deg)`,
                                transition: arrastando ? "none" : undefined,
                            }}
                        />
                    ) : arquivo?.falhou ? (
                        <p role="alert">Não foi possível carregar esta foto.</p>
                    ) : (
                        <span className="visualizador-carregando" role="status" aria-label="Carregando foto" />
                    )}
                </div>

                {varias && (
                    <>
                        <button type="button" className="visualizador-seta esquerda" onClick={() => irPara(indice - 1)} aria-label="Foto anterior">
                            <Icone nome="anterior" />
                        </button>
                        <button type="button" className="visualizador-seta direita" onClick={() => irPara(indice + 1)} aria-label="Próxima foto">
                            <Icone nome="proxima" />
                        </button>
                    </>
                )}
            </div>

            {varias && (
                <nav className="visualizador-tiras" aria-label="Miniaturas">
                    {fotos.map((f, i) => (
                        <button
                            key={f.id}
                            type="button"
                            onClick={() => irPara(i)}
                            aria-label={`Ver foto ${i + 1}`}
                            aria-current={i === indice}
                        >
                            {arquivos[f.id]?.url && <img src={arquivos[f.id].url} alt="" />}
                        </button>
                    ))}
                </nav>
            )}
        </dialog>
    );
}

export default function GaleriaFotos({ fotos, titulo }: { fotos: Foto[]; titulo: string }) {
    const arquivos = useArquivos(fotos);
    const [aberta, setAberta] = useState<number | null>(null);

    if (fotos.length === 0) return <p className="checklists-sem-fotos">Nenhuma foto enviada.</p>;

    return (
        <>
            <div className="checklists-fotos">
                {fotos.map((foto, i) => {
                    const { url, falhou } = arquivos[foto.id] ?? {};

                    if (falhou) {
                        return <span key={foto.id} className="checklists-foto-aviso" role="alert">Não foi possível carregar a foto {i + 1}</span>;
                    }

                    if (!url) {
                        return <span key={foto.id} className="checklists-foto-aviso" aria-busy="true">Carregando...</span>;
                    }

                    return (
                        <button key={foto.id} type="button" className="checklists-miniatura" onClick={() => setAberta(i)} aria-label={`Ampliar foto ${i + 1}`}>
                            <img src={url} alt={`Foto ${i + 1} do check-list`} />
                        </button>
                    );
                })}
            </div>

            {aberta !== null && (
                <Visualizador fotos={fotos} arquivos={arquivos} inicial={aberta} titulo={titulo} aoFechar={() => setAberta(null)} />
            )}
        </>
    );
}