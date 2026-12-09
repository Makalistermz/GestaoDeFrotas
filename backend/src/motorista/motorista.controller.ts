import { Controller } from '@nestjs/common';
import { MotoristaService } from './motorista.service';

@Controller('motorista')
export class MotoristaController {
    constructor(private readonly motoristaService: MotoristaService) {}
}
