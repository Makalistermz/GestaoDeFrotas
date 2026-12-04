import { Transform, Type } from "class-transformer";
import { IsDateString, IsInt, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, Min } from "class-validator";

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

    @IsNotEmpty({ message: "Adicione o tipo da manutenção" })
    @IsString()
    manutencao: string;

    @IsNotEmpty({ message: "Adicione o Km atual do veículo" })
    @Type(() => Number)
    @IsInt()
    @Min(0)
    km_atual: number;

    @IsNotEmpty({ message: "Adicione o Km da última manutenção" })
    @Type(() => Number)
    @IsInt()
    @Min(0)
    ultima_manutencao_km: number;

    @IsNotEmpty({ message: "Adicione a data da última manutenção" })
    @IsDateString()
    ultima_manutencao_data: string;

    @IsNotEmpty({ message: "Adicione a próxima manutenção em Km" })
    @Type(() => Number)
    @IsInt()
    @Min(0)
    proxima_manutencao_km: number;

    @IsNotEmpty({ message: "Adicione a data da próxima manutenção" })
    @IsDateString()
    proxima_manutencao_data: string;

    @IsOptional()
    @IsString()
    @MaxLength(500)
    observacoes?: string;
}