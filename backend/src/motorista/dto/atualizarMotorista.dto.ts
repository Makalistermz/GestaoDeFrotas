import { Type } from "class-transformer";
import { ArrayNotEmpty, ArrayUnique, IsArray, IsDateString, IsIn, IsInt, Matches, ValidateIf } from "class-validator";

const CATEGORIAS_CNH = ['A', 'B', 'C', 'D', 'E'] as const;
export type CategoriaCnh = (typeof CATEGORIAS_CNH)[number];

// Valida só se o campo foi enviado (null não passa)
const SeEnviado = () => ValidateIf((_, valor) => valor !== undefined);

export default class AtualizarMotoristaDto {
    @SeEnviado()
    @IsArray({ message: 'As categorias devem ser enviadas em uma lista.' })
    @ArrayNotEmpty({ message: 'Escolha pelo menos uma categoria!' })
    @ArrayUnique({ message: 'Não repita categorias.' })
    @IsIn(CATEGORIAS_CNH, { each: true, message: 'Categoria de CNH inválida.' })
    categoria_da_cnh?: CategoriaCnh[];

    @SeEnviado()
    @IsDateString({}, { message: 'Validade da CNH inválida.' })
    validade_cnh?: string;

    @SeEnviado()
    @Matches(/^\d{11}$/, { message: 'O número da CNH deve ter 11 dígitos.' })
    numero_cnh?: string;
}