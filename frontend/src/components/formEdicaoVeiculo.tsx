import { useEffect, useState, type ChangeEvent, type SubmitEvent } from "react";
import { apiFetch } from "../service/api";
import "./css/formEdicaoVeiculo.css";

interface DadosEdicao {
    id: number;
    tipoManutencao: string;
    kmAtual: number;
    kmManutencao?: number;
    dataUltimaManutencao?: string;
    proximaKm: number;
    proximaData: string;
    observacoes?: string;
    numeroAuto?: string | null;
    dataInfracao?: string;
    codigoRenainf?: string;
    dataEmissao?: string;
    motorista?: string;
    vencimento?: string;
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
}

interface Props {
    veiculo: DadosEdicao;
    aoCancelar: () => void;
    aoSalvar: () => void;
    aoMudarAlteracao: (alterado: boolean) => void;
}

type TipoCampo = "text" | "number" | "date" | "textarea" | "select";

interface Campo {
    nome: keyof Formulario;
    rotulo: string;
    tipo: TipoCampo;
    obrigatorio?: boolean;
    maximo?: number;
    opcoes?: { valor: string; rotulo: string }[]; // só para select
}

const CATEGORIAS = ["a", "b", "c", "d", "e"].map((c) => ({ valor: c, rotulo: c.toUpperCase() }));

const dia = (iso?: string) => iso?.slice(0, 10) ?? "";

const paraFormulario = (v: DadosEdicao) => ({
    // Identificação
    marca_veiculo: v.marca ?? "",
    modelo: v.modelo ?? "",
    tipo_veiculo: v.tipoVeiculo ?? "",
    cor: v.cor ?? "",
    ano_fabricacao_veiculo: String(v.anoFabricacao ?? ""),
    exercicio: String(v.exercicio ?? ""),
    secretaria: v.secretaria ?? "",
    categoria_minima_cnh: v.categoriaMinimaCnh ?? "",
    // Documentação
    renavam: v.renavam ?? "",
    chassi: v.chassi ?? "",
    n_crv: v.numeroCrv ?? "",
    n_seguranca_crv: v.numeroSegurancaCrv ?? "",
    cod_seguranca_crv: v.codigoSegurancaCrv ?? "",
    // Motorização
    motor: v.motor ?? "",
    potencia_cilindrada: v.potenciaCilindrada ?? "",
    carroceria: v.carroceria ?? "",
    // Manutenção
    manutencao: v.tipoManutencao ?? "",
    ultima_manutencao_data: dia(v.dataUltimaManutencao),
    ultima_manutencao_km: String(v.kmManutencao ?? ""),
    km_atual: String(v.kmAtual ?? ""),
    proxima_manutencao_km: String(v.proximaKm ?? ""),
    proxima_manutencao_data: dia(v.proximaData),
    observacoes: v.observacoes ?? "",
    // Infração
    n_do_auto: v.numeroAuto ?? "",
    data_infracao: dia(v.dataInfracao),
    cod_renainf: v.codigoRenainf ?? "",
    data_emissao: dia(v.dataEmissao),
    motorista: v.motorista ?? "",
    vencimento: dia(v.vencimento),
});

type Formulario = ReturnType<typeof paraFormulario>;

const SECOES: [string, Campo[]][] = [
    ["Identificação", [
        { nome: "marca_veiculo", rotulo: "Marca", tipo: "text", maximo: 100 },
        { nome: "modelo", rotulo: "Modelo", tipo: "text", maximo: 100 },
        { nome: "tipo_veiculo", rotulo: "Tipo de veículo", tipo: "text", maximo: 150 },
        { nome: "cor", rotulo: "Cor", tipo: "text", maximo: 40 },
        { nome: "ano_fabricacao_veiculo", rotulo: "Ano de fabricação", tipo: "number" },
        { nome: "exercicio", rotulo: "Exercício", tipo: "number" },
        { nome: "secretaria", rotulo: "Secretaria", tipo: "text", maximo: 40 },
        { nome: "categoria_minima_cnh", rotulo: "Categoria mínima da CNH", tipo: "select", opcoes: CATEGORIAS },
    ]],
    ["Documentação", [
        { nome: "renavam", rotulo: "Renavam", tipo: "text", maximo: 11 },
        { nome: "chassi", rotulo: "Chassi", tipo: "text", maximo: 100 },
        { nome: "n_crv", rotulo: "Nº do CRV", tipo: "text", maximo: 20 },
        { nome: "n_seguranca_crv", rotulo: "Nº de segurança do CRV", tipo: "text", maximo: 20 },
        { nome: "cod_seguranca_crv", rotulo: "Cód. de segurança do CRV", tipo: "text", maximo: 20 },
    ]],
    ["Motorização", [
        { nome: "motor", rotulo: "Motor", tipo: "text", maximo: 70 },
        { nome: "potencia_cilindrada", rotulo: "Potência / cilindrada", tipo: "text", maximo: 50 },
        { nome: "carroceria", rotulo: "Carroceria", tipo: "text", maximo: 50 },
    ]],
    ["Manutenção", [
        { nome: "manutencao", rotulo: "Tipo de manutenção", tipo: "textarea", obrigatorio: true },
        { nome: "ultima_manutencao_data", rotulo: "Data da última manutenção", tipo: "date", obrigatorio: true },
        { nome: "ultima_manutencao_km", rotulo: "Km da manutenção", tipo: "number", obrigatorio: true },
        { nome: "km_atual", rotulo: "Km atual", tipo: "number", obrigatorio: true },
        { nome: "proxima_manutencao_km", rotulo: "Próxima manutenção (Km)", tipo: "number", obrigatorio: true },
        { nome: "proxima_manutencao_data", rotulo: "Próxima manutenção (data)", tipo: "date", obrigatorio: true },
        { nome: "observacoes", rotulo: "Observações", tipo: "textarea", maximo: 500 },
    ]],
    ["Infração", [
        { nome: "n_do_auto", rotulo: "Nº do Auto", tipo: "text", maximo: 30 },
        { nome: "data_infracao", rotulo: "Data da infração", tipo: "date" },
        { nome: "cod_renainf", rotulo: "Cód. RENAINF", tipo: "text", maximo: 30 },
        { nome: "data_emissao", rotulo: "Data da emissão", tipo: "date" },
        { nome: "motorista", rotulo: "Motorista", tipo: "text", maximo: 80 },
        { nome: "vencimento", rotulo: "Vencimento", tipo: "date" },
    ]],
];

const CAMPOS = SECOES.flatMap(([, campos]) => campos);

// Converte o texto do input para o formato que o DTO espera
const paraApi = (campo: Campo, valor: string) => {
    const texto = valor.trim();
    if (campo.nome === "observacoes") return texto;
    if (texto === "") return null;
    if (campo.tipo === "number") return Number(texto);
    if (campo.tipo === "date") return `${texto}T00:00:00.000Z`;
    return texto;
};

export default function FormEdicaoVeiculo({ veiculo, aoCancelar, aoSalvar, aoMudarAlteracao }: Props) {
    const [inicial] = useState(() => paraFormulario(veiculo));
    const [form, setForm] = useState(inicial);
    const [salvando, setSalvando] = useState(false);
    const [erro, setErro] = useState<string | null>(null);

    // Só o que mudou vai no PATCH
    const alterados = CAMPOS.filter((c) => form[c.nome] !== inicial[c.nome]);
    const alterado = alterados.length > 0;

    useEffect(() => {
        aoMudarAlteracao(alterado);
    }, [alterado, aoMudarAlteracao]);

    async function salvar(e: SubmitEvent<HTMLFormElement>) {
        e.preventDefault();

        const vazio = CAMPOS.find((c) => c.obrigatorio && form[c.nome].trim() === "");
        if (vazio) {
            setErro(`Preencha o campo "${vazio.rotulo}"`);
            return;
        }

        setSalvando(true);
        setErro(null);

        try {
            const corpo = Object.fromEntries(alterados.map((c) => [c.nome, paraApi(c, form[c.nome])]));
            const resposta = await apiFetch(`/veiculos/${veiculo.id}`, {
                method: "PATCH",
                body: JSON.stringify(corpo),
            });

            if (!resposta.ok) {
                const dados = await resposta.json().catch(() => null);
                const mensagem = Array.isArray(dados?.message) ? dados.message.join(". ") : dados?.message;
                throw new Error(mensagem || "Não foi possível salvar o veículo");
            }

            aoSalvar();
        } catch (error) {
            setErro(error instanceof Error ? error.message : "Não foi possível salvar o veículo");
        } finally {
            setSalvando(false);
        }
    }

    return (
        <form className="veiculos-form" onSubmit={salvar}>
            {SECOES.map(([titulo, campos]) => (
                <section key={titulo}>
                    <h3>{titulo}</h3>
                    {campos.map((c) => {
                        const props = {
                            value: form[c.nome],
                            required: c.obrigatorio,
                            disabled: salvando,
                            onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
                                const valor = e.target.value;
                                setForm((f) => ({ ...f, [c.nome]: valor }));
                            },
                        };

                        return (
                            <label key={c.nome}>
                                <span>{c.rotulo}</span>
                                {c.tipo === "textarea" ? (
                                    <textarea rows={3} maxLength={c.maximo} {...props} />
                                ) : c.tipo === "select" ? (
                                    <select {...props}>
                                        <option value="">Selecione</option>
                                        {c.opcoes?.map((o) => (
                                            <option key={o.valor} value={o.valor}>{o.rotulo}</option>
                                        ))}
                                    </select>
                                ) : (
                                    <input
                                        type={c.tipo}
                                        maxLength={c.maximo}
                                        min={c.tipo === "number" ? 0 : undefined}
                                        step={c.tipo === "number" ? 1 : undefined}
                                        {...props}
                                    />
                                )}
                            </label>
                        );
                    })}
                </section>
            ))}

            <div className="veiculos-form-rodape">
                {erro && <p role="alert">{erro}</p>}
                <button type="button" className="btn-cs-contorno" onClick={aoCancelar} disabled={salvando}>
                    Cancelar
                </button>
                <button type="submit" className="veiculos-form-salvar btn-cs-primaria-grad" disabled={!alterado || salvando}>
                    {salvando ? "Salvando..." : "Salvar"}
                </button>
            </div>
        </form>
    );
}