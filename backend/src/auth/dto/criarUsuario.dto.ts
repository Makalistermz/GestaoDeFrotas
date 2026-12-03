import { 
    IsEmail,
    IsIn,
    IsInt,
    IsNotEmpty,
    IsOptional,
    IsString, 
    MaxLength,
    MinLength
} from "class-validator";
import { IsCPF } from 'cpf-cnpj-validator/class-validator'
import { Type } from 'class-transformer'

export class CadastrarUsuarioDto {
    @IsString()
    @IsNotEmpty()
    nome!: string;

    @IsCPF()
    cpf!: string;

    @IsString()
    @IsNotEmpty()
    telefone!: string;

    @IsEmail()
    email!: string;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    matricula?: number;

    @IsString()
    @MinLength(8)
    senha!: string;

    @IsIn(["user", "admin"])
    tipo_usuario!: "user" | "admin";
}
