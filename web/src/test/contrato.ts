import type {
  KpiMedido,
  PaginaReunioes,
  ReuniaoListada,
  ResumoReuniao,
  Snapshot,
} from '../api/contrato';

export function umaReuniao(sobrescrita: Partial<ReuniaoListada> = {}): ReuniaoListada {
  return {
    id: 10,
    planta_id: 1,
    planta_nome: 'Unidade Industrial Alfa (PL-01)',
    nivel: 'N1',
    data_reuniao: '2026-03-03',
    dia_semana: 'terça-feira',
    inicio: '2026-03-03 15:00:00',
    fim: '2026-03-03 15:45:00',
    status: 'CONCLUIDA',
    campo_timer_segundos: 799,
    resumo_texto: 'Síntese da reunião N1 da unidade 1.',
    total_participantes: 4,
    total_presentes: 2,
    total_piaps: 1,
    total_planos_abertos: 1,
    status_tempo: 'ACIMA_DO_PREVISTO',
    total_lideres_presentes: 1,
    total_top3: 1,
    total_planos_vermelhos: 0,
    nivel_alerta: 'MODERADO',
    ...sobrescrita,
  };
}

export function umaPaginaDeReunioes(sobrescrita: Partial<PaginaReunioes> = {}): PaginaReunioes {
  return {
    total: 1,
    tempo_ms: 4,
    consultas_sql: 4,
    itens: [umaReuniao()],
    proximo_cursor: null,
    ...sobrescrita,
  };
}

export function umKpi(sobrescrita: Partial<KpiMedido> = {}): KpiMedido {
  return {
    medicao_id: 9389,
    indicador_id: 1,
    nome: 'Delay',
    unidade: '%',
    real: 11.71,
    acumulado: 11.02,
    override_valor: null,
    valor_efetivo: 11.71,
    meta: 8,
    tipo_periodo: 'DIA',
    origem: 'TELEMETRIA',
    semaforo: 'VERMELHO',
    ...sobrescrita,
  };
}

export function umSnapshot(sobrescrita: Partial<Snapshot> = {}): Snapshot {
  return {
    id: 1,
    planta_id: 1,
    periodo: '2026-12-31',
    delay: 11.59,
    speed_loss: 14.73,
    waste: 3.49,
    oee: 59.79,
    tendencia: 'QUEDA',
    recalculado: false,
    kpis: [],
    ...sobrescrita,
  };
}

export function umResumo(sobrescrita: Partial<ResumoReuniao> = {}): ResumoReuniao {
  return {
    tempo_ms: 6,
    consultas_sql: 8,
    reuniao: {
      id: 10,
      planta_id: 1,
      planta: { nome: 'Unidade Industrial Alfa', codigo: 'PL-01' },
      nivel: 'N1',
      data_reuniao: '2026-03-03',
      dia_semana: 'terça-feira',
      inicio: '2026-03-03 15:00:00',
      fim: '2026-03-03 15:45:00',
      status: 'CONCLUIDA',
      campo_timer_segundos: 799,
      resumo_texto: '',
    },
    tempo_total_pilares_segundos: 610,
    participantes: [
      {
        pessoa_id: 1,
        nome: 'Ana',
        email: null,
        cargo: 'Operadora',
        presente: true,
        papel: 'Facilitador',
      },
      {
        pessoa_id: 2,
        nome: 'Bia',
        email: null,
        cargo: null,
        presente: false,
        papel: 'Participante',
      },
    ],
    pilares: [
      { pilar_id: 2, descricao: 'Qualidade', ordem: 2, timer_segundos: 305, observacao: '' },
      { pilar_id: 1, descricao: 'Segurança', ordem: 1, timer_segundos: 62, observacao: '' },
      { pilar_id: 3, descricao: 'Entrega', ordem: 3, timer_segundos: 305, observacao: '' },
    ],
    indicadores: [],
    planos_acao: [],
    piaps: [],
    comentarios: [],
    presentes: 1,
    ausentes: 1,
    pilar_mais_demorado: 'Qualidade',
    ...sobrescrita,
  };
}
