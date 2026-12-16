import { Transform, Type } from "class-transformer";
import { IsDateString, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Matches, Max, MaxLength, Min } from "class-validator";

const CATEGORIAS_CNH = ['a', 'b', 'c', 'd', 'e'] as const;
export type CategoriaMinimaCnh = (typeof CATEGORIAS_CNH)[number];

const ANO_MAXIMO = new Date().getFullYear() + 1;

export class CriaVeiculosDto {
    @IsNotEmpty({ message: "Adicione o nome do veículo" })
    @IsString()
    nome_veiculo: string;

    @IsNotEmpty({ message: "Adicione a placa do veículo" })
    @Transform(({ value }) =>
        typeof value === 'string' ? value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase() : value)
    @IsString()
    @Matches(/^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/, { message: "Placa inválida" })
    placa_veiculo: string;

    // ---------- Plano de manutenção ----------
    // Opcional, mas o service exige o conjunto completo (Km e data da última e da próxima)
    // quando qualquer parte dele for enviada.
    @IsOptional()
    @IsNotEmpty({ message: "Adicione o tipo da manutenção" })
    @IsString()
    manutencao?: string;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(0)
    km_atual?: number;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(0)
    ultima_manutencao_km?: number;

    @IsOptional()
    @IsDateString()
    ultima_manutencao_data?: string;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(0)
    proxima_manutencao_km?: number;

    @IsOptional()
    @IsDateString()
    proxima_manutencao_data?: string;

    @IsOptional()
    @IsString()
    @MaxLength(500)
    observacoes?: string;

    // ---------- Identificação ----------
    @IsOptional()
    @IsString()
    @MaxLength(100)
    marca_veiculo?: string;

    @IsOptional()
    @IsString()
    @MaxLength(100)
    modelo?: string;

    @IsOptional()
    @IsString()
    @MaxLength(150)
    tipo_veiculo?: string;

    @IsOptional()
    @IsString()
    @MaxLength(40)
    cor?: string;

    @IsOptional()
    @Type(() => Number)
    @IsInt({ message: 'O ano de fabricação deve ser um número inteiro.' })
    @Min(1900, { message: 'Ano de fabricação inválido.' })
    @Max(ANO_MAXIMO, { message: 'Ano de fabricação inválido.' })
    ano_fabricacao_veiculo?: number;

    @IsOptional()
    @Type(() => Number)
    @IsInt({ message: 'O exercício deve ser um número inteiro.' })
    @Min(1900, { message: 'Exercício inválido.' })
    @Max(ANO_MAXIMO, { message: 'Exercício inválido.' })
    exercicio?: number;

    @IsOptional()
    @IsString()
    @MaxLength(40)
    secretaria?: string;

    @IsOptional()
    @IsIn(CATEGORIAS_CNH, { message: 'Categoria mínima da CNH inválida.' })
    categoria_minima_cnh?: CategoriaMinimaCnh;

    // ---------- Documentação ----------
    @IsOptional()
    @IsString()
    @Matches(/^\d{9,11}$/, { message: 'O renavam deve ter de 9 a 11 dígitos, só números.' })
    renavam?: string;

    @IsOptional()
    @IsString()
    @MaxLength(100)
    chassi?: string;

    // Guardados como texto: passam de 11 dígitos e podem ter zeros à esquerda
    @IsOptional()
    @IsString()
    @Matches(/^\d{1,20}$/, { message: 'O nº do CRV deve conter apenas números (até 20 dígitos).' })
    n_crv?: string;

    @IsOptional()
    @IsString()
    @Matches(/^\d{1,20}$/, { message: 'O nº de segurança do CRV deve conter apenas números (até 20 dígitos).' })
    n_seguranca_crv?: string;

    @IsOptional()
    @IsString()
    @Matches(/^\d{1,20}$/, { message: 'O código de segurança do CRV deve conter apenas números (até 20 dígitos).' })
    cod_seguranca_crv?: string;

    // ---------- Motorização ----------
    @IsOptional()
    @IsString()
    @MaxLength(70)
    motor?: string;

    @IsOptional()
    @IsString()
    @MaxLength(50)
    potencia_cilindrada?: string;

    @IsOptional()
    @IsString()
    @MaxLength(50)
    carroceria?: string;
}