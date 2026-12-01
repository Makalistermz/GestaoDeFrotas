import { IsIn, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength } from "class-validator";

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

    @IsInt()
    @IsOptional()
    @MaxLength(20)
    matricula?: number

    @IsIn(["user", "admin"])
    tipo_usuario!: "user" | "admin";
}