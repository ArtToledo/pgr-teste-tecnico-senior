import { PLANTA_PADRAO, type Rota, type Tela } from '../lib/rotas';
import { DIAS_PADRAO } from '../lib/filtros';
import { Elo } from '../lib/navegacao';
import { useTema } from '../lib/tema';

const INICIO: Rota = { tela: 'reunioes', filtro: {} };

const ABAS: readonly { tela: Tela; texto: string; destino: Rota }[] = [
  { tela: 'reunioes', texto: 'Reuniões', destino: INICIO },
  {
    tela: 'dashboard',
    texto: 'Dashboard',
    destino: { tela: 'dashboard', plantaId: PLANTA_PADRAO, dias: DIAS_PADRAO },
  },
  { tela: 'piaps', texto: 'PIAPS', destino: { tela: 'piaps', filtro: {} } },
  {
    tela: 'escalonamentos',
    texto: 'Escalonamentos',
    destino: { tela: 'escalonamentos', filtro: {} },
  },
];

export function Cabecalho({ ativa }: { ativa: Tela | undefined }) {
  const [tema, alternarTema] = useTema();

  return (
    <header className="topo">
      <div className="topo__faixa">
        <Elo para={INICIO} className="marca">
          <span className="marca__simbolo" aria-hidden="true" />
          <span className="marca__nome">CR Digital</span>
          <span className="marca__sub">Rotina industrial</span>
        </Elo>
        <button
          type="button"
          className="botao botao--discreto"
          aria-pressed={tema === 'escuro'}
          onClick={alternarTema}
        >
          Tema escuro
        </button>
      </div>
      <nav className="abas" aria-label="Telas">
        {ABAS.map((aba) => (
          <Elo
            key={aba.tela}
            para={aba.destino}
            className="aba"
            aria-current={aba.tela === ativa ? 'page' : undefined}
          >
            {aba.texto}
          </Elo>
        ))}
      </nav>
    </header>
  );
}
