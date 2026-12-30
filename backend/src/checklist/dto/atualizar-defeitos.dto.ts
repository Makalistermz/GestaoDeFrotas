import { ArrayNotEmpty, IsArray, IsIn, IsString, MaxLength, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class DefeitoChecklistDto {
    @IsString()
    @MaxLength(150)
    item_defeito!: string;

    @IsIn(['nao_resolvido', 'para_futuro', 'resolvido'])
    status!: 'nao_resolvido' | 'para_futuro' | 'resolvido';
}

export class AtualizarDefeitosChecklistDto {
    @IsArray()
    @ArrayNotEmpty()
    @ValidateNested({ each: true })
    @Type(() => DefeitoChecklistDto)
    defeitos!: DefeitoChecklistDto[];
}
