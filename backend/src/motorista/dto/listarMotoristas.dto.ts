import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { motoristas_situacao } from '../../generated/prisma/enums';

export class ListarMotoristasDto {
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    pagina?: number = 1;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(100)
    limite?: number = 20;

    @IsOptional()
    @IsString()
    @MaxLength(100)
    busca?: string;

    @IsOptional()
    @IsEnum(motoristas_situacao)
    situacao?: motoristas_situacao;
}
