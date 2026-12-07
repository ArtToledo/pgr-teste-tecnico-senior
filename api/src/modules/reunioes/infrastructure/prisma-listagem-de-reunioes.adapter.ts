import { Injectable } from '@nestjs/common';
import {
  type FiltroDaListagemDeReunioes,
  type ListagemDeReunioesPort,
  type ReuniaoDaListagem,
} from '@/modules/reunioes/application';
import { PrismaService } from '@/shared/prisma';

@Injectable()
export class PrismaListagemDeReunioes implements ListagemDeReunioesPort {
  constructor(private readonly prisma: PrismaService) {}

  listar(_filtro: FiltroDaListagemDeReunioes): Promise<readonly ReuniaoDaListagem[]> {
    void this.prisma;
    throw new Error('nao implementado');
  }
}
