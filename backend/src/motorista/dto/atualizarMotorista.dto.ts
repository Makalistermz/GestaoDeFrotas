import { Type } from "class-transformer";
import { ArrayNotEmpty, ArrayUnique, IsArray, IsDateString, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, ValidateIf } from "class-validator";

const SITUACOES_MOTORISTA = ['valida', 'atencao', 'vencida'] as const;
export type SituacaoMotorista = (typeof SITUACOES_MOTORISTA)[number];

const CATEGORIAS_CNH = ['a', 'b', 'c', 'd', 'e'] as const;
export type CategoriaCnh = (typeof CATEGORIAS_CNH)[number];

// Valida só se o campo foi enviado (null não passa)
const SeEnviado = () => ValidateIf((_, valor) => valor !== undefined);

export default class AtualizarMotoristaDto {
    @SeEnviado()
    @IsString({ message: 'O nome deve ser um texto.' })
    @IsNotEmpty({ message: 'O nome é obrigatório.' })
    @MaxLength(150, { message: 'O nome deve ter no máximo 150 caracteres.' })
    nome: string;

    @SeEnviado()
    @IsString({ message: 'O CPF deve ser um texto.' })
    @Matches(/^\d{11}$/, { message: 'O CPF deve ter 11 dígitos, só números.' })
    cpf: string;

    @SeEnviado()
    @IsDateString({}, { message: 'Data de nascimento inválida.' })
    data_nascimento: string;

    @SeEnviado()
    @IsString({ message: 'A matrícula deve ser um texto.' })
    @Matches(/^\d{1,20}$/, { message: 'A matrícula deve conter apenas números.' })
    matricula: string;

    @SeEnviado()
    @IsString({ message: 'O registro da CNH deve ser um texto.' })
    @Matches(/^\d{8,11}$/, { message: 'O registro da CNH deve ter de 8 a 11 dígitos, só números.' })
    n_registro_cnh: string;

    @SeEnviado()
    @IsArray({ message: 'As categorias devem ser enviadas em uma lista.' })
    @ArrayNotEmpty({ message: 'Escolha pelo menos uma categoria!' })
    @ArrayUnique({ message: 'Não repita categorias.' })
    @IsIn(CATEGORIAS_CNH, { each: true, message: 'Categoria de CNH inválida.' })
    categoria: CategoriaCnh[];

    @SeEnviado()
    @IsDateString({}, { message: 'Data de validade inválida.' })
    validade: string;

    @SeEnviado()
    @IsIn(SITUACOES_MOTORISTA, { message: 'Situação do motorista inválida.' })
    situacao: SituacaoMotorista;

    @SeEnviado()
    @IsDateString({}, { message: 'Data da primeira habilitação inválida.' })
    primeira_habilitacao: string;

    @SeEnviado()
    @IsDateString({}, { message: 'Data de emissão inválida.' })
    data_emissao: string;

    @SeEnviado()
    @IsOptional()
    @IsString({ message: 'A secretaria deve ser um texto.' })
    @MaxLength(150, { message: 'A secretaria deve ter no máximo 150 caracteres.' })
    secretaria?: string;
}