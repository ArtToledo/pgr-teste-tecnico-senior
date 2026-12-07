import {
  type ConsultaDoDashboardPort,
  type DadosDoDashboard,
} from '@/modules/indicadores/application';

export class ConsultaDoDashboardEmMemoria implements ConsultaDoDashboardPort {
  private readonly dashboards = new Map<number, DadosDoDashboard>();
  readonly quantidadesPedidas: number[] = [];

  registrar(dados: DadosDoDashboard): this {
    this.dashboards.set(dados.planta.id, dados);
    return this;
  }

  carregar(plantaId: number, quantidadeDeSnapshots: number): Promise<DadosDoDashboard | null> {
    this.quantidadesPedidas.push(quantidadeDeSnapshots);
    const dados = this.dashboards.get(plantaId);

    if (!dados) {
      return Promise.resolve(null);
    }

    return Promise.resolve({
      ...dados,
      snapshots: dados.snapshots.slice(0, quantidadeDeSnapshots),
    });
  }
}
