import Icone from "./icone";
import "./css/modalCadastroVeiculos.css"; // base do modal (painel, cabeçalho, campos, rodapé)
import "./css/modalCadastrarMotorista.css"; // só o que é específico deste modal
import { apiFetch } from "../service/api";
import { useEffect, useState } from "react";
import type { FocusEvent, SubmitEvent, SyntheticEvent } from "react";
import ModalFeedback from "./modalFeedback";

type ModalVincularMotoristaProps = {
    aberto: boolean;
    aoFechar: () => void;
    aoVincular: (nomeMotorista: string) => void; // chamado depois de vincular com sucesso
    idsMotoristas?: number[]; // usuários que já são motoristas, para não aparecerem na lista
};

interface Usuario {
    id: number;
    nome: string;
    matricula?: string | null;
    ativo?: boolean;
    motorista?: boolean;
}

const CATEGORIAS = ["A", "B", "C", "D", "E"];

const CAMPOS = [
    "usuario_id",
    "matricula",
    "numero_cnh",
    "categoria_da_cnh",
    "validade_cnh",
] as const;

type Campo = (typeof CAMPOS)[number];
type Valores = {
    usuario_id: string;
    matricula: string;
    numero_cnh: string;
    categoria_da_cnh: string[];
    validade_cnh: string;
};
type Erros = Partial<Record<Campo, string>>;

const dataValida = (data: string) => /^\d{4}-\d{2}-\d{2}$/.test(data) && data >= "1990-01-01";

// A CNH vale no máximo 10 anos; a folga de 1 ano evita barrar uma data legítima
const limiteValidade = () => {
    const limite = new Date();
    limite.setFullYear(limite.getFullYear() + 11);
    return limite.toLocaleDateString("sv-SE");
};

function validar(v: Valores): Erros {
    const erros: Erros = {};

    if (!v.usuario_id) erros.usuario_id = "Selecione o usuário";

    if (!v.matricula) erros.matricula = "Informe a matrícula do motorista";

    const digitos = v.numero_cnh.replace(/\D/g, "");
    if (!v.numero_cnh) erros.numero_cnh = "Informe o número da CNH";
    else if (digitos.length !== 11) erros.numero_cnh = "O número da CNH tem 11 dígitos";

    if (v.categoria_da_cnh.length === 0) erros.categoria_da_cnh = "Marque ao menos uma categoria";

    if (!v.validade_cnh) erros.validade_cnh = "Informe a validade da CNH";
    else if (!dataValida(v.validade_cnh)) erros.validade_cnh = "Informe uma data válida";
    else if (v.validade_cnh > limiteValidade()) erros.validade_cnh = "Data muito distante: a CNH vale até 10 anos";

    return erros;
}

const lerCampos = (formulario: HTMLFormElement): Valores => {
    const dados = new FormData(formulario);
    const texto = (campo: string) => String(dados.get(campo) ?? "").trim();

    return {
        usuario_id: texto("usuario_id"),
        matricula: texto("matricula"),
        numero_cnh: texto("numero_cnh"),
        categoria_da_cnh: dados.getAll("categoria_da_cnh").map(String),
        validade_cnh: texto("validade_cnh"),
    };
};

// Aceita tanto uma lista direta quanto { itens: [...] } ou { usuarios: [...] }
function extrairUsuarios(corpo: unknown): Usuario[] {
    if (Array.isArray(corpo)) return corpo as Usuario[];

    const objeto = corpo as { itens?: Usuario[]; usuarios?: Usuario[] } | null;
    return objeto?.itens ?? objeto?.usuarios ?? [];
}

export default function ModalVincularMotorista({
    aberto,
    aoFechar,
    aoVincular,
    idsMotoristas = [],
}: ModalVincularMotoristaProps) {
    const [usuarios, setUsuarios] = useState<Usuario[]>([]);
    const [carregandoUsuarios, setCarregandoUsuarios] = useState(false);
    const [erroUsuarios, setErroUsuarios] = useState<string | null>(null);

    const [usuarioId, setUsuarioId] = useState("");
    const [erros, setErros] = useState<Erros>({});
    const [enviando, setEnviando] = useState(false);
    const [feedback, setFeedBack] = useState({
        aberto: false,
        tipo: "erro" as "erro" | "sucesso",
        mensagem: "",
    });

    // Busca os usuários toda vez que o modal abre
    useEffect(() => {
        if (!aberto) return;

        const controle = new AbortController();
        setCarregandoUsuarios(true);
        setErroUsuarios(null);

        apiFetch("/auth/list-regular-users", { signal: controle.signal })
            .then(async (r) => {
                if (!r.ok) {
                    const corpo = await r.json().catch(() => null);
                    throw new Error(corpo?.message ?? "Não foi possível carregar os usuários.");
                }
                return r.json() as Promise<unknown>;
            })
            .then((corpo) => setUsuarios(extrairUsuarios(corpo)))
            .catch((e: Error) => {
                if (e.name !== "AbortError") setErroUsuarios(e.message);
            })
            .finally(() => {
                if (!controle.signal.aborted) setCarregandoUsuarios(false);
            });

        return () => controle.abort();
    }, [aberto]);

    // Ao fechar, zera o que ficou para a próxima abertura
    useEffect(() => {
        if (!aberto) {
            setUsuarioId("");
            setErros({});
        }
    }, [aberto]);

    // Ao abrir, foca o primeiro campo
    useEffect(() => {
        if (aberto) document.getElementById("usuario_id")?.focus();
    }, [aberto]);

    useEffect(() => {
        if (!aberto) return;
        const aoTeclar = (e: KeyboardEvent) => {
            if (e.key === "Escape" && !enviando && !feedback.aberto) aoFechar();
        };
        window.addEventListener("keydown", aoTeclar);
        return () => window.removeEventListener("keydown", aoTeclar);
    }, [aberto, enviando, feedback.aberto, aoFechar]);

    const disponiveis = usuarios
        .filter((u) => u.ativo !== false && u.motorista !== true && !idsMotoristas.includes(u.id))
        .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));

    const usuarioSelecionado = disponiveis.find((u) => String(u.id) === usuarioId);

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
        if (!CAMPOS.includes(campo) || campo === "categoria_da_cnh") return;

        const novosErros = validar(lerCampos(evento.currentTarget));
        setErros((atual) => ({ ...atual, [campo]: novosErros[campo] }));
    }

    // Ao digitar ou marcar, some o erro daquele campo
    function limparErro(evento: SyntheticEvent<HTMLFormElement>) {
        const campo = (evento.target as HTMLInputElement).name as Campo;
        setErros((atual) => (atual[campo] ? { ...atual, [campo]: undefined } : atual));
    }

    async function vincularMotorista(evento: SubmitEvent<HTMLFormElement>) {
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
            const resposta = await apiFetch(`/motorista/${valores.usuario_id}`, {
                method: "POST",
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    matricula: valores.matricula,
                    categoria_da_cnh: valores.categoria_da_cnh,
                    validade_cnh: valores.validade_cnh,
                    numero_cnh: valores.numero_cnh.replace(/\D/g, ""),
                }),
            });

            if (!resposta.ok) {
                const corpo = await resposta.json().catch(() => null);
                const mensagem = Array.isArray(corpo?.message) ? corpo.message.join(". ") : corpo?.message;
                throw new Error(mensagem || corpo?.error || "Não foi possível vincular o motorista!");
            }

            aoVincular(usuarioSelecionado?.nome ?? "Usuário");
        } catch (error) {
            setFeedBack({
                aberto: true,
                tipo: "erro",
                mensagem: error instanceof Error ? error.message : "Não foi possível vincular o motorista!",
            });
        } finally {
            setEnviando(false);
        }
    }

    if (!aberto) {
        return null;
    }

    return (
        <div className="modal-veiculo display-flex cs-fade-in">
            <header className="modal-veiculo-cabecalho display-flex">
                <div>
                    <h1>Vincular motorista</h1>
                    <span className="modal-veiculo-descricao">
                        Escolha um usuário e informe os dados da CNH para torná-lo motorista da frota.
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
                    onSubmit={vincularMotorista}
                    onBlur={validarCampo}
                    onInput={limparErro}
                    noValidate
                >
                    <div className="modal-veiculo-campo display-grid">
                        <label htmlFor="usuario_id">Usuário</label>
                        <select
                            name="usuario_id"
                            id="usuario_id"
                            value={usuarioId}
                            disabled={carregandoUsuarios || erroUsuarios !== null}
                            onChange={(e) => setUsuarioId(e.target.value)}
                            {...atributos("usuario_id")}
                        >
                            <option value="">
                                {carregandoUsuarios
                                    ? "Carregando usuários..."
                                    : erroUsuarios
                                        ? "Não foi possível carregar os usuários"
                                        : disponiveis.length === 0
                                            ? "Nenhum usuário disponível"
                                            : "Selecione um usuário"}
                            </option>
                            {disponiveis.map((u) => (
                                <option key={u.id} value={u.id}>{u.nome}</option>
                            ))}
                        </select>
                        {mensagemErro("usuario_id")}
                        {erroUsuarios && <p className="modal-veiculo-erro" role="alert">{erroUsuarios}</p>}
                    </div>

                    <div className="modal-motorista-duplo">
                        <div className="modal-veiculo-campo display-grid">
                            <label htmlFor="matricula">Matrícula</label>
                            {/* O key refaz o campo quando troca o usuário, para vir preenchido com a matrícula dele */}
                            <input
                                key={usuarioId}
                                type="text"
                                name="matricula"
                                id="matricula"
                                defaultValue={usuarioSelecionado?.matricula ?? ""}
                                readOnly={!!usuarioSelecionado?.matricula}
                                autoComplete="off"
                                {...atributos("matricula")}
                            />
                            {mensagemErro("matricula")}
                        </div>

                        <div className="modal-veiculo-campo display-grid">
                            <label htmlFor="numero_cnh">Número da CNH</label>
                            <input
                                type="text"
                                inputMode="numeric"
                                name="numero_cnh"
                                id="numero_cnh"
                                maxLength={14}
                                autoComplete="off"
                                {...atributos("numero_cnh")}
                            />
                            {mensagemErro("numero_cnh")}
                        </div>
                    </div>

                    <div className="modal-veiculo-campo display-grid">
                        <span className="modal-motorista-rotulo" id="categoria_da_cnh-rotulo">
                            Categorias da CNH
                        </span>
                        <div
                            className="modal-motorista-categorias display-flex"
                            role="group"
                            aria-labelledby="categoria_da_cnh-rotulo"
                            aria-describedby={erros.categoria_da_cnh ? "categoria_da_cnh-erro" : undefined}
                        >
                            {CATEGORIAS.map((categoria) => (
                                <label key={categoria} className="modal-motorista-categoria">
                                    <input type="checkbox" name="categoria_da_cnh" value={categoria} />
                                    {categoria}
                                </label>
                            ))}
                        </div>
                        {mensagemErro("categoria_da_cnh")}
                    </div>

                    <div className="modal-veiculo-campo display-grid">
                        <label htmlFor="validade_cnh">Validade da CNH</label>
                        <input
                            type="date"
                            name="validade_cnh"
                            id="validade_cnh"
                            {...atributos("validade_cnh")}
                        />
                        {mensagemErro("validade_cnh")}
                    </div>

                    <div className="modal-veiculo-rodape display-flex">
                        <div>
                            <button className="modal-veiculo-criar btn-cs-primaria-grad" type="submit" disabled={enviando || carregandoUsuarios}>
                                {enviando ? "Vinculando..." : "Vincular motorista"}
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