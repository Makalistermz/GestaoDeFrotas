import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, IsEnum, Max, Min, MaxLength } from 'class-validator';
import { veiculo_status } from '../../generated/prisma/enums';

export class ListaVeiculosDto {
    @IsOptional()
    @Type(() => Number)   // a URL sempre chega como texto, aqui vira número
    @IsInt()
    @Min(1)
    pagina?: number = 1;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(50)
    limite?: number = 20;

    @IsOptional()
    @IsString()
    @MaxLength(60)
    busca?: string;

    @IsOptional()
    @IsEnum(veiculo_status)
    status?: veiculo_status;
}