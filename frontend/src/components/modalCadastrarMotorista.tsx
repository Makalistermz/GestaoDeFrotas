import Icone from "./icone";
import "./css/modalCadastroVeiculos.css"; // base do modal (painel, cabeçalho, campos, rodapé)
import "./css/modalCadastrarMotorista.css"; // só o que é específico deste modal
import { apiFetch } from "../service/api";
import { useEffect, useState } from "react";
import type { FocusEvent, SubmitEvent, SyntheticEvent } from "react";
import ModalFeedback from "./modalFeedback";
import { mascaraCpf, mascaraNumeros, soDigitos } from "../utils/mascaras";

type ModalCadastrarMotoristaProps = {
    aberto: boolean;
    aoFechar: () => void;
    aoCadastrar: (nomeMotorista: string) => void; // chamado depois de cadastrar com sucesso
};

const CATEGORIAS = ["A", "B", "C", "D", "E"];

// Quantos dias antes do vencimento a CNH passa a ser "atenção"
const DIAS_ATENCAO = 60;

const CAMPOS = [
    "nome",
    "cpf",
    "data_nascimento",
    "matricula",
    "n_registro_cnh",
    "categoria",
    "primeira_habilitacao",
    "data_emissao",
    "validade",
    "secretaria",
] as const;

type Campo = (typeof CAMPOS)[number];
type Valores = {
    nome: string;
    cpf: string;
    data_nascimento: string;
    matricula: string;
    n_registro_cnh: string;
    categoria: string[];
    primeira_habilitacao: string;
    data_emissao: string;
    validade: string;
    secretaria: string;
};
type Erros = Partial<Record<Campo, string>>;

type Regra = string | undefined;

const hoje = () => new Date().toLocaleDateString("sv-SE");

const dataValida = (data: string) => /^\d{4}-\d{2}-\d{2}$/.test(data) && data >= "1900-01-01";

// A CNH vale no máximo 10 anos; a folga de 1 ano evita barrar uma data legítima
const limiteValidade = () => {
    const limite = new Date();
    limite.setFullYear(limite.getFullYear() + 11);
    return limite.toLocaleDateString("sv-SE");
};

// vencida / atenção / válida, calculada a partir da validade
function calcularSituacao(validade: string): "valida" | "atencao" | "vencida" {
    if (validade < hoje()) return "vencida";

    const limite = new Date();
    limite.setDate(limite.getDate() + DIAS_ATENCAO);
    return validade <= limite.toLocaleDateString("sv-SE") ? "atencao" : "valida";
}

function cpfValido(cpf: string) {
    if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;

    const digito = (base: number) => {
        let soma = 0;
        for (let i = 0; i < base; i++) soma += Number(cpf[i]) * (base + 1 - i);
        const resto = (soma * 10) % 11;
        return resto === 10 ? 0 : resto;
    };

    return digito(9) === Number(cpf[9]) && digito(10) === Number(cpf[10]);
}

const MASCARAS: Partial<Record<Campo, (valor: string) => string>> = {
    cpf: mascaraCpf,
    matricula: mascaraNumeros(20),
    n_registro_cnh: mascaraNumeros(11),
};

const campoData = (valor: string, rotulo: string): Regra => {
    if (!valor) return `Informe ${rotulo}`;
    if (!dataValida(valor)) return "Informe uma data válida";
};

function validarNome(nome: string): Regra {
    if (!nome) return "Informe o nome do motorista";
    if (nome.length < 3) return "O nome precisa ter ao menos 3 caracteres";
    if (nome.length > 150) return "O nome deve ter no máximo 150 caracteres";
}

function validarCpf(cpf: string): Regra {
    if (!cpf) return "Informe o CPF";
    if (!cpfValido(soDigitos(cpf))) return "CPF inválido";
}

function validarNascimento(v: Valores): Regra {
    return (
        campoData(v.data_nascimento, "a data de nascimento") ??
        (v.data_nascimento > hoje() ? "A data de nascimento não pode ser futura" : undefined)
    );
}

function validarMatricula(matricula: string): Regra {
    if (!matricula) return "Informe a matrícula do motorista";
    if (!/^\d+$/.test(matricula) || !Number.isSafeInteger(Number(matricula))) {
        return "A matrícula deve conter apenas números";
    }
}

function validarRegistroCnh(registro: string): Regra {
    if (!registro) return "Informe o número de registro da CNH";

    const tamanho = soDigitos(registro).length;
    if (tamanho < 8 || tamanho > 11) return "O registro da CNH tem de 8 a 11 dígitos";
}

function validarPrimeiraHabilitacao(v: Valores): Regra {
    const erroData = campoData(v.primeira_habilitacao, "a data da primeira habilitação");
    if (erroData) return erroData;

    if (v.primeira_habilitacao > hoje()) return "A data não pode ser futura";
    if (v.data_nascimento && v.primeira_habilitacao < v.data_nascimento) {
        return "Não pode ser anterior ao nascimento";
    }
}

function validarEmissao(v: Valores): Regra {
    const erroData = campoData(v.data_emissao, "a data de emissão");
    if (erroData) return erroData;

    if (v.data_emissao > hoje()) return "A data de emissão não pode ser futura";
    if (v.primeira_habilitacao && v.data_emissao < v.primeira_habilitacao) {
        return "Não pode ser anterior à primeira habilitação";
    }
}

function validarValidade(v: Valores): Regra {
    const erroData = campoData(v.validade, "a validade da CNH");
    if (erroData) return erroData;

    if (v.data_emissao && v.validade < v.data_emissao) return "Não pode ser anterior à emissão";
    if (v.validade > limiteValidade()) return "Data muito distante: a CNH vale até 10 anos";
}

function validar(v: Valores): Erros {
    const resultado: Erros = {
        nome: validarNome(v.nome),
        cpf: validarCpf(v.cpf),
        data_nascimento: validarNascimento(v),
        matricula: validarMatricula(v.matricula),
        n_registro_cnh: validarRegistroCnh(v.n_registro_cnh),
        categoria: v.categoria.length === 0 ? "Marque ao menos uma categoria" : undefined,
        primeira_habilitacao: validarPrimeiraHabilitacao(v),
        data_emissao: validarEmissao(v),
        validade: validarValidade(v),
        secretaria: v.secretaria.length > 150 ? "A secretaria deve ter no máximo 150 caracteres" : undefined,
    };

    // Mantém só os campos que realmente têm erro
    return Object.fromEntries(
        Object.entries(resultado).filter(([, mensagem]) => mensagem),
    ) as Erros;
}

const lerCampos = (formulario: HTMLFormElement): Valores => {
    const dados = new FormData(formulario);
    const texto = (campo: string) => String(dados.get(campo) ?? "").trim();

    return {
        nome: texto("nome"),
        cpf: texto("cpf"),
        data_nascimento: texto("data_nascimento"),
        matricula: texto("matricula"),
        n_registro_cnh: texto("n_registro_cnh"),
        categoria: dados.getAll("categoria").map(String),
        primeira_habilitacao: texto("primeira_habilitacao"),
        data_emissao: texto("data_emissao"),
        validade: texto("validade"),
        secretaria: texto("secretaria"),
    };
};

export default function ModalCadastrarMotorista({
    aberto,
    aoFechar,
    aoCadastrar,
}: ModalCadastrarMotoristaProps) {
    const [erros, setErros] = useState<Erros>({});
    const [enviando, setEnviando] = useState(false);
    const [feedback, setFeedBack] = useState({
        aberto: false,
        tipo: "erro" as "erro" | "sucesso",
        mensagem: "",
    });

    // Ao fechar, zera os erros para a próxima abertura
    // (o formulário some junto, então os campos já voltam vazios)
    useEffect(() => {
        if (!aberto) setErros({});
    }, [aberto]);

    // Ao abrir, foca o primeiro campo
    useEffect(() => {
        if (aberto) document.getElementById("nome")?.focus();
    }, [aberto]);

    useEffect(() => {
        if (!aberto) return;
        const aoTeclar = (e: KeyboardEvent) => {
            if (e.key === "Escape" && !enviando && !feedback.aberto) aoFechar();
        };
        window.addEventListener("keydown", aoTeclar);
        return () => window.removeEventListener("keydown", aoTeclar);
    }, [aberto, enviando, feedback.aberto, aoFechar]);

    const atributos = (campo: Campo) => ({
        "aria-invalid": erros[campo] ? true : undefined,
        "aria-describedby": erros[campo] ? `${campo}-erro` : undefined,
    });

    const mensagemErro = (campo: Campo) => (
        <p className="modal-veiculo-erro" id={`${campo}-erro`} role="alert">
            {erros[campo]}
        </p>
    );

    // Ao sair de um campo, valida só ele (as categorias só são validadas ao enviar)
    function validarCampo(evento: FocusEvent<HTMLFormElement>) {
        const campo = (evento.target as unknown as HTMLInputElement).name as Campo;
        if (!CAMPOS.includes(campo) || campo === "categoria") return;

        const novosErros = validar(lerCampos(evento.currentTarget));
        setErros((atual) => ({ ...atual, [campo]: novosErros[campo] }));
    }

    // Ao digitar ou marcar, some o erro daquele campo
    function limparErro(evento: SyntheticEvent<HTMLFormElement>) {
        const campo = (evento.target as HTMLInputElement).name as Campo;
        setErros((atual) => (atual[campo] ? { ...atual, [campo]: undefined } : atual));
    }

    async function cadastrarMotorista(evento: SubmitEvent<HTMLFormElement>) {
        evento.preventDefault();

        const formulario = evento.currentTarget;
        const valores = lerCampos(formulario);

        const novosErros = validar(valores);
        setErros(novosErros);

        const primeiroComErro = CAMPOS.find((campo) => novosErros[campo]);
        if (primeiroComErro) {
            const elemento = formulario.elements.namedItem(primeiroComErro);
            const alvo = elemento instanceof RadioNodeList ? elemento[0] : elemento;
            (alvo as HTMLElement | null)?.focus();
            return;
        }

        setEnviando(true);

        try {
            const resposta = await apiFetch("/motorista", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    nome: valores.nome,
                    cpf: soDigitos(valores.cpf),
                    data_nascimento: valores.data_nascimento,
                    matricula: valores.matricula,
                    n_registro_cnh: soDigitos(valores.n_registro_cnh),
                    categoria: valores.categoria.map((c) => c.toLowerCase()),
                    validade: valores.validade,
                    situacao: calcularSituacao(valores.validade),
                    primeira_habilitacao: valores.primeira_habilitacao,
                    data_emissao: valores.data_emissao,
                    ...(valores.secretaria && { secretaria: valores.secretaria }),
                }),
            });

            if (!resposta.ok) {
                const corpo = await resposta.json().catch(() => null);
                const mensagem = Array.isArray(corpo?.message) ? corpo.message.join(". ") : corpo?.message;
                throw new Error(mensagem || corpo?.error || "Não foi possível cadastrar o motorista!");
            }

            aoCadastrar(valores.nome);
        } catch (error) {
            setFeedBack({
                aberto: true,
                tipo: "erro",
                mensagem: error instanceof Error ? error.message : "Não foi possível cadastrar o motorista!",
            });
        } finally {
            setEnviando(false);
        }
    }

    // Ao digitar: aplica a máscara do campo e some com o erro dele
    function aoDigitar(evento: SyntheticEvent<HTMLFormElement>) {
        const campo = evento.target as HTMLInputElement;
        const mascara = MASCARAS[campo.name as Campo];

        if (mascara) campo.value = mascara(campo.value);

        limparErro(evento);
    }

    if (!aberto) {
        return null;
    }

    return (
        <div className="modal-veiculo display-flex cs-fade-in">
            <header className="modal-veiculo-cabecalho display-flex">
                <div>
                    <h1>Cadastrar motorista</h1>
                    <span className="modal-veiculo-descricao">
                        Informe os dados pessoais e da CNH para cadastrar o motorista na frota.
                    </span>
                </div>
                <div>
                    <button type="button" className="modal-veiculo-icone" onClick={aoFechar} aria-label="Fechar">
                        <Icone nome="fechar" />
                    </button>
                </div>
            </header>
            <main className="modal-veiculo-corpo">
                <form
                    className="modal-veiculo-form display-grid"
                    onSubmit={cadastrarMotorista}
                    onBlur={validarCampo}
                    onInput={aoDigitar}
                    noValidate
                >
                    <div className="modal-veiculo-campo display-grid">
                        <label htmlFor="nome">Nome</label>
                        <input type="text" name="nome" id="nome" maxLength={150} autoComplete="off" {...atributos("nome")} />
                        {mensagemErro("nome")}
                    </div>

                    <div className="modal-motorista-duplo">
                        <div className="modal-veiculo-campo display-grid">
                            <label htmlFor="cpf">CPF</label>
                            <input
                                type="text"
                                inputMode="numeric"
                                name="cpf"
                                id="cpf"
                                maxLength={14}
                                autoComplete="off"
                                {...atributos("cpf")}
                            />
                            {mensagemErro("cpf")}
                        </div>

                        <div className="modal-veiculo-campo display-grid">
                            <label htmlFor="data_nascimento">Data de nascimento</label>
                            <input type="date" name="data_nascimento" id="data_nascimento" {...atributos("data_nascimento")} />
                            {mensagemErro("data_nascimento")}
                        </div>
                    </div>

                    <div className="modal-motorista-duplo">
                        <div className="modal-veiculo-campo display-grid">
                            <label htmlFor="matricula">Matrícula</label>
                            <input
                                type="text"
                                inputMode="numeric"
                                name="matricula"
                                id="matricula"
                                autoComplete="off"
                                {...atributos("matricula")}
                            />
                            {mensagemErro("matricula")}
                        </div>

                        <div className="modal-veiculo-campo display-grid">
                            <label htmlFor="secretaria">Secretaria (opcional)</label>
                            <input
                                type="text"
                                name="secretaria"
                                id="secretaria"
                                maxLength={150}
                                autoComplete="off"
                                {...atributos("secretaria")}
                            />
                            {mensagemErro("secretaria")}
                        </div>
                    </div>

                    <div className="modal-motorista-duplo">
                        <div className="modal-veiculo-campo display-grid">
                            <label htmlFor="n_registro_cnh">Registro da CNH</label>
                            <input
                                type="text"
                                inputMode="numeric"
                                name="n_registro_cnh"
                                id="n_registro_cnh"
                                maxLength={11}
                                autoComplete="off"
                                {...atributos("n_registro_cnh")}
                            />
                            {mensagemErro("n_registro_cnh")}
                        </div>

                        <div className="modal-veiculo-campo display-grid">
                            <label htmlFor="primeira_habilitacao">Primeira habilitação</label>
                            <input
                                type="date"
                                name="primeira_habilitacao"
                                id="primeira_habilitacao"
                                {...atributos("primeira_habilitacao")}
                            />
                            {mensagemErro("primeira_habilitacao")}
                        </div>
                    </div>

                    <div className="modal-motorista-duplo">
                        <div className="modal-veiculo-campo display-grid">
                            <label htmlFor="data_emissao">Data de emissão</label>
                            <input type="date" name="data_emissao" id="data_emissao" {...atributos("data_emissao")} />
                            {mensagemErro("data_emissao")}
                        </div>

                        <div className="modal-veiculo-campo display-grid">
                            <label htmlFor="validade">Validade da CNH</label>
                            <input type="date" name="validade" id="validade" {...atributos("validade")} />
                            {mensagemErro("validade")}
                        </div>
                    </div>

                    <div className="modal-veiculo-campo display-grid">
                        <span className="modal-motorista-rotulo" id="categoria-rotulo">
                            Categorias da CNH
                        </span>
                        <div
                            className="modal-motorista-categorias display-flex"
                            role="group"
                            aria-labelledby="categoria-rotulo"
                            aria-describedby={erros.categoria ? "categoria-erro" : undefined}
                        >
                            {CATEGORIAS.map((categoria) => (
                                <label key={categoria} className="modal-motorista-categoria">
                                    <input type="checkbox" name="categoria" value={categoria} />
                                    {categoria}
                                </label>
                            ))}
                        </div>
                        {mensagemErro("categoria")}
                    </div>

                    <div className="modal-veiculo-rodape display-flex">
                        <div>
                            <button className="modal-veiculo-criar btn-cs-primaria-grad" type="submit" disabled={enviando}>
                                {enviando ? "Cadastrando..." : "Cadastrar motorista"}
                            </button>
                        </div>
                    </div>
                </form>
            </main>

            <ModalFeedback
                aberto={feedback.aberto}
                tipo={feedback.tipo}
                mensagem={feedback.mensagem}
                aoFechar={() => {
                    setFeedBack((estadoAtual) => ({
                        ...estadoAtual,
                        aberto: false,
                    }));
                }}
            />
        </div>
    );
}