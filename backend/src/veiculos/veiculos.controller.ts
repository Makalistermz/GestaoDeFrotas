import { Controller } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Controller('veiculos')
export class VeiculosController {
    constructor(private readonly prisma: PrismaService) {}
}
