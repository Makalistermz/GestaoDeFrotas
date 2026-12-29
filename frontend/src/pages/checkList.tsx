import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, SubmitEvent } from 'react';
import brasao from '../assets/brasao.webp'
import iconTransportes from '../assets/sectran.webp'
import '../css/checkList.css'
import { useSearchParams } from 'react-router';
import ModalFeedback from '../components/modalFeedback';
import { apiFetch } from '../service/api';
import { comprimirParaWebP } from '../utils/comprimirImagem';

const MAX_IMAGENS = 3;

const defeitos = [
    'BUZINA',
    'CARTÃO ABASTECIMENTO/SEGURO',
    'CHAVES DO VEÍCULO',
    'CINTOS DE SEGURANÇA',
    'AR CONDICIONADO',
    'DOC. DO CONDUTOR',
    'DOC. DO VEÍCULO',
    'EXTINTOR',
    'FREIO DE MÃO',
    'LUZ ANOMALIA PAINEL',
    'LUZ INTERNA',
    'MANOPLA CÂMBIO',
    'QUEBRA SOL',
    'VIDROS/CONTROLES',
    'BATERIA',
    'CORREIAS/TENSORES',
    'FLUIDO DE FREIO',
    'ÓLEO MOTOR',
    'ARREFECIMENTO',
    'VAZAMENTOS',
    'FAROL DE MILHA',
    'LUZ DE PLACA',
    'LUZ DE FREIO',
    'LUZ DE RÉ',
    'FAROIS PRINCIPAIS',
    'SETA',
    'LANTERNA',
    'LUZES LATERAIS',
    'PISCA ALERTA',
    'SIRENE',
    'GIROFLEX',
    'LIMPADOR/LAVADOR',
    'PARABRISA',
    'PARA-CHOQUE DIANT.',
    'PARA-CHOQUE TRAS.',
    'RETROVISORES',
    'VIDRO TRASEIRO',
    'FECHAMENTO JANELAS',
    'LATARIA (AVARIAS)',
    'PORTA LATERAL',
    'PORTA TRASEIRA',
    'PORTAS DIANTEIRAS',
    'ALINHAMENTO',
    'CALIBRAGEM PNEUS',
    'CHAVE RODA/MACACO',
    'FREIOS GERAL',
    'STEPE',
    'PNEUS (ESTADO)',
    'SUSPENSÃO',
    'LIMPEZA GERAL',
];

export default function CheckList() {
    const [defeitoVeiculo, setDefeitoVeiculo] = useState(false);
    const [defeitosSelecionados, setDefeitosSelecionados] = useState<string[]>([]);
    const [buscaDefeito, setBuscaDefeito] = useState('');
    const [imagens, setImagens] = useState<{ arquivo: File; url: string }[]>([]);
    const [enviando, setEnviando] = useState(false);
    const [matricula, setMatricula] = useState('');
    const [nomeMotorista, setNomeMotorista] = useState('');
    const [buscandoMotorista, setBuscandoMotorista] = useState(false);
    const [erroMotorista, setErroMotorista] = useState('');
    const [checklistPendenteFotosId, setChecklistPendenteFotosId] = useState<number | null>(null);
    const [feedBack, setFeedBack] = useState({
        aberto: false,
        tipo: "erro" as "erro" | "sucesso",
        mensagem: ""
    });
    const formRef = useRef<HTMLFormElement>(null);

    useEffect(() => {
        const matriculaLimpa = matricula.trim();

        if (!matriculaLimpa) {
            setNomeMotorista('');
            setErroMotorista('');
            setBuscandoMotorista(false);
            return;
        }

        let cancelado = false;
        const timer = setTimeout(async () => {
            setBuscandoMotorista(true);
            setErroMotorista('');

            try {
                const resposta = await apiFetch(
                    `/motorista/matricula/${encodeURIComponent(matriculaLimpa)}`
                );

                if (cancelado) return;

                if (resposta.status === 404) {
                    setNomeMotorista('');
                    setErroMotorista('Motorista não encontrado para esta matrícula.');
                    return;
                }

                if (!resposta.ok) {
                    setNomeMotorista('');
                    setErroMotorista('Não foi possível buscar o motorista.');
                    return;
                }

                const motorista: { nome: string } = await resposta.json();
                setNomeMotorista(motorista.nome);
            } catch {
                if (!cancelado) {
                    setNomeMotorista('');
                    setErroMotorista('Erro ao buscar o motorista.');
                }
            } finally {
                if (!cancelado) {
                    setBuscandoMotorista(false);
                }
            }
        }, 400);

        return () => {
            cancelado = true;
            clearTimeout(timer);
        };
    }, [matricula]);

    const [params] = useSearchParams();
    const placa = params.get('placa');

    // Só entram imagens, até o limite de vagas que sobrou
    function escolherImagens(evento: ChangeEvent<HTMLInputElement>) {
        const escolhidas = Array.from(evento.target.files ?? []).filter((arquivo) => arquivo.type.startsWith('image/'));
        evento.target.value = ''; // permite escolher o mesmo arquivo de novo

        const novas = escolhidas
            .slice(0, MAX_IMAGENS - imagens.length)
            .map((arquivo) => ({ arquivo, url: URL.createObjectURL(arquivo) }));

        setImagens([...imagens, ...novas]);
    }

    function removerImagem(indice: number) {
        URL.revokeObjectURL(imagens[indice].url);
        setImagens(imagens.filter((_, i) => i !== indice));
    }

    function alternarDefeito(defeito: string) {
        setDefeitosSelecionados((atuais) =>
            atuais.includes(defeito)
                ? atuais.filter((item) => item !== defeito)
                : [...atuais, defeito]
        );
    }

    const defeitosFiltrados = defeitos.filter((defeito) =>
        defeito.toLowerCase().includes(buscaDefeito.trim().toLowerCase())
    );

    function limparFormulario() {
        imagens.forEach(({ url }) => URL.revokeObjectURL(url));
        setImagens([]);
        setDefeitoVeiculo(false);
        setDefeitosSelecionados([]);
        setBuscaDefeito('');
        setChecklistPendenteFotosId(null);
        setMatricula('');
        setNomeMotorista('');
        setErroMotorista('');
        formRef.current?.reset();
    }

    async function enviarFotos(checklistId: number) {
        const fotosFormData = new FormData();
        const comprimidas = await Promise.all(
            imagens.map(({ arquivo }) => comprimirParaWebP(arquivo))
        );

        comprimidas.forEach((foto) => {
            fotosFormData.append("fotos", foto);
        });

        const respostaFotos = await apiFetch(
            `/checklist/checklists/${checklistId}/fotos`,
            {
                method: "POST",
                body: fotosFormData,
            }
        );

        if (!respostaFotos.ok) {
            const erroFotos = await respostaFotos.json().catch(() => null);
            const mensagemFotos = Array.isArray(erroFotos?.message)
                ? erroFotos.message.join("\n")
                : erroFotos?.message ?? "Check-list salvo, mas não foi possível enviar as fotos. Tente reenviar.";
            throw new Error(mensagemFotos);
        }
    }

    async function reenviarFotos() {
        if (enviando || checklistPendenteFotosId === null) return;

        if (imagens.length === 0) {
            limparFormulario();
            setFeedBack({
                aberto: true,
                tipo: "sucesso",
                mensagem: "Check-list finalizado sem fotos."
            });
            return;
        }

        setEnviando(true);
        try {
            await enviarFotos(checklistPendenteFotosId);
            limparFormulario();
            setFeedBack({
                aberto: true,
                tipo: "sucesso",
                mensagem: "Fotos reenviadas e check-list concluído com sucesso!"
            });
        } catch (error) {
            setFeedBack({
                aberto: true,
                tipo: "erro",
                mensagem: error instanceof Error
                    ? error.message
                    : "Não foi possível reenviar as fotos. Tente novamente."
            });
            console.error(error);
        } finally {
            setEnviando(false);
        }
    }

    async function enviarCheckList(evento: SubmitEvent<HTMLFormElement>) {
        evento.preventDefault();
        if (enviando) return;

        // Se o check-list já foi salvo e só as fotos falharam, não duplica o registro
        if (checklistPendenteFotosId !== null) {
            await reenviarFotos();
            return;
        }

        const formulario = evento.currentTarget;
        const dadosForm = new FormData(formulario);

        const quilometragemTexto = String(dadosForm.get("quilometragem") ?? "").replace(/\D/g, "");
        if (!quilometragemTexto) {
            setFeedBack({
                aberto: true,
                tipo: "erro",
                mensagem: "Informe uma quilometragem válida."
            });
            return;
        }

        const payload = {
            nome_motorista: String(dadosForm.get("nome") ?? "").trim(),
            matricula: String(dadosForm.get("matricula") ?? "").trim(),
            placa_veiculo: String(dadosForm.get("placa") ?? "").trim().toLocaleLowerCase(),
            quilometragem: Number(quilometragemTexto),
            tem_defeito: defeitoVeiculo,
            defeito_selecionado: defeitoVeiculo && defeitosSelecionados.length > 0
                ? defeitosSelecionados.join(', ')
                : undefined,
            detalhes_defeitos: defeitoVeiculo
                ? String(dadosForm.get("detalhes") ?? "").trim() || undefined
                : undefined,
        };

        setEnviando(true);

        try {
            const resposta = await apiFetch("/checklist", {
                method: "POST",
                body: JSON.stringify(payload),
            });

            if (!resposta.ok) {
                const erro = await resposta.json().catch(() => null);
                const mensagem = Array.isArray(erro?.message)
                    ? erro.message.join("\n")
                    : erro?.message ?? "Não foi possível enviar o check-list.";
                throw new Error(mensagem);
            }

            const checklistCriado: { id: number } = await resposta.json();

            if (imagens.length > 0) {
                try {
                    await enviarFotos(checklistCriado.id);
                } catch (erroFotos) {
                    setChecklistPendenteFotosId(checklistCriado.id);
                    throw erroFotos;
                }
            }

            limparFormulario();

            setFeedBack({
                aberto: true,
                tipo: "sucesso",
                mensagem: "Check-list enviado com sucesso!"
            });
        } catch (error) {
            setFeedBack({
                aberto: true,
                tipo: "erro",
                mensagem: error instanceof Error ? error.message : "Erro ao enviar o check-list."
            });

            console.error(error);
        } finally {
            setEnviando(false);
        }
    }

    return (
        <>
            <header className='cab_check-list'>
                <div className='cab_barra'>Santa Maria de Jetibá — Espírito Santo</div>

                <div className='cab_faixa display-flex'>
                    <div className='cab_icon_check-list'>
                        <img 
                            src={brasao} 
                            alt="Brasão da prefeitura" 
                            className='icon_check-list'
                            height={48}
                        />
                    </div>

                    <div className='cab_texto_check-list display-flex'>
                        <h1>Prefeitura de Santa Maria de Jetibá</h1>
                        <span>Check-List</span>
                    </div>

                    <div className='cab_icon_check-list'>
                        <img 
                            src={iconTransportes} 
                            alt="Icone da secretaria de transportes" 
                            className='icon_check-list'
                            height={48}
                        />
                    </div>
                </div>

                <div className='filete' aria-hidden="true"><i /><i /><i /><i /></div>
            </header>

            <main className="check-corpo">
                <form ref={formRef} className="check-form display-grid" onSubmit={enviarCheckList}>
                    <div className="check-duplo">
                        <div className="check-campo display-grid">
                            <label htmlFor="matricula">Matrícula do motorista</label>
                            <input 
                                type="text" 
                                inputMode="numeric" 
                                name="matricula" 
                                id="matricula" 
                                autoComplete="off" 
                                placeholder='Matrícula do motorista'
                                value={matricula}
                                onChange={(e) => setMatricula(e.target.value)}
                                required
                            />
                        </div>

                        <div className="check-campo display-grid">
                            <label htmlFor="nome">Nome do motorista</label>
                            <input
                                type="text"
                                name="nome"
                                id="nome"
                                autoComplete="name"
                                placeholder={buscandoMotorista ? 'Buscando motorista...' : 'Nome completo do motorista'}
                                value={nomeMotorista}
                                onChange={(e) => setNomeMotorista(e.target.value)}
                                required
                            />
                            {erroMotorista && <small>{erroMotorista}</small>}
                        </div>
                    </div>

                    <div className="check-campo display-grid">
                        <label htmlFor="placa">Placa do veículo</label>
                        <input 
                            type="text" 
                            name="placa" 
                            id="placa" 
                            maxLength={7} 
                            autoCapitalize="characters"
                            value={placa ?? ''} 
                            autoComplete="off" 
                            required
                        />
                    </div>

                    <div className="check-campo display-grid">
                        <label htmlFor="quilometragem">Quilometragem (KM)</label>
                        <input 
                            type="text" 
                            name='quilometragem' 
                            id='quilometragem' 
                            autoComplete='off' 
                            placeholder='KM Atual' 
                            required
                        />
                    </div>

                    <label className="check-defeito display-flex" htmlFor="defeito">
                        <input 
                            type="checkbox" 
                            name="defeito" 
                            id="defeito" 
                            checked={defeitoVeiculo}
                            onChange={(e) => {
                                const marcado = e.target.checked;
                                setDefeitoVeiculo(marcado);
                                if (!marcado) {
                                    setDefeitosSelecionados([]);
                                    setBuscaDefeito('');
                                }
                            }}
                        />
                        <span className="check-defeito-texto">
                            <strong>Encontrei algum defeito no veículo</strong>
                            <small>Marque se algo não está funcionando bem ou chamou a sua atenção.</small>
                        </span>
                    </label>

                    {defeitoVeiculo && (
                        <div className='check-campo display-grid'>
                            <div className="check-defeitos-topo display-flex">
                                <label htmlFor="busca-defeito">
                                    Quais defeitos? ({defeitosSelecionados.length} {defeitosSelecionados.length === 1 ? 'selecionado' : 'selecionados'})
                                </label>
                                {defeitosSelecionados.length > 0 && (
                                    <button
                                        type="button"
                                        className="check-defeitos-limpar"
                                        onClick={() => setDefeitosSelecionados([])}
                                    >
                                        Limpar seleção
                                    </button>
                                )}
                            </div>

                            <input
                                type="search"
                                id="busca-defeito"
                                placeholder="Filtrar defeito..."
                                value={buscaDefeito}
                                onChange={(e) => setBuscaDefeito(e.target.value)}
                            />

                            <div className="check-defeitos-lista" role="group" aria-label="Lista de defeitos">
                                {defeitosFiltrados.map((defeito) => {
                                    const selecionado = defeitosSelecionados.includes(defeito);
                                    return (
                                        <label
                                            key={defeito}
                                            className={`check-defeito-item${selecionado ? ' selecionado' : ''}`}
                                        >
                                            <input
                                                type="checkbox"
                                                name="defeitos"
                                                value={defeito}
                                                checked={selecionado}
                                                onChange={() => alternarDefeito(defeito)}
                                            />
                                            <span>{defeito}</span>
                                        </label>
                                    );
                                })}

                                {defeitosFiltrados.length === 0 && (
                                    <p className="check-defeitos-vazio">Nenhum defeito encontrado.</p>
                                )}
                            </div>
                        </div>
                    )}

                    <div className="check-campo display-grid">
                        <label htmlFor="detalhes">Detalhes</label>
                        <textarea name="detalhes" id="detalhes" rows={4} placeholder='Relate detalhes das avarias...' />
                    </div>

                    <div className="check-campo display-grid">
                        <span className="check-campo-titulo">Fotos das Avarias ({imagens.length}/{MAX_IMAGENS})</span>

                        <div className="check-imagens display-flex">
                            {imagens.map(({ url }, indice) => (
                                <div className="check-imagem" key={url}>
                                    <img src={url} alt={`Foto ${indice + 1} selecionada`} />
                                    <button
                                        type="button"
                                        onClick={() => removerImagem(indice)}
                                        aria-label={`Remover foto ${indice + 1}`}
                                    >
                                        ×
                                    </button>
                                </div>
                            ))}

                            {imagens.length < MAX_IMAGENS && (
                                <label className="check-imagem-adicionar">
                                    <input
                                        type="file"
                                        name="imagens"
                                        accept="image/*"
                                        multiple
                                        onChange={escolherImagens}
                                    />
                                    <span aria-hidden="true">+</span>
                                    Adicionar foto
                                </label>
                            )}
                        </div>
                    </div>

                    <div className='btn-enviar_check-list display-flex'>
                        {checklistPendenteFotosId !== null ? (
                            <>
                                <button
                                    type="button"
                                    className='btn-cs-destaque'
                                    onClick={reenviarFotos}
                                    disabled={enviando}
                                >
                                    {enviando ? 'Reenviando...' : 'Reenviar fotos'}
                                </button>
                                <button
                                    type="button"
                                    className='btn-cs-contorno'
                                    onClick={limparFormulario}
                                    disabled={enviando}
                                >
                                    Concluir sem fotos
                                </button>
                            </>
                        ) : (
                            <button type="submit" className='btn-cs-destaque' disabled={enviando}>
                                {enviando ? 'Enviando...' : 'Enviar'}
                            </button>
                        )}
                    </div>
                </form>

                <ModalFeedback
                    aberto={feedBack.aberto}
                    tipo={feedBack.tipo}
                    mensagem={feedBack.mensagem}
                    aoFechar={() => {
                        setFeedBack((estadoAtual) => ({
                            ...estadoAtual,
                            aberto: false
                        }));
                    }}
                />
            </main>
        </>
    );
};