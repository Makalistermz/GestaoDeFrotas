import * as XLSX from "xlsx";

// Os mesmos títulos servem para exportar e importar: o arquivo exportado pode ser reenviado.
// "aliases" são outros nomes aceitos para a coluna na importação (sem acento, maiúsculas ou símbolos).
const COLUNAS = [
    { chave: "nome_veiculo", titulo: "Veículo", tipo: "texto", aliases: ["nome", "nomedoveiculo", "tipodeveiculo"] },
    { chave: "placa_veiculo", titulo: "Placa", tipo: "texto", aliases: ["placadoveiculo"] },
    { chave: "marca_veiculo", titulo: "Marca", tipo: "texto", aliases: [] },
    { chave: "modelo", titulo: "Modelo", tipo: "texto", aliases: ["modeloversao", "versao"] },
    { chave: "tipo_veiculo", titulo: "Espécie / Tipo", tipo: "texto", aliases: ["especie", "tipo"] },
    { chave: "cor", titulo: "Cor", tipo: "texto", aliases: [] },
    { chave: "ano_fabricacao_veiculo", titulo: "Ano de fabricação", tipo: "numero", aliases: ["anofab", "anofabricacao", "ano"] },
    { chave: "exercicio", titulo: "Exercício", tipo: "numero", aliases: [] },
    { chave: "secretaria", titulo: "Secretaria", tipo: "texto", aliases: [] },
    { chave: "categoria_minima_cnh", titulo: "Categoria mínima da CNH", tipo: "texto", aliases: ["categoriaminima"] },
    { chave: "renavam", titulo: "Renavam", tipo: "texto", aliases: [] },
    { chave: "chassi", titulo: "Chassi", tipo: "texto", aliases: [] },
    { chave: "n_crv", titulo: "Nº do CRV", tipo: "texto", aliases: ["ncrv", "numerodocrv"] },
    { chave: "n_seguranca_crv", titulo: "Nº de segurança do CRV", tipo: "texto", aliases: ["nsegurancacrv"] },
    { chave: "cod_seguranca_crv", titulo: "Cód. de segurança do CRV", tipo: "texto", aliases: ["codsegurancacla", "codsegurancacrv"] },
    { chave: "motor", titulo: "Motor", tipo: "texto", aliases: [] },
    { chave: "potencia_cilindrada", titulo: "Potência / cilindrada", tipo: "texto", aliases: [] },
    { chave: "carroceria", titulo: "Carroceria", tipo: "texto", aliases: [] },
    { chave: "manutencao", titulo: "Tipo de manutenção", tipo: "texto", aliases: ["manutencao", "tipomanutencao"] },
    { chave: "ultima_manutencao_data", titulo: "Data da última manutenção", tipo: "data", aliases: ["dataultimamanutencao", "ultimamanutencao"] },
    { chave: "ultima_manutencao_km", titulo: "Km da manutenção", tipo: "numero", aliases: ["kmdaultimamanutencao", "kmultimamanutencao"] },
    { chave: "km_atual", titulo: "Km atual", tipo: "numero", aliases: [] },
    { chave: "proxima_manutencao_km", titulo: "Próxima manutenção (Km)", tipo: "numero", aliases: ["proxkm", "kmproximamanutencao"] },
    { chave: "proxima_manutencao_data", titulo: "Próxima manutenção (data)", tipo: "data", aliases: ["proxdata", "dataproximamanutencao"] },
    { chave: "intervalo_km", titulo: "Intervalo (Km)", tipo: "numero", aliases: [] }, // só exportação: o back calcula
    { chave: "intervalo_meses", titulo: "Intervalo (meses)", tipo: "numero", aliases: [] }, // só exportação: o back calcula
    { chave: "observacoes", titulo: "Observações", tipo: "texto", aliases: ["observacao", "obs"] },
    { chave: "n_do_auto", titulo: "Nº do Auto", tipo: "texto", aliases: ["nauto", "numerodoauto"] },
    { chave: "data_infracao", titulo: "Data da infração", tipo: "data", aliases: [] },
    { chave: "cod_renainf", titulo: "Cód. RENAINF", tipo: "texto", aliases: [] },
    { chave: "data_emissao", titulo: "Data da emissão", tipo: "data", aliases: [] },
    { chave: "motorista", titulo: "Motorista", tipo: "texto", aliases: [] },
    { chave: "vencimento", titulo: "Vencimento", tipo: "data", aliases: [] },
] as const;

type Chave = (typeof COLUNAS)[number]["chave"];

// Registro como a API devolve (GET /veiculos/:id)
export type VeiculoPlanilha = Partial<Record<Chave, string | number | null>> & { status: string };

// O que a importação envia para POST /veiculos: só placa e nome são obrigatórios;
// campo vazio na planilha simplesmente não vai no corpo
export type NovoVeiculo = {
    nome_veiculo: string;
    placa_veiculo: string;
    marca_veiculo?: string;
    modelo?: string;
    tipo_veiculo?: string;
    cor?: string;
    ano_fabricacao_veiculo?: number;
    exercicio?: number;
    secretaria?: string;
    categoria_minima_cnh?: string;
    renavam?: string;
    chassi?: string;
    n_crv?: string;
    n_seguranca_crv?: string;
    cod_seguranca_crv?: string;
    motor?: string;
    potencia_cilindrada?: string;
    carroceria?: string;
    // Plano de manutenção: vem tudo junto ou não vem
    manutencao?: string;
    km_atual?: number;
    ultima_manutencao_km?: number;
    ultima_manutencao_data?: string;
    proxima_manutencao_km?: number;
    proxima_manutencao_data?: string;
    observacoes?: string;
};

const MANUTENCAO: Chave[] = [
    "manutencao",
    "km_atual",
    "ultima_manutencao_km",
    "ultima_manutencao_data",
    "proxima_manutencao_km",
    "proxima_manutencao_data",
];

const MAX_LINHAS = 500;
const MAX_BYTES = 2 * 1024 * 1024; // 2 MB
const MAX_OBSERVACOES = 255; // a coluna é TinyText
const PLACA = /^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/; // antiga (ABC1234) e Mercosul (ABC1D23)

const texto = (valor: unknown) => String(valor ?? "").trim();
const soDigitos = (valor: string) => valor.replace(/\D/g, "");
const normalizar = (titulo: string) =>
    titulo.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");

// Célula sem informação: vazia ou só com traço ("-")
const limpo = (valor: unknown) => {
    const t = texto(valor);
    return t === "-" || t === "—" ? "" : t;
};

const hoje = () => new Date().toLocaleDateString("sv-SE");
const dataBr = (iso: string) => iso.slice(0, 10).split("-").reverse().join("/");

// ---------- Exportar ----------

export function exportarPlanilha(
    veiculos: VeiculoPlanilha[],
    rotuloStatus: (status: string) => string,
) {
    const valor = (v: VeiculoPlanilha, coluna: (typeof COLUNAS)[number]): string | number => {
        const bruto = v[coluna.chave];
        if (bruto === null || bruto === undefined || bruto === "") return "";
        if (coluna.chave === "categoria_minima_cnh") return String(bruto).toUpperCase();
        if (coluna.tipo === "data") return dataBr(String(bruto));
        if (coluna.tipo === "numero") return Number(bruto);
        return String(bruto);
    };

    const linhas = veiculos.map((v) => ({
        ...Object.fromEntries(COLUNAS.map((c) => [c.titulo, valor(v, c)])),
        Status: rotuloStatus(v.status), // só informativo, é ignorado na importação
    }));

    // Textos viram células de texto (nunca fórmulas), então não há risco de injeção de fórmula
    const aba = XLSX.utils.json_to_sheet(linhas);
    aba["!cols"] = Object.keys(linhas[0] ?? {}).map((titulo) => ({
        wch: Math.max(titulo.length + 2, titulo === "Veículo" ? 28 : 16),
    }));

    const livro = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(livro, aba, "Veículos");
    XLSX.writeFile(livro, `veiculos-${hoje()}.xlsx`);
}

// ---------- Leitura dos arquivos ----------

type Tabela = unknown[][];

function lerXlsx(buffer: ArrayBuffer): Tabela[] {
    // Todo .xlsx é um zip, que começa com "PK"
    const bytes = new Uint8Array(buffer);
    if (bytes[0] !== 0x50 || bytes[1] !== 0x4b) {
        throw new Error("O arquivo não parece ser uma planilha .xlsx válida.");
    }

    const livro = XLSX.read(buffer, {
        type: "array",
        sheetRows: MAX_LINHAS + 22, // não processa além do limite: até 20 linhas de título + cabeçalho + linhas + 1 para detectar excesso
        cellFormula: false,
        cellHTML: false,
        cellStyles: false,
    });

    // Todas as abas: os dados podem não estar na primeira
    const abas = livro.SheetNames.map((nome) => livro.Sheets[nome]).filter(Boolean);
    if (abas.length === 0) throw new Error("A planilha está vazia.");

    return abas.map((aba) =>
        XLSX.utils.sheet_to_json<unknown[]>(aba, { header: 1, defval: "", raw: true, blankrows: true }),
    );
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

// Inteiro maior ou igual a zero. Aceita "12.345" e "12345 km"; recusa decimais ("12,5")
function inteiro(valor: unknown): number | null {
    if (typeof valor === "number") return Number.isInteger(valor) && valor >= 0 ? valor : null;

    const t = texto(valor);
    if (/[.,]\d{1,2}$/.test(t)) return null;

    const digitos = soDigitos(t);
    if (!digitos || digitos.length > 9) return null; // 9 dígitos cabem no Int do banco
    return Number(digitos);
}

function converterLinha(
    bruta: Partial<Record<Chave, unknown>>,
    linha: number,
): { dados?: NovoVeiculo; erro?: string; avisos: string[] } {
    const problemas: string[] = []; // impedem o cadastro da linha
    const avisos: string[] = []; // o campo é ignorado, mas o veículo entra
    const saida: Record<string, string | number> = {};
    const anoMaximo = new Date().getFullYear() + 1;

    const ignorar = (rotulo: string, valor: unknown) =>
        avisos.push(`Linha ${linha}: ${rotulo} "${texto(valor).slice(0, 25)}" ignorado`);

    // Campos opcionais com valor estranho ("S/N", "NÃO TEM"...) não barram o veículo: só ficam de fora

    // Texto opcional: só entra se vier preenchido e dentro do limite do banco
    const opcional = (chave: Chave, rotulo: string, max: number, maiusculo = false) => {
        const t = limpo(bruta[chave]);
        if (!t) return;
        if (t.length > max) ignorar(rotulo, t);
        else saida[chave] = maiusculo ? t.toUpperCase() : t;
    };

    // Ano: pega os 4 primeiros dígitos ("2005/2005" vira 2005)
    const ano = (chave: Chave, rotulo: string) => {
        const t = limpo(bruta[chave]);
        if (!t) return;
        const n = typeof bruta[chave] === "number" ? Number(bruta[chave]) : Number(t.match(/\d{4}/)?.[0]);
        if (!Number.isInteger(n) || n < 1900 || n > anoMaximo) ignorar(rotulo, t);
        else saida[chave] = n;
    };

    // Número de documento (CRV): aceita pontos, traços e espaços; guarda só os dígitos como texto
    const numeroDocumento = (chave: Chave, rotulo: string) => {
        const t = limpo(bruta[chave]);
        if (!t) return;
        const digitos = soDigitos(t);
        if (!/^[\d\s.\-/]+$/.test(t) || digitos.length < 1 || digitos.length > 20) ignorar(rotulo, t);
        else saida[chave] = digitos;
    };

    // Sem nome na planilha, monta com marca e modelo
    const nome = limpo(bruta.nome_veiculo) || [limpo(bruta.marca_veiculo), limpo(bruta.modelo)].filter(Boolean).join(" ");
    if (nome.length < 2 || nome.length > 150) problemas.push("veículo (2 a 150 caracteres)");
    saida.nome_veiculo = nome;

    // Aceita "ABC-1234" e minúsculas
    const placa = texto(bruta.placa_veiculo).replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
    if (!PLACA.test(placa)) problemas.push("placa");
    saida.placa_veiculo = placa;

    opcional("marca_veiculo", "marca", 100);
    opcional("modelo", "modelo", 100);
    opcional("tipo_veiculo", "espécie / tipo", 150);
    opcional("cor", "cor", 40);
    opcional("secretaria", "secretaria", 40, true);
    opcional("chassi", "chassi", 100);
    opcional("motor", "motor", 70);
    opcional("potencia_cilindrada", "potência / cilindrada", 50);
    opcional("carroceria", "carroceria", 50);

    ano("ano_fabricacao_veiculo", "ano de fabricação");
    ano("exercicio", "exercício");

    const categoria = limpo(bruta.categoria_minima_cnh).toUpperCase();
    if (categoria) {
        if (/^[A-E]$/.test(categoria)) saida.categoria_minima_cnh = categoria.toLowerCase();
        else ignorar("categoria mínima da CNH", categoria);
    }

    // O Excel come os zeros à esquerda de número; o Renavam tem 11 dígitos
    const renavamBruto = bruta.renavam;
    const renavam = typeof renavamBruto === "number" ? String(renavamBruto).padStart(11, "0") : limpo(renavamBruto).replace(/\s/g, "");
    if (renavam) {
        if (/^\d{9,11}$/.test(renavam)) saida.renavam = renavam;
        else ignorar("Renavam", renavam);
    }

    numeroDocumento("n_crv", "nº do CRV");
    numeroDocumento("n_seguranca_crv", "nº de segurança do CRV");
    numeroDocumento("cod_seguranca_crv", "código de segurança do CRV");

    const observacoes = limpo(bruta.observacoes);
    if (observacoes) {
        if (observacoes.length > MAX_OBSERVACOES) avisos.push(`Linha ${linha}: observações cortadas em ${MAX_OBSERVACOES} caracteres`);
        saida.observacoes = observacoes.slice(0, MAX_OBSERVACOES);
    }

    // Plano de manutenção: se a planilha trouxer qualquer parte, precisa vir completo
    if (MANUTENCAO.some((chave) => limpo(bruta[chave]) !== "")) {
        const manutencao = limpo(bruta.manutencao);
        if (manutencao.length === 0 || manutencao.length > 150) problemas.push("tipo de manutenção (até 150 caracteres)");

        const kmAtual = inteiro(bruta.km_atual);
        if (kmAtual === null) problemas.push("km atual");

        const ultimaKm = inteiro(bruta.ultima_manutencao_km);
        if (ultimaKm === null) problemas.push("km da manutenção");

        const proximaKm = inteiro(bruta.proxima_manutencao_km);
        if (proximaKm === null) problemas.push("próxima manutenção (Km)");

        const ultimaData = paraIso(bruta.ultima_manutencao_data);
        if (!ultimaData) problemas.push("data da última manutenção");

        const proximaData = paraIso(bruta.proxima_manutencao_data);
        if (!proximaData) problemas.push("próxima manutenção (data)");

        // Mesmas regras do back: a próxima manutenção tem que vir depois da última
        if (ultimaData && proximaData && proximaData <= ultimaData) {
            problemas.push("a data da próxima manutenção deve ser depois da última");
        }
        if (ultimaKm !== null && proximaKm !== null && proximaKm <= ultimaKm) {
            problemas.push("o Km da próxima manutenção deve ser maior que o da última");
        }

        if (problemas.length === 0) {
            Object.assign(saida, {
                manutencao,
                km_atual: kmAtual,
                ultima_manutencao_km: ultimaKm,
                ultima_manutencao_data: ultimaData,
                proxima_manutencao_km: proximaKm,
                proxima_manutencao_data: proximaData,
            });
        }
    }

    if (problemas.length > 0) return { erro: `Linha ${linha}: confira ${problemas.join(", ")}`, avisos };

    return { dados: saida as NovoVeiculo, avisos };
}

// ---------- Importar ----------

export async function lerPlanilha(arquivo: File) {
    if (arquivo.size > MAX_BYTES) throw new Error("O arquivo é grande demais (máximo de 2 MB).");

    const buffer = await arquivo.arrayBuffer();
    const nomeArquivo = arquivo.name.toLowerCase();

    let tabelas: Tabela[];
    if (nomeArquivo.endsWith(".xlsx")) tabelas = lerXlsx(buffer);
    else if (nomeArquivo.endsWith(".csv")) tabelas = [lerCsv(decodificar(buffer).replace(/^\uFEFF/, ""))];
    else throw new Error("Formato não suportado. Envie um arquivo .xlsx ou .csv.");

    // O próprio título da coluna sempre vale, além dos apelidos
    const mapa = new Map<string, Chave>();
    for (const coluna of COLUNAS) {
        mapa.set(normalizar(coluna.titulo), coluna.chave);
        mapa.set(coluna.chave.replace(/_/g, ""), coluna.chave);
        for (const alias of coluna.aliases) mapa.set(alias, coluna.chave);
    }

    // O cabeçalho nem sempre está na primeira linha da primeira aba (títulos, logotipo, outra aba...):
    // usa a linha, entre as 20 primeiras de cada aba, em que mais colunas são reconhecidas.
    // Colunas desconhecidas (ex.: "Ano Modelo") são ignoradas
    let tabela: Tabela = [];
    let posicaoCabecalho = 0;
    let indices = new Map<Chave, number>();

    for (const candidata of tabelas) {
        candidata.slice(0, 20).forEach((celulas, posicao) => {
            const encontrados = new Map<Chave, number>();
            celulas.forEach((cabecalho, i) => {
                const chave = mapa.get(normalizar(texto(cabecalho)));
                if (chave && !encontrados.has(chave)) encontrados.set(chave, i);
            });

            if (encontrados.size > indices.size) {
                tabela = candidata;
                posicaoCabecalho = posicao;
                indices = encontrados;
            }
        });
    }

    if (!indices.has("placa_veiculo")) {
        throw new Error("Coluna não encontrada: Placa. Confira se o título da coluna está nas primeiras linhas da planilha.");
    }

    const linhas = tabela.slice(posicaoCabecalho + 1);
    if (linhas.length === 0) throw new Error("A planilha não tem nenhuma linha de dados.");
    if (linhas.length > MAX_LINHAS) throw new Error(`Máximo de ${MAX_LINHAS} veículos por planilha.`);
    if (!indices.has("nome_veiculo") && !indices.has("marca_veiculo")) {
        throw new Error("Coluna não encontrada: Veículo (ou Tipo de Veículo / Marca).");
    }

    const registros: { linha: number; dados: NovoVeiculo }[] = [];
    const erros: string[] = [];
    const avisos: string[] = [];

    linhas.forEach((celulas, i) => {
        const bruta: Partial<Record<Chave, unknown>> = {};
        for (const [chave, indice] of indices) bruta[chave] = celulas[indice] ?? "";

        if (Object.values(bruta).every((valor) => texto(valor) === "")) return; // linha em branco

        const numero = posicaoCabecalho + i + 2; // número da linha na planilha (o cabeçalho pode não ser a 1ª)
        const resultado = converterLinha(bruta, numero);
        avisos.push(...resultado.avisos);
        if (resultado.dados) registros.push({ linha: numero, dados: resultado.dados });
        else erros.push(resultado.erro!);
    });

    return { registros, erros, avisos };
}