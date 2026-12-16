import { OmitType, PartialType } from '@nestjs/mapped-types';
import {
    IsDateString, IsIn, IsInt, IsOptional, IsString,
    Matches, Max, MaxLength, Min,
} from 'class-validator';
import { CriaVeiculosDto } from './criaVeiculos.dto';

const CATEGORIAS_CNH = ['a', 'b', 'c', 'd', 'e'] as const;
export type CategoriaMinimaCnh = (typeof CATEGORIAS_CNH)[number];

const ANO_MAXIMO = new Date().getFullYear() + 1;

export class AtualizarVeiculoDto extends PartialType(
    OmitType(CriaVeiculosDto, ['nome_veiculo', 'placa_veiculo'] as const),
) {
    // ---------- Identificação ----------
    @IsOptional()
    @IsString({ message: 'A marca deve ser um texto.' })
    @MaxLength(100, { message: 'A marca deve ter no máximo 100 caracteres.' })
    marca_veiculo?: string | null;

    @IsOptional()
    @IsString()
    @MaxLength(100)
    modelo?: string | null;

    @IsOptional()
    @IsString()
    @MaxLength(150)
    tipo_veiculo?: string | null;

    @IsOptional()
    @IsString()
    @MaxLength(40)
    cor?: string | null;

    @IsOptional()
    @IsInt({ message: 'O ano de fabricação deve ser um número inteiro.' })
    @Min(1900, { message: 'Ano de fabricação inválido.' })
    @Max(ANO_MAXIMO, { message: 'Ano de fabricação inválido.' })
    ano_fabricacao_veiculo?: number | null;

    @IsOptional()
    @IsInt({ message: 'O exercício deve ser um número inteiro.' })
    @Min(1900, { message: 'Exercício inválido.' })
    @Max(ANO_MAXIMO, { message: 'Exercício inválido.' })
    exercicio?: number | null;

    @IsOptional()
    @IsString({ message: 'A secretaria deve ser um texto.' })
    @MaxLength(40, { message: 'A secretaria deve ter no máximo 40 caracteres.' })
    secretaria?: string | null;

    @IsOptional()
    @IsIn(CATEGORIAS_CNH, { message: 'Categoria mínima da CNH inválida.' })
    categoria_minima_cnh?: CategoriaMinimaCnh | null;

    // ---------- Documentação ----------
    @IsOptional()
    @IsString({ message: 'O renavam deve ser um texto.' })
    @Matches(/^\d{9,11}$/, { message: 'O renavam deve ter de 9 a 11 dígitos, só números.' })
    renavam?: string | null;

    @IsOptional()
    @IsString()
    @MaxLength(100)
    chassi?: string | null;

    // Guardados como texto: passam de 11 dígitos e podem ter zeros à esquerda
    @IsOptional()
    @IsString({ message: 'O nº do CRV deve ser um texto.' })
    @Matches(/^\d{1,20}$/, { message: 'O nº do CRV deve conter apenas números (até 20 dígitos).' })
    n_crv?: string | null;

    @IsOptional()
    @IsString({ message: 'O nº de segurança do CRV deve ser um texto.' })
    @Matches(/^\d{1,20}$/, { message: 'O nº de segurança do CRV deve conter apenas números (até 20 dígitos).' })
    n_seguranca_crv?: string | null;

    @IsOptional()
    @IsString({ message: 'O código de segurança do CRV deve ser um texto.' })
    @Matches(/^\d{1,20}$/, { message: 'O código de segurança do CRV deve conter apenas números (até 20 dígitos).' })
    cod_seguranca_crv?: string | null;

    // ---------- Motorização ----------
    @IsOptional()
    @IsString()
    @MaxLength(70)
    motor?: string | null;

    @IsOptional()
    @IsString()
    @MaxLength(50)
    potencia_cilindrada?: string | null;

    @IsOptional()
    @IsString()
    @MaxLength(50)
    carroceria?: string | null;

    // ---------- Infração ----------
    @IsOptional()
    @IsDateString()
    data_infracao?: string | null;

    @IsOptional()
    @IsString()
    @MaxLength(30)
    n_do_auto?: string | null;

    @IsOptional()
    @IsString()
    @MaxLength(30)
    cod_renainf?: string | null;

    @IsOptional()
    @IsDateString()
    data_emissao?: string | null;

    @IsOptional()
    @IsString()
    @MaxLength(80)
    motorista?: string | null;

    @IsOptional()
    @IsDateString()
    vencimento?: string | null;
}