import { ErroDeRecursoInexistente } from '@/shared/domain';

export class ErroDeReuniaoInexistente extends ErroDeRecursoInexistente {
  constructor() {
    super('Reunião não encontrada');
  }
}
