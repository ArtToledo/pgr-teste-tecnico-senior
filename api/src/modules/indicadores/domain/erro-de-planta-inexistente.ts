import { ErroDeRecursoInexistente } from '@/shared/domain';

export class ErroDePlantaInexistente extends ErroDeRecursoInexistente {
  constructor() {
    super('Planta não encontrada');
  }
}
