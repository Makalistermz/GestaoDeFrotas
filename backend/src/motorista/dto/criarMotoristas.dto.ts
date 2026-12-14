import { Type } from 'class-transformer';
import {
    IsDateString,
    IsIn,
    IsInt,
    IsNotEmpty,
    IsOptional,
    IsString,
    MaxLength,
} from 'class-validator';

const SITUACOES_MOTORISTA = ['valida', 'atencao', 'vencida'] as const;
export type SituacaoMotorista = (typeof SITUACOES_MOTORISTA)[number];

export default class CriarMotorista {
    @IsString({ message: 'O nome deve ser um texto.' })
    @IsNotEmpty({ message: 'O nome é obrigatório.' })
    @MaxLength(150, { message: 'O nome deve ter no máximo 150 caracteres.' })
    nome: string;

    @Type(() => Number)
    @IsInt({ message: 'O CPF deve ser um número inteiro.' })
    cpf: number;

    @IsDateString({}, { message: 'Data de nascimento inválida.' })
    data_nascimento: string;

    @Type(() => Number)
    @IsInt({ message: 'A matrícula deve ser um número inteiro.' })
    matricula: number;

    @Type(() => Number)
    @IsInt({ message: 'O número de registro da CNH deve ser um número inteiro.' })
    n_registro_cnh: number;

    @IsString({ message: 'A categoria deve ser um texto.' })
    @IsNotEmpty({ message: 'A categoria é obrigatória.' })
    categoria: string;

    @IsDateString({}, { message: 'Data de validade inválida.' })
    validade: string;

    @IsIn(SITUACOES_MOTORISTA, { message: 'Situação do motorista inválida.' })
    situacao: SituacaoMotorista;

    @IsDateString({}, { message: 'Data da primeira habilitação inválida.' })
    primeira_habilitacao: string;

    @IsDateString({}, { message: 'Data de emissão inválida.' })
    data_emissao: string;

    @IsOptional()
    @IsString({ message: 'A secretaria deve ser um texto.' })
    @MaxLength(150, { message: 'A secretaria deve ter no máximo 150 caracteres.' })
    secretaria?: string;
}