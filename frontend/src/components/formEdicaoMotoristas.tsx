import { useEffect, useState, type ChangeEvent, type SubmitEvent } from "react";
import { apiFetch } from "../service/api";
import { mascaraCpf } from "../utils/mascaras";
import "./css/formEdicaoVeiculo.css"; // mesmo visual do formulário da cortina de veículos

interface DadosEdicao {
    id: number;
    nome: string;
    cpf: string | null;
    data_nascimento: string | null;
    matricula: string | null;
    n_registro_cnh: string | null;
    categoria: string | null; // "a,b"
    validade: string | null;
    primeira_habilitacao: string | null;
    data_emissao: string | null;
    secretaria: string | null;
}

interface Props {
    motorista: DadosEdicao;
    aoCancelar: () => void;
    aoSalvar: () => void;
    aoMudarAlteracao: (alterado: boolean) => void;
}

const dia = (iso: string | null) => iso?.slice(0, 10) ?? "";

const paraFormulario = (m: DadosEdicao) => ({
    nome: m.nome ?? "",
    cpf: m.cpf ? mascaraCpf(m.cpf) : "",
    data_nascimento: dia(m.data_nascimento),
    matricula: m.matricula ?? "",
    secretaria: m.secretaria ?? "",
    n_registro_cnh: m.n_registro_cnh ?? "",
    categoria: (m.categoria ?? "")
        .split(",")
        .map((c) => c.trim().toUpperCase())
        .filter(Boolean)
        .join(", "),
    validade: dia(m.validade),
    primeira_habilitacao: dia(m.primeira_habilitacao),
    data_emissao: dia(m.data_emissao),
});

type Formulario = ReturnType<typeof paraFormulario>;

interface Campo {
    nome: keyof Formulario;
    rotulo: string;
    tipo: "text" | "date";
    obrigatorio?: boolean;
    maximo?: number;
    dica?: string;
}

const SECOES: [string, Campo[]][] = [
    ["Dados pessoais", [
        { nome: "nome", rotulo: "Nome", tipo: "text", obrigatorio: true, maximo: 120 },
        { nome: "cpf", rotulo: "CPF", tipo: "text", obrigatorio: true, maximo: 14 },
        { nome: "data_nascimento", rotulo: "Data de nascimento", tipo: "date" },
        { nome: "matricula", rotulo: "Matrícula", tipo: "text", obrigatorio: true, maximo: 30 },
        { nome: "secretaria", rotulo: "Secretaria", tipo: "text", maximo: 80 },
    ]],
    ["Habilitação (CNH)", [
        { nome: "n_registro_cnh", rotulo: "Nº de registro da CNH", tipo: "text", obrigatorio: true, maximo: 14 },
        { nome: "categoria", rotulo: "Categorias (ex.: A, B)", tipo: "text", obrigatorio: true, maximo: 20 },
        { nome: "validade", rotulo: "Validade", tipo: "date", obrigatorio: true },
        { nome: "primeira_habilitacao", rotulo: "Primeira habilitação", tipo: "date" },
        { nome: "data_emissao", rotulo: "Data de emissão", tipo: "date" },
    ]],
];

const CAMPOS = SECOES.flatMap(([, campos]) => campos);

const listaCategorias = (texto: string) => texto.split(/[\s,;]+/).filter(Boolean);

// Devolve a mensagem de erro do formulário, ou null se estiver tudo certo
function validar(form: Formulario): string | null {
    const vazio = CAMPOS.find((c) => c.obrigatorio && form[c.nome].trim() === "");
    if (vazio) return `Preencha o campo "${vazio.rotulo}"`;

    if (form.cpf.replace(/\D/g, "").length !== 11) return "O CPF tem 11 dígitos";
    if (form.n_registro_cnh.replace(/\D/g, "").length < 8 || 
        form.n_registro_cnh.replace(/\D/g, "").length > 11
    ) return "Tamanho da CNH inválida";

    const categorias = listaCategorias(form.categoria);
    if (categorias.length === 0 || categorias.some((c) => !/^[A-E]$/i.test(c))) {
        return "Categorias válidas: A, B, C, D e E";
    }

    return null;
}

// Converte o texto do input para o formato que a API espera
function paraApi(campo: Campo, valor: string) {
    const texto = valor.trim();

    if (campo.nome === "cpf" || campo.nome === "n_registro_cnh") return texto.replace(/\D/g, "");
    // A API espera uma lista, sem repetidas: ["a", "b"]
    if (campo.nome === "categoria") return [...new Set(listaCategorias(texto).map((c) => c.toLowerCase()))];
    // A API só aceita null na secretaria; nos outros campos vazios, não manda nada
    if (texto === "") return campo.nome === "secretaria" ? null : undefined;
    if (campo.tipo === "date") return `${texto}T00:00:00.000Z`;
    return texto;
}

export default function FormEdicaoMotorista({ motorista, aoCancelar, aoSalvar, aoMudarAlteracao }: Props) {
    const [inicial] = useState(() => paraFormulario(motorista));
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

        const mensagem = validar(form);
        if (mensagem) {
            setErro(mensagem);
            return;
        }

        setSalvando(true);
        setErro(null);

        try {
            const corpo = Object.fromEntries(alterados.map((c) => [c.nome, paraApi(c, form[c.nome])]));
            const resposta = await apiFetch(`/motorista/${motorista.id}/atualizar`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(corpo),
            });

            if (!resposta.ok) {
                const dados = await resposta.json().catch(() => null);
                const detalhe = Array.isArray(dados?.message) ? dados.message.join(". ") : dados?.message;
                throw new Error(detalhe || "Não foi possível salvar o motorista");
            }

            aoSalvar();
        } catch (error) {
            setErro(error instanceof Error ? error.message : "Não foi possível salvar o motorista");
        } finally {
            setSalvando(false);
        }
    }

    return (
        <form className="veiculos-form" onSubmit={salvar} noValidate>
            {SECOES.map(([titulo, campos]) => (
                <section key={titulo}>
                    <h3>{titulo}</h3>
                    {campos.map((c) => (
                        <label key={c.nome}>
                            <span>{c.rotulo}</span>
                            <input
                                type={c.tipo}
                                name={c.nome}
                                value={form[c.nome]}
                                maxLength={c.maximo}
                                disabled={salvando}
                                autoComplete="off"
                                onChange={(e: ChangeEvent<HTMLInputElement>) => {
                                    const valor = c.nome === "cpf" ? mascaraCpf(e.target.value) : e.target.value;
                                    setForm((f) => ({ ...f, [c.nome]: valor }));
                                }}
                            />
                        </label>
                    ))}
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