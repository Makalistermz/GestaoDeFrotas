import { Type } from "class-transformer";
import { IsDateString, IsInt, IsNotEmpty, IsString, MaxLength } from "class-validator"

export class CriaVeiculosDto {
    @IsNotEmpty({ message: "Adicione o nome do veículo" })
    @IsString()
    nome_veiculo: string;

    @IsNotEmpty({ message: "Adicione a placa do veículo" })
    @IsString()
    @MaxLength(7)
    placa_veiculo: string;

    @IsNotEmpty({ message: "Adicione a última manutenção do veículo" })
    @IsString()
    manutencao: string;

    @IsNotEmpty({ message: "Adicione o Km atual do veículo" })
    @Type(() => Number)
    @IsInt()
    km_atual: number;

    @IsNotEmpty({ message: "Adicione a próxima manutenção em Km" })
    @Type(() => Number)
    @IsInt()
    proxima_manutencao_km: number;

    @IsNotEmpty({ message: "Adicione a data da próxima manutenção" })
    @IsDateString()
    proxima_manutencao_data: string;
}