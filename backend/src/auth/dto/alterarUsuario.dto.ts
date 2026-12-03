import { Type } from "class-transformer";
import { IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, MaxLength } from "class-validator";

export class AlterarUsuarioDto {
    @IsString()
    @IsNotEmpty({ message: "O campo Nome completo não pode ser vazio!" })
    nome!: string;

    @IsString()
    @IsNotEmpty({ message: "O campo E-mail não pode ser vazio!" })
    email!: string;

    @IsString()
    @IsNotEmpty({ message: "O campo Telefone não pode ser vazio!" })
    @MaxLength(11)
    telefone!: string

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    matricula?: number

    @IsIn(["user", "admin"])
    tipo_usuario!: "user" | "admin";
}