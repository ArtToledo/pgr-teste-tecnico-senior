import { describe, expect, it } from 'vitest';
import {
  formatarData,
  formatarDataCurta,
  formatarCronometro,
  formatarDataHora,
  formatarDuracao,
  formatarHora,
  formatarMedicao,
  formatarValor,
  humanizar,
  idInformado,
  pluralizar,
  referenciaA,
  textoOuVazio,
} from './formatar';

describe('formatar', () => {
  it('converte data do contrato sem passar por fuso horario', () => {
    expect(formatarData('2026-03-03')).toBe('03/03/2026');
    expect(formatarData('2026-12-31 23:30:00')).toBe('31/12/2026');
    expect(formatarDataCurta('2026-12-31')).toBe('31/12');
  });

  it('usa travessao quando a data vem vazia, como o legado devolve nulos', () => {
    expect(formatarData('')).toBe('—');
    expect(formatarDataHora('')).toBe('—');
    expect(formatarHora('')).toBe('—');
  });

  it('extrai hora e minuto do timestamp yyyy-MM-dd HH:mm:ss', () => {
    expect(formatarHora('2026-03-03 15:00:00')).toBe('15:00');
    expect(formatarDataHora('2026-03-03 07:05:59')).toBe('03/03/2026 07:05');
  });

  it('formata duracao do cronometro nas tres escalas', () => {
    expect(formatarDuracao(48)).toBe('48 s');
    expect(formatarDuracao(799)).toBe('13 min 19 s');
    expect(formatarDuracao(3725)).toBe('1 h 02 min');
    expect(formatarDuracao(-5)).toBe('0 s');
  });

  it('le o cronometro como mostrador mm:ss, e com hora so a partir de uma hora', () => {
    expect(formatarCronometro(0)).toBe('00:00');
    expect(formatarCronometro(59)).toBe('00:59');
    expect(formatarCronometro(953)).toBe('15:53');
    expect(formatarCronometro(3599)).toBe('59:59');
    expect(formatarCronometro(3600)).toBe('1:00:00');
    expect(formatarCronometro(-3)).toBe('00:00');
  });

  it('formata valor com virgula decimal e unidade colada quando e percentual', () => {
    expect(formatarValor(8.72, '%')).toBe('8,72%');
    expect(formatarValor(12, 'min', 0)).toBe('12 min');
    expect(formatarValor(1.5, '', 1)).toBe('1,5');
  });

  it('concorda singular e plural', () => {
    expect(pluralizar(1, 'consulta', 'consultas')).toBe('1 consulta');
    expect(pluralizar(61, 'consulta', 'consultas')).toBe('61 consultas');
    expect(pluralizar(1200, 'item', 'itens')).toBe('1.200 itens');
  });

  it('resume tempo e consultas SQL da resposta', () => {
    expect(formatarMedicao(443, 61)).toBe('443 ms · 61 SQL');
    expect(formatarMedicao(1200, 1)).toBe('1.200 ms · 1 SQL');
  });

  it('trata o id 0 que a API manda no lugar de nulo como ausente, e o 1 como informado', () => {
    expect(idInformado(0)).toBe(false);
    expect(idInformado(1)).toBe(true);
    expect(idInformado(null)).toBe(false);
    expect(referenciaA('Planta', 0, 'Planta não informada')).toBe('Planta não informada');
    expect(referenciaA('Planta', 1, 'Planta não informada')).toBe('Planta #1');
  });

  it('humaniza codigos desconhecidos em vez de quebrar', () => {
    expect(humanizar('EM_TRATATIVA')).toBe('Em tratativa');
    expect(humanizar('  ')).toBe('—');
    expect(textoOuVazio(null)).toBe('—');
    expect(textoOuVazio('Planta')).toBe('Planta');
  });
});
