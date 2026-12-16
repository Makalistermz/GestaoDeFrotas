import { OmitType, PartialType } from '@nestjs/mapped-types';
import { IsDateString, IsOptional, IsString, MaxLength } from 'class-validator';
import { CriaVeiculosDto } from './criaVeiculos.dto';

// Identificação, documentação, motorização e plano de manutenção vêm do CriaVeiculosDto
// (todos opcionais aqui). Abaixo, só o que existe na edição e não no cadastro.
export class AtualizarVeiculoDto extends PartialType(
    OmitType(CriaVeiculosDto, ['nome_veiculo', 'placa_veiculo'] as const),
) {
    @IsOptional()
    @IsDateString()
    data_infracao?: string | null;

    @IsOptional()
    @IsString()
    @MaxLength(30)
    n_do_auto?: string | null;

    @IsOptional()
    @IsString()
    @MaxLength(30)
    cod_renainf?: string | null;

    @IsOptional()
    @IsDateString()
    data_emissao?: string | null;

    @IsOptional()
    @IsString()
    @MaxLength(80)
    motorista?: string | null;

    @IsOptional()
    @IsDateString()
    vencimento?: string | null;
}