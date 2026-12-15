import { Type } from "class-transformer";
import { ArrayNotEmpty, ArrayUnique, IsArray, IsDateString, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, ValidateIf } from "class-validator";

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
    @Type(() => Number)
    @IsInt({ message: 'O CPF deve ser um número inteiro.' })
    cpf: number;

    @SeEnviado()
    @IsDateString({}, { message: 'Data de nascimento inválida.' })
    data_nascimento: string;

    @SeEnviado()
    @Type(() => Number)
    @IsInt({ message: 'A matrícula deve ser um número inteiro.' })
    matricula: number;

    @SeEnviado()
    @Type(() => Number)
    @IsInt({ message: 'O número de registro da CNH deve ser um número inteiro.' })
    n_registro_cnh: number;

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