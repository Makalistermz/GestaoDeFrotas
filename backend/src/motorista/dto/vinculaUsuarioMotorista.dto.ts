import { Type } from "class-transformer";
import { ArrayNotEmpty, ArrayUnique, IsArray, IsDateString, IsIn, IsInt, IsNotEmpty, IsString, MaxLength } from "class-validator";

export type CategoriaCnh = 'A' | 'B' | 'C' | 'D' | 'E';

export default class VinculaUsuarioMotoristaDto {
    @IsArray({ message: 'As categorias devem ser enviadas em uma lista.' })
    @ArrayNotEmpty({ message: 'Escolha pelo menos uma categoria!' })
    @ArrayUnique({ message: 'Não repita categorias.' })
    @IsIn(['A', 'B', 'C', 'D', 'E'], {
        each: true,
        message: 'Categoria de CNH inválida.',
    })
    categoria_da_cnh!: CategoriaCnh[];

    @Type(() => Number)
    @IsInt()
    matricula?: number;

    @IsNotEmpty({ message: 'Adicione a validade da CNH' })
    @IsDateString()
    validade_cnh!: string;

    @IsNotEmpty({ message: 'Adicione o número da CNH' })
    @IsString()
    @MaxLength(11)
    numero_cnh!: string;
};