// Valores em milhares de reais
const consumoMensal = [
    { mes: 'Jun', nomeMes: 'Junho', valor: 61.2 },
    { mes: 'Jul', nomeMes: 'Julho', valor: 68.9 },
    { mes: 'Ago', nomeMes: 'Agosto', valor: 72.4 },
    { mes: 'Set', nomeMes: 'Setembro', valor: 66.1 },
    { mes: 'Out', nomeMes: 'Outubro', valor: 88.0 },
    { mes: 'Nov', nomeMes: 'Novembro', valor: 84.3 },
];

const situacao = [
    { nome: 'Em viagem', total: 17, cor: 'var(--blue-700)' },
    { nome: 'Disponíveis', total: 25, cor: 'var(--blue-300)' },
    { nome: 'Em manutenção', total: 6, cor: 'var(--blue-900)' },
];
function GraficoConsumo() {
    const [modo, setModo] = useState<'grafico' | 'tabela'>('grafico');

    const marcas = [0, 25, 50, 75, 100];
    const ultimo = consumoMensal.length - 1;
    const resumo = `Gasto mensal com combustível: ${consumoMensal
        .map((d) => `${d.nomeMes} ${reais.format(d.valor * 1000)}`)
        .join(', ')}`;

    return (
        <section className="dash-card" aria-labelledby="titulo-consumo">
            <header className="dash-card-cabecalho">
                <div>
                    <h2 id="titulo-consumo">Gasto com combustível</h2>
                    <p>Últimos 6 meses, em reais (R$)</p>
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

            {modo === 'grafico' ? (
                <div className="grafico" role="group" aria-label={resumo}>
                    <div className="grafico-eixo" aria-hidden="true">
                        {marcas.map((m) => (
                            <span key={m} style={{ bottom: `${m}%` }}>
                                {m === 0 ? '0' : `${m} mil`}
                            </span>
                        ))}
                    </div>

                    <div className="grafico-area">
                        <div className="grafico-plot">
                            {marcas.map((m) => (
                                <i key={m} className="grafico-linha" style={{ bottom: `${m}%` }} aria-hidden="true" />
                            ))}

                            <div className="grafico-colunas">
                                {consumoMensal.map((d, i) => {
                                    const atual = i === ultimo;

                                    return (
                                        <div
                                            key={d.mes}
                                            className={`coluna${atual ? ' atual' : ''}`}
                                            tabIndex={0}
                                            role="img"
                                            aria-label={`${d.nomeMes}: ${reais.format(d.valor * 1000)}`}
                                        >
                                            <div className="coluna-barra" style={{ height: `${d.valor}%` }}>
                                                {atual && <span className="coluna-valor">{numero1.format(d.valor)} mil</span>}
                                            </div>

                                            <div
                                                className="dica"
                                                style={{ bottom: `calc(${d.valor}% + ${atual ? 38 : 12}px)` }}
                                            >
                                                <strong>{reais.format(d.valor * 1000)}</strong>
                                                <span>{d.nomeMes}</span>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="grafico-meses" aria-hidden="true">
                            {consumoMensal.map((d) => (
                                <span key={d.mes}>{d.mes}</span>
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
                                <th className="numerico">Gasto</th>
                                <th className="numerico">Variação</th>
                            </tr>
                        </thead>
                        <tbody>
                            {consumoMensal.map((d, i) => (
                                <tr key={d.mes}>
                                    <td>{d.nomeMes}</td>
                                    <td className="numerico">{reais.format(d.valor * 1000)}</td>
                                    <td className="numerico">
                                        {i === 0 ? '—' : variacao(d.valor, consumoMensal[i - 1].valor)}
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
    const total = situacao.reduce((soma, item) => soma + item.total, 0);
    const resumo = situacao.map((i) => `${i.nome}: ${i.total}`).join(', ');

    return (
        <section className="dash-card" aria-labelledby="titulo-situacao">
            <header className="dash-card-cabecalho">
                <div>
                    <h2 id="titulo-situacao">Situação da frota</h2>
                    <p>Veículos por status hoje</p>
                </div>
            </header>

            <div className="situacao-total">
                <strong>{total}</strong>
                <span>veículos na frota</span>
            </div>

            <div className="barra-segmentada" role="img" aria-label={`${resumo}, de ${total} veículos`}>
                {situacao.map((item) => (
                    <span
                        key={item.nome}
                        className="barra-segmento"
                        title={`${item.nome}: ${item.total} (${percentual.format(item.total / total)})`}
                        style={{ flex: `${item.total} 1 0`, background: item.cor }}
                    />
                ))}
            </div>

            <ul className="situacao-lista">
                {situacao.map((item) => (
                    <li key={item.nome}>
                        <span className="situacao-marca" style={{ background: item.cor }} aria-hidden="true" />
                        <span className="situacao-nome">{item.nome}</span>
                        <strong>{item.total}</strong>
                        <span className="situacao-pct">{percentual.format(item.total / total)}</span>
                    </li>
                ))}
            </ul>

            <Link to="/veiculos" className="dash-link">
                Ver todos os veículos
            </Link>
        </section>
    );
}
