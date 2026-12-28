import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import Icone from './icone';
import { apiFetch } from '../service/api';
import './css/buscaGlobal.css';

type BuscaGlobalProps = {
    telaPequena: boolean;
};

type VeiculoResultado = {
    id: number;
    nome_veiculo: string;
    placa_veiculo: string;
    status: 'em_dia' | 'atencao' | 'vencida';
};

type MotoristaResultado = {
    id: number;
    nome: string;
    matricula: string;
    situacao: 'valida' | 'atencao' | 'vencida';
};

const ROTULO_STATUS_VEICULO: Record<VeiculoResultado['status'], { texto: string; classe: string }> = {
    em_dia: { texto: 'Em dia', classe: 'sucesso' },
    atencao: { texto: 'Atenção', classe: 'aviso' },
    vencida: { texto: 'Vencida', classe: 'erro' },
};

const ROTULO_STATUS_CNH: Record<MotoristaResultado['situacao'], { texto: string; classe: string }> = {
    valida: { texto: 'Válida', classe: 'sucesso' },
    atencao: { texto: 'Atenção', classe: 'aviso' },
    vencida: { texto: 'Vencida', classe: 'erro' },
};

const MAX_POR_GRUPO = 5;

export default function BuscaGlobal({ telaPequena }: BuscaGlobalProps) {
    const navegar = useNavigate();
    const wrapperRef = useRef<HTMLDivElement>(null);

    const [termo, setTermo] = useState('');
    const [aberto, setAberto] = useState(false);
    const [buscando, setBuscando] = useState(false);
    const [veiculos, setVeiculos] = useState<VeiculoResultado[]>([]);
    const [motoristas, setMotoristas] = useState<MotoristaResultado[]>([]);
    const [erro, setErro] = useState<string | null>(null);

    const termoLimpo = termo.trim();

    useEffect(() => {
        if (termoLimpo.length < 2) {
            setVeiculos([]);
            setMotoristas([]);
            setErro(null);
            setBuscando(false);
            return;
        }

        const controle = new AbortController();
        const timer = setTimeout(async () => {
            setBuscando(true);
            setErro(null);

            try {
                const [resVeiculos, resMotoristas] = await Promise.allSettled([
                    apiFetch(
                        `/veiculos?busca=${encodeURIComponent(termoLimpo)}&limite=${MAX_POR_GRUPO}`,
                        { signal: controle.signal }
                    ),
                    apiFetch('/motorista', { signal: controle.signal }),
                ]);

                if (controle.signal.aborted) return;

                let encontrouResposta = false;

                if (resVeiculos.status === 'fulfilled' && resVeiculos.value.ok) {
                    encontrouResposta = true;
                    const corpo = (await resVeiculos.value.json()) as { itens?: VeiculoResultado[] };
                    setVeiculos(corpo.itens ?? []);
                } else {
                    setVeiculos([]);
                }

                if (resMotoristas.status === 'fulfilled' && resMotoristas.value.ok) {
                    encontrouResposta = true;
                    const lista = (await resMotoristas.value.json()) as MotoristaResultado[];
                    const filtro = termoLimpo.toLowerCase();
                    setMotoristas(
                        lista
                            .filter(
                                (m) =>
                                    m.nome.toLowerCase().includes(filtro) ||
                                    m.matricula.toLowerCase().includes(filtro)
                            )
                            .slice(0, MAX_POR_GRUPO)
                    );
                } else {
                    setMotoristas([]);
                }

                if (!encontrouResposta) {
                    setErro('Não foi possível realizar a busca.');
                }
            } catch {
                if (!controle.signal.aborted) {
                    setErro('Erro ao buscar.');
                }
            } finally {
                if (!controle.signal.aborted) {
                    setBuscando(false);
                }
            }
        }, 300);

        return () => {
            controle.abort();
            clearTimeout(timer);
        };
    }, [termoLimpo]);

    useEffect(() => {
        if (!aberto) return;

        function aoClicarFora(evento: MouseEvent) {
            if (wrapperRef.current && !wrapperRef.current.contains(evento.target as Node)) {
                setAberto(false);
            }
        }

        function aoTeclar(evento: KeyboardEvent) {
            if (evento.key === 'Escape') setAberto(false);
        }

        document.addEventListener('mousedown', aoClicarFora);
        document.addEventListener('keydown', aoTeclar);
        return () => {
            document.removeEventListener('mousedown', aoClicarFora);
            document.removeEventListener('keydown', aoTeclar);
        };
    }, [aberto]);

    function irPara(rota: string) {
        setAberto(false);
        setTermo('');
        navegar(rota);
    }

    const mostrarPainel = aberto && termoLimpo.length >= 2;
    const semResultados = !buscando && !erro && veiculos.length === 0 && motoristas.length === 0;

    return (
        <div className="busca-global-wrapper" ref={wrapperRef}>
            <label className="adm-busca position-relative">
                <Icone nome="busca" />
                <input
                    type="search"
                    placeholder={telaPequena ? 'Buscar…' : 'Buscar veículo, placa ou motorista'}
                    aria-label="Buscar veículo, placa ou motorista"
                    value={termo}
                    onFocus={() => setAberto(true)}
                    onChange={(e) => {
                        setTermo(e.target.value);
                        setAberto(true);
                    }}
                />
            </label>

            {mostrarPainel && (
                <div className="busca-global-painel" role="listbox" aria-label="Resultados da busca">
                    {buscando && <p className="busca-global-estado">Buscando...</p>}

                    {!buscando && erro && (
                        <p className="busca-global-estado" role="alert">{erro}</p>
                    )}

                    {semResultados && (
                        <p className="busca-global-estado">Nenhum veículo ou motorista encontrado.</p>
                    )}

                    {!buscando && !erro && veiculos.length > 0 && (
                        <div className="busca-global-grupo">
                            <p className="busca-global-titulo">Veículos</p>
                            {veiculos.map((v) => {
                                const badge = ROTULO_STATUS_VEICULO[v.status];
                                return (
                                    <button
                                        key={`veiculo-${v.id}`}
                                        type="button"
                                        className="busca-global-item"
                                        onClick={() => irPara(`/veiculos?busca=${encodeURIComponent(v.placa_veiculo)}`)}
                                    >
                                        <span className="busca-global-icone">
                                            <Icone nome="caminhao" tamanho={16} />
                                        </span>
                                        <span className="busca-global-texto">
                                            <strong>{v.placa_veiculo.toUpperCase()}</strong>
                                            <span>{v.nome_veiculo}</span>
                                        </span>
                                        <span className={`cs-status ${badge.classe}`}>{badge.texto}</span>
                                    </button>
                                );
                            })}
                        </div>
                    )}

                    {!buscando && !erro && motoristas.length > 0 && (
                        <div className="busca-global-grupo">
                            <p className="busca-global-titulo">Motoristas</p>
                            {motoristas.map((m) => {
                                const badge = ROTULO_STATUS_CNH[m.situacao];
                                return (
                                    <button
                                        key={`motorista-${m.id}`}
                                        type="button"
                                        className="busca-global-item"
                                        onClick={() => irPara(`/motoristas?busca=${encodeURIComponent(m.matricula || m.nome)}`)}
                                    >
                                        <span className="busca-global-icone">
                                            <Icone nome="motorista" tamanho={16} />
                                        </span>
                                        <span className="busca-global-texto">
                                            <strong>{m.nome}</strong>
                                            <span>Matrícula: {m.matricula}</span>
                                        </span>
                                        <span className={`cs-status ${badge.classe}`}>{badge.texto}</span>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
