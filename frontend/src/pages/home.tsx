import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import Icone, { type NomeIcone } from '../components/icone';
import '../css/home.css';
import ModalCadastroVeiculos from '../components/modalCadastroVeiculos';
import { apiFetch } from '../service/api';

type Indicador = {
    rotulo: string;
    valor: string;
    detalhe: string;
    icone: NomeIcone;
    class?: string;
    seta?: 'cima' | 'baixo';
    alerta?: boolean;
};

type Status = {
    em_dia: number,
    atencao: number,
    vencida: number
};

type Acao = { titulo: string; descricao: string; para: string; icone: NomeIcone };

const acoes: Acao[] = [
    { titulo: 'Cadastrar motorista', descricao: 'Adicionar um novo motorista', para: '/motoristas', icone: 'motorista' },
    { titulo: 'Cadastrar usuário', descricao: 'Adicionar um novo usuário', para: '/usuarios', icone: 'usuarios' },
];

type MesDefeitos = {
    mes: string; // "2026-12"
    total: number;
    comDefeito: number;
};

type Alerta = {
    id: string;
    titulo: string;
    detalhe: string;
    nivel: 'critico' | 'atencao';
    para: string;
    checklist?: ChecklistAlerta;
};

type MotoristaAlerta = {
    id: number;
    nome: string;
    situacao: 'valida' | 'atencao' | 'vencida';
    validade: string;
};

type ChecklistAlerta = {
    id: number;
    nome_motorista: string;
    placa_veiculo: string;
    tem_defeito: boolean;
    defeito_selecionado: string | null;
    checklist_defeitos: {
        item_defeito: string;
        status: 'nao_resolvido' | 'para_futuro' | 'resolvido';
    }[];
};

const MAX_ALERTAS = 5;

type Manutencao = {
    id: number;
    nome: string;
    placa: string;
    proximaData: string | null; // "2026-12-30"
    faltamKm: number | null; // negativo = já passou
    faltamDias: number | null; // negativo = já passou
    motivo: 'km' | 'data' | 'ambos';
    vencida: boolean;
};

const rotuloMotivo: Record<Manutencao['motivo'], string> = {
    km: 'Km',
    data: 'Data',
    ambos: 'Km e data',
};

/* Formatação */

const percentual = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1 });

function variacao(atual: number, anterior: number) {
    if (anterior === 0) return '—';
    const v = ((atual - anterior) / anterior) * 100;
    const sinal = v > 0 ? '+' : v < 0 ? '−' : '';
    return `${sinal}${Math.abs(v).toFixed(1).replace('.', ',')}%`;
}

// "2026-12" -> "Dez" ou "Dezembro"
function nomeDoMes(mes: string, formato: 'short' | 'long') {
    const [ano, numero] = mes.split('-').map(Number);
    const nome = new Intl.DateTimeFormat('pt-BR', { month: formato }).format(new Date(ano, numero - 1, 1)).replace('.', '');
    return nome.charAt(0).toUpperCase() + nome.slice(1);
}

/* Check-lists com defeito por mês (com visão em tabela) */

function GraficoDefeitos() {
    const [modo, setModo] = useState<'grafico' | 'tabela'>('grafico');

    const [meses, setMeses] = useState<MesDefeitos[] | null>(null);
    const [erro, setErro] = useState<string | null>(null);

    useEffect(() => {
        const controle = new AbortController();

        async function buscarDefeitos() {
            try {
                const resposta = await apiFetch('/checklist/defeitos/mensal', { signal: controle.signal });
                const resultado = await resposta.json();

                if (!resposta.ok) {
                    throw new Error(resultado.message || resultado.error || 'Não foi possível buscar os check-lists com defeito.');
                }

                setMeses(resultado);
            } catch (error) {
                if (controle.signal.aborted) return;
                console.error(error);
                setErro('Não foi possível carregar os check-lists com defeito.');
            }
        }

        void buscarDefeitos();
        return () => controle.abort();
    }, []);

    const dados = meses ?? [];
    const ultimo = dados.length - 1;
    // Topo do eixo sempre múltiplo de 4, para as marcas serem números inteiros
    const topo = Math.max(4, Math.ceil(Math.max(0, ...dados.map((d) => d.comDefeito)) / 4) * 4);
    const marcas = [0, 1, 2, 3, 4].map((i) => (topo / 4) * i);
    const resumo = `Check-lists com defeito por mês: ${dados
        .map((d) => `${nomeDoMes(d.mes, 'long')} ${d.comDefeito}`)
        .join(', ')}`;

    return (
        <section className="dash-card" aria-labelledby="titulo-defeitos">
            <header className="dash-card-cabecalho display-flex">
                <div>
                    <h2 id="titulo-defeitos">Check-lists com defeito</h2>
                    <p>Últimos 6 meses, incluindo o atual</p>
                </div>

                <div className="dash-alternar" role="group" aria-label="Forma de exibição">
                    <button type="button" aria-pressed={modo === 'grafico'} onClick={() => setModo('grafico')}>
                        Gráfico
                    </button>
                    <button type="button" aria-pressed={modo === 'tabela'} onClick={() => setModo('tabela')}>
                        Tabela
                    </button>
                </div>
            </header>

            {erro ? (
                <p role="alert">{erro}</p>
            ) : !meses ? (
                <p aria-busy="true">Carregando...</p>
            ) : modo === 'grafico' ? (
                <div className="grafico display-grid" role="group" aria-label={resumo}>
                    <div className="grafico-eixo position-relative" aria-hidden="true">
                        {marcas.map((m) => (
                            <span className="position-absolute" key={m} style={{ bottom: `${(m / topo) * 100}%` }}>
                                {m}
                            </span>
                        ))}
                    </div>

                    <div className="grafico-area">
                        <div className="grafico-plot position-relative">
                            {marcas.map((m) => (
                                <i key={m} className="grafico-linha position-absolute" style={{ bottom: `${(m / topo) * 100}%` }} aria-hidden="true" />
                            ))}

                            <div className="grafico-colunas display-grid position-absolute">
                                {dados.map((d, i) => {
                                    const atual = i === ultimo;
                                    const altura = (d.comDefeito / topo) * 100;

                                    return (
                                        <div
                                            key={d.mes}
                                            className={`coluna display-flex position-relative${atual ? ' atual' : ''}`}
                                            tabIndex={0}
                                            role="img"
                                            aria-label={`${nomeDoMes(d.mes, 'long')}: ${d.comDefeito} com defeito`}
                                        >
                                            <div className="coluna-barra position-relative" style={{ height: `${altura}%` }}>
                                                {atual && <span className="coluna-valor position-absolute">{d.comDefeito}</span>}
                                            </div>

                                            <div
                                                className="dica display-flex position-absolute"
                                                style={{ bottom: `calc(${altura}% + ${atual ? 38 : 12}px)` }}
                                            >
                                                <strong>{d.comDefeito} com defeito</strong>
                                                <span>{nomeDoMes(d.mes, 'long')}</span>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="grafico-meses display-grid" aria-hidden="true">
                            {dados.map((d) => (
                                <span key={d.mes}>{nomeDoMes(d.mes, 'short')}</span>
                            ))}
                        </div>
                    </div>
                </div>
            ) : (
                <div className="dash-tabela-rolagem">
                    <table className="dash-tabela">
                        <thead>
                            <tr>
                                <th>Mês</th>
                                <th className="numerico">Check-lists</th>
                                <th className="numerico">Com defeito</th>
                                <th className="numerico">Variação</th>
                            </tr>
                        </thead>
                        <tbody>
                            {dados.map((d, i) => (
                                <tr key={d.mes}>
                                    <td>{nomeDoMes(d.mes, 'long')}</td>
                                    <td className="numerico">{d.total}</td>
                                    <td className="numerico">{d.comDefeito}</td>
                                    <td className="numerico">
                                        {i === 0 ? '—' : variacao(d.comDefeito, dados[i - 1].comDefeito)}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
}

/* Situação da frota (barra segmentada + lista com os números) */

function SituacaoFrota() {
    const [statusVeiculos, setStatusVeiculos] = useState<Status | null>(null);

    useEffect(() => {
        async function buscarStatusDeTodosVeiculos() {
            try {
                const resposta = await apiFetch("/veiculos/contagem/status");
                const resultado = await resposta.json();

                if (!resposta.ok) {
                    throw new Error(
                        resultado.message ||
                        resultado.error ||
                        "Não foi possível buscar os status dos veículos"
                    );
                }

                setStatusVeiculos(resultado);
            } catch (error) {
                console.error(error);
            }
        }

        void buscarStatusDeTodosVeiculos();
    }, []);

    const situacao = [
        { nome: 'Em dia', total: statusVeiculos?.em_dia ?? 0, cor: 'var(--cs-sucesso)' },
        { nome: 'Em atenção', total: statusVeiculos?.atencao ?? 0, cor: 'var(--cs-alerta)' },
        { nome: 'Vencida', total: statusVeiculos?.vencida ?? 0, cor: 'var(--cs-destaque)' },
    ];

    const total = situacao.reduce((soma, item) => soma + item.total, 0);
    const resumo = situacao.map((i) => `${i.nome}: ${i.total}`).join(', ');

    return (
        <section className="dash-card" aria-labelledby="titulo-situacao">
            <header className="dash-card-cabecalho display-flex">
                <div>
                    <h2 id="titulo-situacao">Situação da frota</h2>
                    <p>Status de manutenção dos veículos</p>
                </div>
            </header>

            <div className="situacao-total display-flex">
                <strong>{total}</strong>
                <span>veículos na frota</span>
            </div>

            <div className="barra-segmentada display-flex" role="img" aria-label={`${resumo}, de ${total} veículos`}>
                {situacao
                    .filter((item) => item.total > 0)
                    .map((item) => (
                        <span
                            key={item.nome}
                            className="barra-segmento"
                            title={`${item.nome}: ${item.total} (${percentual.format(item.total / total)})`}
                            style={{ flex: `${item.total} 1 0`, minWidth: 8, background: item.cor }}
                        />
                    ))}
            </div>

            <ul className="situacao-lista">
                {situacao.map((item) => {
                    const pct = total > 0 ? percentual.format(item.total / total) : '0%';
                    return (
                        <li className="display-flex" key={item.nome}>
                            <span className="situacao-marca" style={{ background: item.cor }} aria-hidden="true" />
                            <span className="situacao-nome">{item.nome}</span>
                            <strong>{item.total}</strong>
                            <span className="situacao-pct">{pct}</span>
                        </li>
                    );
                })}
            </ul>

            <Link to="/veiculos" className="dash-link">
                Ver todos os veículos
            </Link>
        </section>
    );
}

/* Veículos com manutenção vencida ou próxima */

const textoKm = (km: number) =>
    km <= 0 ? `passou ${Math.abs(km).toLocaleString('pt-BR')} km` : `faltam ${km.toLocaleString('pt-BR')} km`;

function textoDias(dias: number) {
    if (dias === 0) return 'vence hoje';
    const n = Math.abs(dias);
    const unidade = n === 1 ? 'dia' : 'dias';
    return dias < 0 ? `venceu há ${n} ${unidade}` : `vence em ${n} ${unidade}`;
}

function detalheDoMotivo(m: Manutencao) {
    const partes: string[] = [];
    if (m.motivo !== 'data' && m.faltamKm !== null) partes.push(textoKm(m.faltamKm));
    if (m.motivo !== 'km' && m.faltamDias !== null) partes.push(textoDias(m.faltamDias));
    return partes.join(' · ');
}

// Só a data, sem converter fuso (evita mostrar o dia anterior)
const dataCurta = (iso: string | null) => (iso ? iso.slice(0, 10).split('-').reverse().join('/') : '—');

function ProximasManutencoes() {
    const [manutencoes, setManutencoes] = useState<Manutencao[] | null>(null);
    const [erro, setErro] = useState<string | null>(null);

    useEffect(() => {
        const controle = new AbortController();

        async function buscarManutencoes() {
            try {
                const resposta = await apiFetch('/veiculos/manutencoes/proximas', { signal: controle.signal });
                const resultado = await resposta.json();

                if (!resposta.ok) {
                    throw new Error(resultado.message || resultado.error || 'Não foi possível buscar as manutenções.');
                }

                setManutencoes(resultado);
            } catch (error) {
                if (controle.signal.aborted) return;
                console.error(error);
                setErro('Não foi possível carregar as manutenções.');
            }
        }

        void buscarManutencoes();
        return () => controle.abort();
    }, []);

    return (
        <section className="dash-card" aria-labelledby="titulo-manutencoes">
            <header className="dash-card-cabecalho display-flex">
                <div>
                    <h2 id="titulo-manutencoes">Manutenções</h2>
                    <p>Veículos vencidos ou próximos do prazo</p>
                </div>
                <Link to="/manutencoes" className="dash-link dash-link-topo">
                    Ver todas
                </Link>
            </header>

            {erro ? (
                <p role="alert">{erro}</p>
            ) : !manutencoes ? (
                <p aria-busy="true">Carregando...</p>
            ) : manutencoes.length === 0 ? (
                <p>Nenhum veículo vencido ou próximo da manutenção.</p>
            ) : (
                <div className="dash-tabela-rolagem">
                    <table className="dash-tabela">
                        <thead>
                            <tr>
                                <th>Veículo</th>
                                <th>Motivo</th>
                                <th>Data prevista</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {manutencoes.map((item) => (
                                <tr key={item.id}>
                                    <td>
                                        <strong className="celula-titulo display-block">{item.placa.toUpperCase()}</strong>
                                        <span className="celula-sub display-block">
                                            {item.nome}
                                        </span>
                                    </td>
                                    <td>
                                        <strong className="display-block">{rotuloMotivo[item.motivo]}</strong>
                                        <span className="celula-sub display-block">{detalheDoMotivo(item)}</span>
                                    </td>
                                    <td className="numerico-esq">{dataCurta(item.proximaData)}</td>
                                    <td>
                                        <span className={`cs-status dash-status ${item.vencida ? 'erro' : 'aviso'}`}>
                                            {item.vencida ? 'Vencida' : 'Próxima'}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
}

/* Alertas mais críticos (completa com os de atenção se houver poucos críticos) */

function AlertasCard({ aoResolver }: { aoResolver: (checklist: ChecklistAlerta) => void }) {
    const [alertas, setAlertas] = useState<Alerta[] | null>(null);
    const [erro, setErro] = useState<string | null>(null);

    useEffect(() => {
        const controle = new AbortController();

        async function buscarAlertas() {
            try {
                const [resManutencoes, resMotVencida, resMotAtencao, resChecklists] = await Promise.allSettled([
                    apiFetch('/veiculos/manutencoes/proximas', { signal: controle.signal }),
                    apiFetch(`/motorista?situacao=vencida&limite=${MAX_ALERTAS}`, { signal: controle.signal }),
                    apiFetch(`/motorista?situacao=atencao&limite=${MAX_ALERTAS}`, { signal: controle.signal }),
                    apiFetch(`/checklist?defeito=true&limite=${MAX_ALERTAS}`, { signal: controle.signal }),
                ]);

                if (controle.signal.aborted) return;

                const criticos: Alerta[] = [];
                const atencao: Alerta[] = [];

                if (resManutencoes.status === 'fulfilled' && resManutencoes.value.ok) {
                    const manutencoes = (await resManutencoes.value.json()) as Manutencao[];
                    manutencoes.forEach((m) => {
                        const motivo = detalheDoMotivo(m);
                        const alerta: Alerta = {
                            id: `veiculo-${m.id}`,
                            titulo: m.vencida ? 'Manutenção vencida' : 'Manutenção próxima',
                            detalhe: `${m.nome} · ${m.placa.toUpperCase()}${motivo ? ` (${motivo})` : ''}`,
                            nivel: m.vencida ? 'critico' : 'atencao',
                            para: '/veiculos',
                        };
                        if (m.vencida) criticos.push(alerta);
                        else atencao.push(alerta);
                    });
                }

                if (resMotVencida.status === 'fulfilled' && resMotVencida.value.ok) {
                    const corpo = (await resMotVencida.value.json()) as { itens?: MotoristaAlerta[] };
                    (corpo.itens ?? []).forEach((m) => {
                        criticos.push({
                            id: `motorista-${m.id}`,
                            titulo: 'CNH vencida',
                            detalhe: `${m.nome} · Venceu em ${dataCurta(m.validade)}`,
                            nivel: 'critico',
                            para: '/motoristas',
                        });
                    });
                }

                if (resMotAtencao.status === 'fulfilled' && resMotAtencao.value.ok) {
                    const corpo = (await resMotAtencao.value.json()) as { itens?: MotoristaAlerta[] };
                    (corpo.itens ?? []).forEach((m) => {
                        atencao.push({
                            id: `motorista-${m.id}`,
                            titulo: 'CNH próxima do vencimento',
                            detalhe: `${m.nome} · Vence em ${dataCurta(m.validade)}`,
                            nivel: 'atencao',
                            para: '/motoristas',
                        });
                    });
                }

                if (resChecklists.status === 'fulfilled' && resChecklists.value.ok) {
                    const corpo = (await resChecklists.value.json()) as { itens?: ChecklistAlerta[] };
                    (corpo.itens ?? []).forEach((c) => {
                        criticos.push({
                            id: `checklist-${c.id}`,
                            titulo: `Check-list com defeito · ${c.placa_veiculo.toUpperCase()}`,
                            detalhe: `${c.nome_motorista}${c.defeito_selecionado ? ` — ${c.defeito_selecionado}` : ''}`,
                            nivel: 'critico',
                            para: '/checkList',
                            checklist: c,
                        });
                    });
                }

                // Se todas as chamadas falharem, avisa o usuário
                const algumaRespondeu = [resManutencoes, resMotVencida, resMotAtencao, resChecklists].some(
                    (r) => r.status === 'fulfilled' && r.value.ok
                );
                if (!algumaRespondeu) {
                    setErro('Não foi possível carregar os alertas.');
                    return;
                }

                // Mostra os críticos primeiro; se houver poucos, completa com os de atenção
                const selecionados = [
                    ...criticos.slice(0, MAX_ALERTAS),
                    ...atencao.slice(0, Math.max(0, MAX_ALERTAS - criticos.length)),
                ];

                setAlertas(selecionados);
            } catch (error) {
                if (controle.signal.aborted) return;
                console.error(error);
                setErro('Não foi possível carregar os alertas.');
            }
        }

        void buscarAlertas();
        return () => controle.abort();
    }, []);

    return (
        <section className="dash-card" aria-labelledby="titulo-alertas">
            <header className="dash-card-cabecalho display-flex">
                <div>
                    <h2 id="titulo-alertas">Alertas</h2>
                    <p>Prioridade para pendências críticas</p>
                </div>
            </header>

            {erro ? (
                <p role="alert">{erro}</p>
            ) : !alertas ? (
                <p aria-busy="true">Carregando...</p>
            ) : alertas.length === 0 ? (
                <p>Nenhum alerta pendente no momento.</p>
            ) : (
                <ul className="alertas">
                    {alertas.map((alerta) => (
                        <li className="display-flex" key={alerta.id}>
                            <span className={`alerta-icone display-grid ${alerta.nivel}`}>
                                <Icone nome="alerta" tamanho={18} />
                            </span>

                            <span className="alerta-texto">
                                <Link to={alerta.para} style={{ color: 'inherit', textDecoration: 'none' }}>
                                    <strong className="display-block">{alerta.titulo}</strong>
                                    <small className="display-block">{alerta.detalhe}</small>
                                </Link>
                            </span>

                            <div className="alerta-acoes display-flex">
                                <span className={`cs-status dash-status ${alerta.nivel === 'critico' ? 'erro' : 'aviso'}`}>
                                    {alerta.nivel === 'critico' ? 'Crítico' : 'Atenção'}
                                </span>

                                {alerta.checklist && (
                                    <button
                                        type="button"
                                        className="alerta-resolver"
                                        onClick={() => aoResolver(alerta.checklist!)}
                                    >
                                        Resolver
                                    </button>
                                )}
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}

export default function Home() {
    const [modalCadastroVeiculoAberto, setModalCadastroVeiculoAberto] = useState(false);
    const [quantidadeVeiculos, setQuantidadeVeiculos] = useState<number | null>(null);
    const [quantidadeMotoristas, setQuantidadeMotoristas] = useState<number | null>(null);
    const [quantidadeUsuarios, setQuantidadeUsuarios] = useState<number | null>(null);
    const [quantidadeManutencoesVencidas, setQuantidadeManutencoesVencidas] = useState<number | null>(null);
    const [checklistAberto, setChecklistAberto] = useState<ChecklistAlerta | null>(null);
    const [salvandoDefeitos, setSalvandoDefeitos] = useState(false);
    const [erroDefeitos, setErroDefeitos] = useState('');

    const problemas = checklistAberto?.defeito_selecionado
        ?.split(',')
        .map((problema) => problema.trim())
        .filter(Boolean) ?? [];

    async function salvarDefeitos(evento: React.FormEvent<HTMLFormElement>) {
        evento.preventDefault();
        if (!checklistAberto || salvandoDefeitos) return;
        const formulario = new FormData(evento.currentTarget);
        const defeitos = problemas.map((item, i) => ({
            item_defeito: item,
            status: String(formulario.get(`problema-${i}`) ?? ''),
        }));
        if (defeitos.some(({ status }) => !['resolvido', 'para_futuro', 'nao_resolvido'].includes(status))) {
            setErroDefeitos('Selecione uma situação para cada defeito.');
            return;
        }
        setSalvandoDefeitos(true);
        setErroDefeitos('');
        try {
            const resposta = await apiFetch(`/checklist/${checklistAberto.id}/defeitos`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ defeitos }),
            });
            if (!resposta.ok) {
                const corpo = await resposta.json().catch(() => ({}));
                throw new Error(corpo.message || 'Não foi possível salvar os defeitos.');
            }
            setChecklistAberto(null);
        } catch (error) {
            setErroDefeitos(error instanceof Error ? error.message : 'Não foi possível salvar os defeitos.');
        } finally {
            setSalvandoDefeitos(false);
        }
    }

    const hoje = new Intl.DateTimeFormat('pt-BR', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
    }).format(new Date());

    function criarVeiculo() {
        setModalCadastroVeiculoAberto(true);
    };

    //realiza chamadas a endpoints de contagens
    useEffect(() => {
        async function buscaContagem() {
            try {
                //conexão com o endpoint de contagem de veiculos
                const contagemVeiculos = await apiFetch("/veiculos/contagem");

                const resultadoContagemVeiculos = await contagemVeiculos.json();

                if(!contagemVeiculos.ok) {
                    throw new Error(
                        resultadoContagemVeiculos.message ||
                        resultadoContagemVeiculos.error ||
                        "Não foi possivel buscar a quantidade de veículos."
                    );
                };

                setQuantidadeVeiculos(resultadoContagemVeiculos);

                //conexão com o endpoint de contagem de motoristas
                const contagemMotoristas = await apiFetch("/motorista/contagem");

                const resultadoContagemMotoristas = await contagemMotoristas.json();

                if(!contagemMotoristas.ok) {
                    throw new Error(
                        resultadoContagemMotoristas.message ||
                        resultadoContagemMotoristas.error ||
                        "Não foi possivel buscar a quantidade de motoristas."
                    );
                };

                setQuantidadeMotoristas(resultadoContagemMotoristas);

                //conexão com o endpoint de contagem de motoristas
                const contagemUsuarios = await apiFetch("/auth/count");

                const resultadoContagemUsuarios = await contagemUsuarios.json();

                if(!contagemUsuarios.ok) {
                    throw new Error(
                        resultadoContagemUsuarios.message ||
                        resultadoContagemUsuarios.error ||
                        "Não foi possivel buscar a quantidade de usuários."
                    );
                };

                setQuantidadeUsuarios(resultadoContagemUsuarios);

                //conexão com o endpoint de contagem de manutenções vencidas
                const contagemManutencoesVencidas = await apiFetch('/veiculos/contagem/status/vencida');

                const resultadoContagemManutencoesVencidas = await contagemManutencoesVencidas.json();

                if(!contagemManutencoesVencidas.ok) {
                    throw new Error(
                        resultadoContagemManutencoesVencidas.message ||
                        resultadoContagemManutencoesVencidas.error ||
                        "Não foi possivel buscar a quantidade de manutenções vencidas."
                    );
                };

                setQuantidadeManutencoesVencidas(resultadoContagemManutencoesVencidas);
            } catch (error) {
                console.error(error);
            }
        };

        void buscaContagem();
    }, []);

    const indicadores: Indicador[] = [
        { rotulo: 'Usuários', valor: quantidadeUsuarios == null ? '-' : String(quantidadeUsuarios), detalhe: '', icone: 'usuarios', class: ''  },
        { rotulo: 'Motoristas', valor: quantidadeMotoristas == null ? '-' : String(quantidadeMotoristas), detalhe: '', icone: 'motorista', class: '' },
        { rotulo: 'Veículos na frota', valor: quantidadeVeiculos == null ? '-' : String(quantidadeVeiculos), detalhe: '', icone: 'caminhao', class: '' },
        { 
            rotulo: 'Manutenções vencidas', 
            valor: quantidadeManutencoesVencidas == null ? '-' : String(quantidadeManutencoesVencidas), 
            detalhe: '', 
            icone: 'alerta', 
            class: (quantidadeManutencoesVencidas != null && quantidadeManutencoesVencidas > 0 ? 'dash-kpi_vencido' : '') 
        },
    ];

    return (
        <div className="dash display-grid cs-fade-in">
            <header className="dash-cabecalho display-flex">
                <div>
                    <h1>Visão geral</h1>
                    <p>Resumo da frota · {hoje}</p>
                </div>

                <div className="dash-cabecalho-acoes display-flex">
                    <button type="button" className="dash-btn btn-cs-contorno">
                        <Icone nome="baixar" />
                        Exportar relatório
                    </button>
                    <button onClick={criarVeiculo} className="dash-btn btn-cs-primaria-grad">
                        <Icone nome="mais" />
                        Novo veículo
                    </button>
                </div>
            </header>

            <section className="dash-kpis display-grid" aria-label="Indicadores da frota">
                {indicadores.map((item) => (
                    <article className={`dash-kpi cs-card display-flex ${item.class}`} key={item.rotulo}>
                        <div className="dash-kpi-topo display-flex">
                            <span className="dash-kpi-rotulo">{item.rotulo}</span>
                            <span className="dash-kpi-icone display-grid">
                                <Icone nome={item.icone} tamanho={20} />
                            </span>
                        </div>

                        <strong className="dash-kpi-valor">{item.valor}</strong>

                        <span className={`dash-kpi-detalhe${item.alerta ? ' alerta' : ''}`}>
                            {item.alerta && <Icone nome="alerta" tamanho={14} />}
                            {item.seta === 'cima' && <Icone nome="setaCima" tamanho={14} />}
                            {item.seta === 'baixo' && <Icone nome="setaBaixo" tamanho={14} />}
                            {item.detalhe}
                        </span>
                    </article>
                ))}
            </section>

            <section aria-labelledby="titulo-acoes">
                <h2 id="titulo-acoes" className="dash-titulo-secao cs-secao-titulo">
                    O que você quer fazer?
                </h2>

                <div className="dash-acoes display-grid">
                    {acoes.map((acao) => (
                        <Link to={acao.para} className="dash-acao cs-card display-flex" key={acao.titulo}>
                            <span className="dash-acao-icone display-grid">
                                <Icone nome={acao.icone} tamanho={22} />
                            </span>
                            <span className="dash-acao-texto">
                                <strong className="display-block">{acao.titulo}</strong>
                                <small className="display-block">{acao.descricao}</small>
                            </span>
                        </Link>
                    ))}
                </div>
            </section>

            <div className="dash-linha dash-linha-1 display-grid">
                <GraficoDefeitos />
                <SituacaoFrota />
            </div>

            <div className="dash-linha dash-linha-2 display-grid">
                <AlertasCard aoResolver={setChecklistAberto} />

                <ProximasManutencoes />
            </div>

            <ModalCadastroVeiculos 
                aberto={modalCadastroVeiculoAberto}
                aoFechar={() => setModalCadastroVeiculoAberto(false)}
            />

            {checklistAberto && (
                <div
                    className="modal-resolver display-flex cs-fade-in"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="titulo-modal-resolver"
                >
                    <header className="modal-resolver-cabecalho display-flex">
                        <div>
                            <h1 id="titulo-modal-resolver">Resolver check-list</h1>
                            <span className="modal-resolver-descricao">
                                {checklistAberto.placa_veiculo.toUpperCase()} · {checklistAberto.nome_motorista}
                            </span>
                        </div>
                        <button
                            type="button"
                            className="modal-resolver-fechar"
                            onClick={() => setChecklistAberto(null)}
                            aria-label="Fechar"
                        >
                            <Icone nome="fechar" />
                        </button>
                    </header>

                    <form onSubmit={salvarDefeitos}>
                    <main className="modal-resolver-corpo">
                        {problemas.length === 0 ? (
                            <p>Nenhum problema informado.</p>
                        ) : (
                            problemas.map((problema, i) => (
                                <div className="modal-resolver-problema display-grid" key={`${checklistAberto.id}-${i}`}>
                                    <label htmlFor={`problema-${i}`}>{problema}</label>
                                    <select
                                        id={`problema-${i}`}
                                        name={`problema-${i}`}
                                        defaultValue={checklistAberto.checklist_defeitos?.find((defeito) => defeito.item_defeito === problema)?.status ?? 'nao_resolvido'}
                                    >
                                        <option value="" disabled>Selecione</option>
                                        <option value="nao_resolvido">Não resolvido</option>
                                        <option value="para_futuro">Para o futuro</option>
                                        <option value="resolvido">Resolvido</option>
                                    </select>
                                </div>
                            ))
                        )}
                    </main>

                    {erroDefeitos && <p role="alert">{erroDefeitos}</p>}

                    <footer className="modal-resolver-rodape display-flex">
                        <button type="submit" disabled={salvandoDefeitos} className="modal-resolver-confirmar btn-cs-primaria-grad">
                            {salvandoDefeitos ? 'Salvando...' : 'Enviar'}
                        </button>
                    </footer>
                    </form>
                </div>
            )}
        </div>
    );
}
