import { formatarData, formatarDataHora } from '@/shared/domain';

describe('formatacao de data', () => {
  it('formata DATE como yyyy-MM-dd pelos componentes UTC', () => {
    expect(formatarData(new Date('2026-01-05T00:00:00.000Z'))).toBe('2026-01-05');
  });

  it('formata TIMESTAMP como yyyy-MM-dd HH:mm:ss pelos componentes UTC', () => {
    expect(formatarDataHora(new Date('2026-12-31T23:59:59.000Z'))).toBe('2026-12-31 23:59:59');
  });

  it('nao depende do fuso local: meia-noite UTC continua no mesmo dia', () => {
    expect(formatarDataHora(new Date('2026-03-01T00:00:00.000Z'))).toBe('2026-03-01 00:00:00');
  });

  it('descarta milissegundos', () => {
    expect(formatarDataHora(new Date('2026-03-01T08:15:00.999Z'))).toBe('2026-03-01 08:15:00');
  });

  it.each([null, undefined])(
    'devolve texto vazio para data ausente (%p), como o legado',
    (valor) => {
      expect(formatarData(valor)).toBe('');
      expect(formatarDataHora(valor)).toBe('');
    },
  );
});
