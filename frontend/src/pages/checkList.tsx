import { useState } from 'react';
import type { ChangeEvent } from 'react';
import brasao from '../assets/brasao.webp'
import iconTransportes from '../assets/sectran.png'
import '../css/checkList.css'
import { useSearchParams } from 'react-router';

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
    const [imagens, setImagens] = useState<{ arquivo: File; url: string }[]>([]);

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

    return (
        <>
            <header className='cab_check-list display-flex'>
                <div className='cab_icon_check-list'>
                    <img 
                        src={brasao} 
                        alt="Brasão da prefeitura" 
                        className='icon_check-list'
                        height={48}
                    />
                </div>

                <div className='cab_texto_check-list display-flex'>
                    <h1>Santa Maria de Jetibá</h1>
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
            </header>

            <main className="check-corpo">
                <form className="check-form display-grid">
                    <div className="check-duplo">
                        <div className="check-campo display-grid">
                            <label htmlFor="nome">Nome do motorista</label>
                            <input
                                type="text"
                                name="nome"
                                id="nome"
                                autoComplete="name"
                                placeholder='Nome completo do motorista'
                                required
                            />
                        </div>

                        <div className="check-campo display-grid">
                            <label htmlFor="matricula">Matrícula do motorista</label>
                            <input 
                                type="text" 
                                inputMode="numeric" 
                                name="matricula" 
                                id="matricula" 
                                autoComplete="off" 
                                placeholder='Matrícula do motorista'
                                required
                            />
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
                            onClick={() => setDefeitoVeiculo((defeito) => !defeito)}
                        />
                        <span className="check-defeito-texto">
                            <strong>Encontrei algum defeito no veículo</strong>
                            <small>Marque se algo não está funcionando bem ou chamou a sua atenção.</small>
                        </span>
                    </label>

                    {defeitoVeiculo && (
                        <div className='check-campo display-grid'>
                            <select name="defeitos" id="defeitos">
                                <option value="">Selecione</option>
                                {defeitos.map((defeito) => (
                                    <option key={defeito} value={defeito}>{defeito}</option>
                                ))}
                            </select>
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
                        <button type="submit" className='btn-cs-primaria-grad'>
                            Enviar
                        </button>
                    </div>
                </form>
            </main>
        </>
    );
};