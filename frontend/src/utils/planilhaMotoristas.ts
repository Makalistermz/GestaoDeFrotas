import * as XLSX from "xlsx";
import { mascaraCpf } from "./mascaras";

export interface MotoristaPlanilha {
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

export type NovoMotorista = {
    nome: string;
    cpf: string;
    data_nascimento: string;
    matricula: string;
    n_registro_cnh: string;
    categoria: string[];
    validade: string;
    situacao: "valida" | "atencao" | "vencida";
    primeira_habilitacao: string;
    data_emissao: string;
    secretaria?: string;
};

const MAX_LINHAS = 500;
const MAX_BYTES = 2 * 1024 * 1024; // 2 MB
const DIAS_ATENCAO = 60; // mesmo valor do modal de cadastro
const CATEGORIAS = ["a", "b", "c", "d", "e"];

// Os mesmos títulos servem para exportar e importar: o arquivo exportado pode ser reenviado
const COLUNAS = [
    { chave: "nome", titulo: "Nome", aliases: ["nome", "motorista"] },
    { chave: "cpf", titulo: "CPF", aliases: ["cpf"] },
    { chave: "data_nascimento", titulo: "Data de nascimento", aliases: ["datadenascimento", "datanascimento", "nascimento"] },
    { chave: "matricula", titulo: "Matrícula", aliases: ["matricula"] },
    { chave: "n_registro_cnh", titulo: "Registro da CNH", aliases: ["registrodacnh", "registrocnh", "nregistrocnh", "numerodacnh"] },
    { chave: "categoria", titulo: "Categorias", aliases: ["categorias", "categoria"] },
    { chave: "primeira_habilitacao", titulo: "Primeira habilitação", aliases: ["primeirahabilitacao", "1habilitacao", "1ahabilitacao"] },
    { chave: "data_emissao", titulo: "Data de emissão", aliases: ["datadeemissao", "dataemissao", "emissao"] },
    { chave: "validade", titulo: "Validade da CNH", aliases: ["validadedacnh", "validade"] },
    { chave: "secretaria", titulo: "Secretaria", aliases: ["secretaria"] },
] as const;

type Chave = (typeof COLUNAS)[number]["chave"];

const texto = (valor: unknown) => String(valor ?? "").trim();
const soDigitos = (valor: string) => valor.replace(/\D/g, "");
const normalizar = (titulo: string) =>
    titulo.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");

const hoje = () => new Date().toLocaleDateString("sv-SE");
const dataBr = (iso: string | null) => (iso ? iso.slice(0, 10).split("-").reverse().join("/") : "");

export function calcularSituacao(validade: string): NovoMotorista["situacao"] {
    if (validade < hoje()) return "vencida";

    const limite = new Date();
    limite.setDate(limite.getDate() + DIAS_ATENCAO);
    return validade <= limite.toLocaleDateString("sv-SE") ? "atencao" : "valida";
}

export function cpfValido(cpf: string) {
    if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;

    const digito = (base: number) => {
        let soma = 0;
        for (let i = 0; i < base; i++) soma += Number(cpf[i]) * (base + 1 - i);
        const resto = (soma * 10) % 11;
        return resto === 10 ? 0 : resto;
    };

    return digito(9) === Number(cpf[9]) && digito(10) === Number(cpf[10]);
}

// ---------- Exportar ----------

export function exportarPlanilha(
    motoristas: MotoristaPlanilha[],
    rotuloSituacao: (validade: string | null) => string,
) {
    const valores: Record<Chave, (m: MotoristaPlanilha) => string | number> = {
        nome: (m) => m.nome,
        cpf: (m) => (m.cpf ? mascaraCpf(m.cpf) : ""),
        data_nascimento: (m) => dataBr(m.data_nascimento),
        matricula: (m) => m.matricula ?? "",
        n_registro_cnh: (m) => m.n_registro_cnh ?? "",
        categoria: (m) =>
            (m.categoria ?? "").split(",").map((c) => c.trim().toUpperCase()).filter(Boolean).join(", "),
        primeira_habilitacao: (m) => dataBr(m.primeira_habilitacao),
        data_emissao: (m) => dataBr(m.data_emissao),
        validade: (m) => dataBr(m.validade),
        secretaria: (m) => m.secretaria ?? "",
    };

    const linhas = motoristas.map((m) => ({
        ...Object.fromEntries(COLUNAS.map((c) => [c.titulo, valores[c.chave](m)])),
        "Situação da CNH": rotuloSituacao(m.validade), // só informativa, é ignorada na importação
    }));

    // Textos viram células de texto (nunca fórmulas), então não há risco de injeção de fórmula
    const aba = XLSX.utils.json_to_sheet(linhas);
    aba["!cols"] = Object.keys(linhas[0] ?? {}).map((titulo) => ({
        wch: Math.max(titulo.length + 2, titulo === "Nome" ? 32 : 16),
    }));

    const livro = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(livro, aba, "Motoristas");
    XLSX.writeFile(livro, `motoristas-${hoje()}.xlsx`);
}

// ---------- Leitura dos arquivos ----------

type Tabela = unknown[][];

function lerXlsx(buffer: ArrayBuffer): Tabela {
    // Todo .xlsx é um zip, que começa com "PK"
    const bytes = new Uint8Array(buffer);
    if (bytes[0] !== 0x50 || bytes[1] !== 0x4b) {
        throw new Error("O arquivo não parece ser uma planilha .xlsx válida.");
    }

    const livro = XLSX.read(buffer, {
        type: "array",
        sheetRows: MAX_LINHAS + 2, // não processa além do limite: cabeçalho + linhas + 1 para detectar excesso
        cellFormula: false,
        cellHTML: false,
        cellStyles: false,
    });

    const aba = livro.Sheets[livro.SheetNames[0]];
    if (!aba) throw new Error("A planilha está vazia.");

    return XLSX.utils.sheet_to_json<unknown[]>(aba, { header: 1, defval: "", raw: true, blankrows: true });
}

function lerCsv(conteudo: string): Tabela {
    const primeiraLinha = conteudo.split(/\r?\n/, 1)[0] ?? "";
    const conta = (c: string) => primeiraLinha.split(c).length - 1;
    const separador = [";", ",", "\t"].reduce((a, b) => (conta(b) > conta(a) ? b : a));

    const linhas: string[][] = [];
    let linha: string[] = [];
    let campo = "";
    let entreAspas = false;

    for (let i = 0; i < conteudo.length; i++) {
        const c = conteudo[i];

        if (entreAspas) {
            if (c === '"' && conteudo[i + 1] === '"') {
                campo += '"';
                i++;
            } else if (c === '"') {
                entreAspas = false;
            } else {
                campo += c;
            }
        } else if (c === '"') {
            entreAspas = true;
        } else if (c === separador) {
            linha.push(campo);
            campo = "";
        } else if (c === "\n" || c === "\r") {
            if (c === "\r" && conteudo[i + 1] === "\n") i++;
            linha.push(campo);
            linhas.push(linha);
            linha = [];
            campo = "";
        } else {
            campo += c;
        }
    }

    if (campo !== "" || linha.length > 0) {
        linha.push(campo);
        linhas.push(linha);
    }

    return linhas;
}

// O Excel antigo salva CSV em Windows-1252; tenta UTF-8 primeiro e cai para ele
function decodificar(buffer: ArrayBuffer) {
    try {
        return new TextDecoder("utf-8", { fatal: true }).decode(buffer);
    } catch {
        return new TextDecoder("windows-1252").decode(buffer);
    }
}

// ---------- Conversão das linhas ----------

// Aceita número do Excel (serial), "dd/mm/aaaa" ou "aaaa-mm-dd"
function paraIso(valor: unknown): string | null {
    let iso: string | null = null;

    if (typeof valor === "number") {
        iso = new Date(Math.floor(valor - 25569) * 86400000).toISOString().slice(0, 10);
    } else {
        const t = texto(valor);
        const br = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
        if (br) iso = `${br[3]}-${br[2].padStart(2, "0")}-${br[1].padStart(2, "0")}`;
        else if (/^\d{4}-\d{2}-\d{2}/.test(t)) iso = t.slice(0, 10);
    }

    // Recusa datas que não existem, como 31/02
    if (!iso || Number.isNaN(Date.parse(iso)) || new Date(iso).toISOString().slice(0, 10) !== iso) return null;
    return iso;
}

// Inteiro; com "tamanho", devolve os zeros à esquerda que o Excel comeu e exige essa quantidade de dígitos
function digitosDe(valor: unknown, min = 1, max = 20, completarAte?: number): string | null {
    let digitos = soDigitos(texto(valor));

    if (completarAte && digitos) digitos = digitos.padStart(completarAte, "0");

    if (digitos.length < min || digitos.length > max) return null;

    return digitos;
}

function converterLinha(
    bruta: Partial<Record<Chave, unknown>>,
    linha: number,
): { dados?: NovoMotorista; erro?: string } {
    const problemas: string[] = [];

    const nome = texto(bruta.nome);
    if (nome.length < 3 || nome.length > 150) problemas.push("nome (3 a 150 caracteres)");

    const cpf = digitosDe(bruta.cpf, 11, 11, 11); // CPF sempre tem 11: aqui os zeros podem ser devolvidos
    if (cpf === null || !cpfValido(cpf)) problemas.push("CPF");

    const matricula = digitosDe(bruta.matricula, 1, 20);
    if (matricula === null) problemas.push("matrícula");

    const registro = digitosDe(bruta.n_registro_cnh, 8, 11); // sem completar zeros
    if (registro === null) problemas.push("registro da CNH (8 a 11 dígitos)");

    // Aceita "A, B", "AB" ou "A/B"
    const categoria = [...new Set(texto(bruta.categoria).toLowerCase().replace(/[^a-z]/g, "").split(""))];
    if (categoria.length === 0 || categoria.some((c) => !CATEGORIAS.includes(c))) {
        problemas.push("categorias (de A a E)");
    }

    const data = (valor: unknown, rotulo: string) => {
        const iso = paraIso(valor);
        if (!iso) problemas.push(rotulo);
        return iso ?? "";
    };

    const nascimento = data(bruta.data_nascimento, "data de nascimento");
    const primeira = data(bruta.primeira_habilitacao, "primeira habilitação");
    const emissao = data(bruta.data_emissao, "data de emissão");
    const validade = data(bruta.validade, "validade");

    const secretaria = texto(bruta.secretaria);
    if (secretaria.length > 150) problemas.push("secretaria (máximo de 150 caracteres)");

    if (problemas.length > 0) return { erro: `Linha ${linha}: confira ${problemas.join(", ")}` };

    return {
        dados: {
            nome,
            cpf: cpf!,
            data_nascimento: nascimento,
            matricula: matricula!,
            n_registro_cnh: registro!,
            categoria,
            validade,
            situacao: calcularSituacao(validade),
            primeira_habilitacao: primeira,
            data_emissao: emissao,
            ...(secretaria && { secretaria }),
        },
    };
}

// ---------- Importar ----------

export async function lerPlanilha(arquivo: File) {
    if (arquivo.size > MAX_BYTES) throw new Error("O arquivo é grande demais (máximo de 2 MB).");

    const buffer = await arquivo.arrayBuffer();
    const nomeArquivo = arquivo.name.toLowerCase();

    let tabela: Tabela;
    if (nomeArquivo.endsWith(".xlsx")) tabela = lerXlsx(buffer);
    else if (nomeArquivo.endsWith(".csv")) tabela = lerCsv(decodificar(buffer).replace(/^\uFEFF/, ""));
    else throw new Error("Formato não suportado. Envie um arquivo .xlsx ou .csv.");

    const [cabecalhos, ...linhas] = tabela;
    if (!cabecalhos || linhas.length === 0) throw new Error("A planilha não tem nenhuma linha de dados.");
    if (linhas.length > MAX_LINHAS) throw new Error(`Máximo de ${MAX_LINHAS} motoristas por planilha.`);

    const mapa = new Map<string, Chave>();
    for (const coluna of COLUNAS) for (const alias of coluna.aliases) mapa.set(alias, coluna.chave);

    // Índice de cada coluna conhecida; colunas desconhecidas são ignoradas
    const indices = new Map<Chave, number>();
    cabecalhos.forEach((cabecalho, i) => {
        const chave = mapa.get(normalizar(texto(cabecalho)));
        if (chave && !indices.has(chave)) indices.set(chave, i);
    });

    const faltando = COLUNAS.filter((c) => c.chave !== "secretaria" && !indices.has(c.chave));
    if (faltando.length > 0) {
        throw new Error(`Colunas não encontradas: ${faltando.map((c) => c.titulo).join(", ")}.`);
    }

    const registros: { linha: number; dados: NovoMotorista }[] = [];
    const erros: string[] = [];

    linhas.forEach((celulas, i) => {
        const bruta: Partial<Record<Chave, unknown>> = {};
        for (const [chave, indice] of indices) bruta[chave] = celulas[indice] ?? "";

        if (Object.values(bruta).every((valor) => texto(valor) === "")) return; // linha em branco

        const numero = i + 2; // a linha 1 é o cabeçalho
        const resultado = converterLinha(bruta, numero);
        if (resultado.dados) registros.push({ linha: numero, dados: resultado.dados });
        else erros.push(resultado.erro!);
    });

    return { registros, erros };
}