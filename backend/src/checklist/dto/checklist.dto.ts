import { Transform, Type } from "class-transformer";
import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, Min } from "class-validator";

export default class CheckListDto {
    @IsString({ message: "O nome deve ser uma string" })
    @IsNotEmpty({ message: "Adicione o seu nome completo!" })
    @MaxLength(150, { message: "O nome deve conter no máximo 150 caracteres" })
    nome_motorista: string;

    @IsString({ message: "A matrícula deve ser uma string" })
    @IsNotEmpty({ message: "Adicione a sua matrícula!" })
    @MaxLength(10, { message: "A matrícula deve conter no máximo 10 caracteres" })
    matricula: string;

    @IsString({ message: "A placa do veículo deve ser uma string" })
    @IsNotEmpty({ message: "Adicione a placa do veículo." })
    @MaxLength(7, { message: "A placa deve conter no máximo 7 caracteres" })
    placa_veiculo: string;

    @Type(() => Number)
    @IsInt({ message: "A quilometragem deve ser um número inteiro" })
    @Min(0, { message: "A quilometragem não pode ser negativa" })
    quilometragem: number;

    @Transform(({ value }) => {
        if (value === 'true' || value === true) return true;
        if (value === 'false' || value === false) return false;
        return value;
    })
    @IsBoolean({ message: "O campo tem_defeito deve ser um booleano" })
    tem_defeito: boolean;

    @IsOptional()
    @IsString({ message: "O defeito selecionado deve ser uma string" })
    @MaxLength(2000, { message: "Os defeitos selecionados devem conter no máximo 2000 caracteres" })
    defeito_selecionado?: string;

    @IsOptional()
    @IsString({ message: "Os detalhes dos defeitos devem ser uma string" })
    @MaxLength(255, { message: "Os detalhes dos defeitos devem conter no máximo 255 caracteres" })
    detalhes_defeitos?: string;
}