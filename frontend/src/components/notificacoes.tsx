import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import Icone, { type NomeIcone } from './icone';
import { apiFetch } from '../service/api';
import './css/notificacoes.css';

type Severidade = 'erro' | 'alerta';

type Notificacao = {
    id: string;
    titulo: string;
    descricao: string;
    severidade: Severidade;
    icone: NomeIcone;
    rota: string;
};

type ChecklistApi = {
    id: number;
    nome_motorista: string;
    placa_veiculo: string;
    tem_defeito: boolean;
    defeito_selecionado: string | null;
};

type MotoristaApi = {
    id: number;
    nome: string;
    situacao: 'valida' | 'atencao' | 'vencida';
    validade: string;
};

type VeiculoApi = {
    id: number;
    nome_veiculo: string;
    placa_veiculo: string;
    status: 'em_dia' | 'atencao' | 'vencida';
};

const CHAVE_LIDAS = 'notificacoes_lidas';
const INTERVALO_POLLING_MS = 30_000;
const DURACAO_APOS_LIDA_MS = 24 * 60 * 60 * 1000; // 1 dia após ser lida, some da lista
const DURACAO_TOAST_MS = 6000; // tempo que o pop-up fica na tela antes de sumir
const MAX_TOASTS_VISIVEIS = 4;

type MapaLidas = Record<string, number>;

function lerLidas(): MapaLidas {
    try {
        const salvo = localStorage.getItem(CHAVE_LIDAS);
        if (!salvo) return {};
        const parsed: unknown = JSON.parse(salvo);

        // Compatibilidade com formato antigo (array de IDs)
        if (Array.isArray(parsed)) {
            const agora = Date.now();
            const convertido: MapaLidas = {};
            parsed.forEach((id) => {
                if (typeof id === 'string') convertido[id] = agora;
            });
            return convertido;
        }

        if (parsed && typeof parsed === 'object') {
            return parsed as MapaLidas;
        }

        return {};
    } catch {
        return {};
    }
}

function salvarLidas(lidas: MapaLidas) {
    try {
        localStorage.setItem(CHAVE_LIDAS, JSON.stringify(lidas));
    } catch {
        // Ignora erro de quota/storage bloqueado
    }
}

function estaExpirada(id: string, lidas: MapaLidas, agora = Date.now()) {
    const lidaEm = lidas[id];
    return typeof lidaEm === 'number' && agora - lidaEm >= DURACAO_APOS_LIDA_MS;
}

function formatarData(iso: string) {
    const [ano, mes, dia] = iso.slice(0, 10).split('-');
    return ano && mes && dia ? `${dia}/${mes}/${ano}` : iso;
}

export default function Notificacoes() {
    const navegar = useNavigate();
    const wrapperRef = useRef<HTMLDivElement>(null);
    const lidasRef = useRef<MapaLidas>(lerLidas());
    const toastsExibidosRef = useRef<Set<string>>(new Set());

    const [aberto, setAberto] = useState(false);
    const [notificacoes, setNotificacoes] = useState<Notificacao[]>([]);
    const [lidas, setLidas] = useState<MapaLidas>(() => lidasRef.current);
    const [toasts, setToasts] = useState<Notificacao[]>([]);

    const marcarComoLida = useCallback((id: string) => {
        if (typeof lidasRef.current[id] === 'number') return; // preserva o timestamp original da leitura
        const proximas: MapaLidas = { ...lidasRef.current, [id]: Date.now() };
        lidasRef.current = proximas;
        setLidas(proximas);
        salvarLidas(proximas);
    }, []);

    const marcarTodasComoLidas = useCallback(() => {
        const agora = Date.now();
        const proximas: MapaLidas = { ...lidasRef.current };
        notificacoes.forEach((n) => {
            if (typeof proximas[n.id] !== 'number') {
                proximas[n.id] = agora;
            }
        });
        lidasRef.current = proximas;
        setLidas(proximas);
        salvarLidas(proximas);
        setToasts([]);
    }, [notificacoes]);

    const fecharToast = useCallback((id: string) => {
        marcarComoLida(id);
        setToasts((atuais) => atuais.filter((t) => t.id !== id));
    }, [marcarComoLida]);

    // Quando o tempo acaba sozinho, só esconde o pop-up (continua não lida no sino)
    const ocultarToast = useCallback((id: string) => {
        setToasts((atuais) => atuais.filter((t) => t.id !== id));
    }, []);

    const abrirDestino = useCallback((notificacao: Notificacao) => {
        marcarComoLida(notificacao.id);
        setToasts((atuais) => atuais.filter((t) => t.id !== notificacao.id));
        setAberto(false);
        navegar(notificacao.rota);
    }, [marcarComoLida, navegar]);

    const buscarNotificacoes = useCallback(async (signal?: AbortSignal) => {
        const [resChecklists, resMotVencida, resMotAtencao, resVeicAtencao, resVeicVencida] = await Promise.allSettled([
            apiFetch('/checklist?defeito=true&limite=50', { signal }),
            apiFetch('/motorista?situacao=vencida&limite=50', { signal }),
            apiFetch('/motorista?situacao=atencao&limite=50', { signal }),
            apiFetch('/veiculos?status=atencao&limite=50', { signal }),
            apiFetch('/veiculos?status=vencida&limite=50', { signal }),
        ]);

        if (signal?.aborted) return;

        const lista: Notificacao[] = [];

        if (resChecklists.status === 'fulfilled' && resChecklists.value.ok) {
            const corpo = (await resChecklists.value.json()) as { itens?: ChecklistApi[] };
            (corpo.itens ?? []).forEach((c) => {
                lista.push({
                    id: `checklist-${c.id}`,
                    titulo: `Check-list com defeito · ${c.placa_veiculo.toUpperCase()}`,
                    descricao: `${c.nome_motorista}${c.defeito_selecionado ? ` — ${c.defeito_selecionado}` : ''}`,
                    severidade: 'erro',
                    icone: 'lista',
                    rota: '/checkList',
                });
            });
        }

        const motoristasAlerta: MotoristaApi[] = [];
        if (resMotVencida.status === 'fulfilled' && resMotVencida.value.ok) {
            const corpo = (await resMotVencida.value.json()) as { itens?: MotoristaApi[] };
            motoristasAlerta.push(...(corpo.itens ?? []));
        }
        if (resMotAtencao.status === 'fulfilled' && resMotAtencao.value.ok) {
            const corpo = (await resMotAtencao.value.json()) as { itens?: MotoristaApi[] };
            motoristasAlerta.push(...(corpo.itens ?? []));
        }

        motoristasAlerta.forEach((m) => {
            const vencida = m.situacao === 'vencida';
            lista.push({
                id: `motorista-${m.id}-${m.situacao}`,
                titulo: vencida ? 'CNH vencida' : 'CNH próxima do vencimento',
                descricao: `${m.nome} · Validade: ${formatarData(m.validade)}`,
                severidade: vencida ? 'erro' : 'alerta',
                icone: 'motorista',
                rota: '/motoristas',
            });
        });

        const veiculosAlerta: VeiculoApi[] = [];
        if (resVeicVencida.status === 'fulfilled' && resVeicVencida.value.ok) {
            const corpo = (await resVeicVencida.value.json()) as { itens?: VeiculoApi[] };
            veiculosAlerta.push(...(corpo.itens ?? []));
        }
        if (resVeicAtencao.status === 'fulfilled' && resVeicAtencao.value.ok) {
            const corpo = (await resVeicAtencao.value.json()) as { itens?: VeiculoApi[] };
            veiculosAlerta.push(...(corpo.itens ?? []));
        }

        veiculosAlerta.forEach((v) => {
            const vencida = v.status === 'vencida';
            lista.push({
                id: `veiculo-${v.id}-${v.status}`,
                titulo: vencida ? 'Manutenção vencida' : 'Manutenção próxima',
                descricao: `${v.nome_veiculo} · ${v.placa_veiculo.toUpperCase()}`,
                severidade: vencida ? 'erro' : 'alerta',
                icone: 'caminhao',
                rota: '/veiculos',
            });
        });

        // Alertas mais críticos (erro) primeiro
        lista.sort((a, b) => (a.severidade === b.severidade ? 0 : a.severidade === 'erro' ? -1 : 1));

        setNotificacoes(lista);

        // Exibe pop-up flutuante apenas para alertas não lidos que ainda não apareceram nesta sessão
        const novos = lista.filter(
            (n) => typeof lidasRef.current[n.id] !== 'number' && !toastsExibidosRef.current.has(n.id)
        );

        if (novos.length > 0) {
            novos.forEach((n) => toastsExibidosRef.current.add(n.id));
            setToasts((atuais) => [...novos, ...atuais].slice(0, MAX_TOASTS_VISIVEIS));
        }
    }, []);

    // Busca inicial e verificação periódica de novos alertas
    useEffect(() => {
        const controle = new AbortController();
        buscarNotificacoes(controle.signal).catch(() => {});

        const intervalo = setInterval(() => {
            buscarNotificacoes(controle.signal).catch(() => {});
        }, INTERVALO_POLLING_MS);

        return () => {
            controle.abort();
            clearInterval(intervalo);
        };
    }, [buscarNotificacoes]);

    // Fecha o dropdown ao clicar fora ou apertar Esc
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

    const agora = Date.now();
    const visiveis = notificacoes.filter((n) => !estaExpirada(n.id, lidas, agora));
    const naoLidas = visiveis.filter((n) => typeof lidas[n.id] !== 'number').length;

    return (
        <>
            <div className="notif-wrapper" ref={wrapperRef}>
                <button
                    type="button"
                    className="adm-icone-botao adm-sino display-grid position-relative"
                    onClick={() => setAberto((estado) => !estado)}
                    aria-expanded={aberto}
                    aria-label={naoLidas > 0 ? `Notificações: ${naoLidas} novas` : 'Notificações'}
                >
                    <Icone nome="sino" tamanho={20} />
                    {naoLidas > 0 && (
                        <span className="notif-badge" aria-hidden="true">
                            {naoLidas > 99 ? '99+' : naoLidas}
                        </span>
                    )}
                </button>

                {aberto && (
                    <div className="notif-painel" role="dialog" aria-label="Notificações">
                        <div className="notif-topo">
                            <strong>Notificações</strong>
                            {naoLidas > 0 && (
                                <button
                                    type="button"
                                    className="notif-marcar-todas"
                                    onClick={marcarTodasComoLidas}
                                >
                                    Marcar todas como lidas
                                </button>
                            )}
                        </div>

                        <div className="notif-lista">
                            {visiveis.length === 0 ? (
                                <p className="notif-vazio">Nenhuma pendência no momento.</p>
                            ) : (
                                visiveis.map((item) => {
                                    const ehNova = typeof lidas[item.id] !== 'number';
                                    return (
                                        <button
                                            key={item.id}
                                            type="button"
                                            className={`notif-item${ehNova ? ' nao-lida' : ''}`}
                                            onClick={() => abrirDestino(item)}
                                        >
                                            <span className={`notif-icone ${item.severidade}`}>
                                                <Icone nome={item.icone} tamanho={18} />
                                            </span>
                                            <span className="notif-conteudo">
                                                <strong>{item.titulo}</strong>
                                                <span>{item.descricao}</span>
                                            </span>
                                            {ehNova && <span className="notif-ponto" aria-hidden="true" />}
                                        </button>
                                    );
                                })
                            )}
                        </div>
                    </div>
                )}
            </div>

            {toasts.length > 0 && (
                <div className="notif-toasts" role="status" aria-live="polite">
                    {toasts.map((item) => (
                        <div key={item.id} className={`notif-toast ${item.severidade}`}>
                            <span className={`notif-icone ${item.severidade}`}>
                                <Icone nome={item.icone} tamanho={18} />
                            </span>
                            <button
                                type="button"
                                className="notif-toast-corpo"
                                onClick={() => abrirDestino(item)}
                            >
                                <strong>{item.titulo}</strong>
                                <span>{item.descricao}</span>
                            </button>
                            <button
                                type="button"
                                className="notif-toast-fechar"
                                onClick={() => fecharToast(item.id)}
                                aria-label="Fechar notificação"
                            >
                                <Icone nome="fechar" tamanho={16} />
                            </button>
                            <span
                                className="notif-toast-barra"
                                style={{ animationDuration: `${DURACAO_TOAST_MS}ms` }}
                                onAnimationEnd={() => ocultarToast(item.id)}
                                aria-hidden="true"
                            />
                        </div>
                    ))}
                </div>
            )}
        </>
    );
}
