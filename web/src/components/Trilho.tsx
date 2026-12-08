import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { PLANTA_PADRAO, type Rota, type Tela } from '../lib/rotas';
import { Elo } from '../lib/navegacao';
import { useTema } from '../lib/tema';
import { Logotipo } from './Marca';
import { Glifo } from './Sinal';

const INICIO: Rota = { tela: 'reunioes', filtro: {}, paginacao: {} };

const ABAS: readonly { tela: Tela; texto: string; curto?: string; destino: Rota }[] = [
  { tela: 'reunioes', texto: 'Reuniões', destino: INICIO },
  {
    tela: 'dashboard',
    texto: 'Painel da planta',
    curto: 'Painel',
    destino: { tela: 'dashboard', plantaId: PLANTA_PADRAO, dias: undefined },
  },
  { tela: 'piaps', texto: 'PIAPS', destino: { tela: 'piaps', filtro: {}, paginacao: {} } },
  {
    tela: 'escalonamentos',
    texto: 'Escalonamentos',
    destino: { tela: 'escalonamentos', filtro: {}, paginacao: {} },
  },
];

export function Trilho({ ativa }: { ativa: Tela | undefined }) {
  const [tema, alternarTema] = useTema();
  const idDaLegenda = useId();
  const [legendaAberta, setLegendaAberta] = useState(false);
  const botaoDaLegenda = useRef<HTMLButtonElement>(null);

  const fecharComEsc = (evento: KeyboardEvent) => {
    if (evento.key !== 'Escape' || !legendaAberta) return;
    setLegendaAberta(false);
    botaoDaLegenda.current?.focus();
  };

  return (
    <header className="trilho">
      <div className="trilho__interno">
        <Elo para={INICIO} className="trilho__marca" aria-label="Cadência · CR Digital, início">
          <Logotipo />
          <span className="trilho__modulo" aria-hidden="true">
            CR Digital
          </span>
        </Elo>

        <nav className="trilho__nav" aria-label="Telas">
          <ol>
            {ABAS.map((aba, indice) => (
              <li key={aba.tela}>
                <Elo
                  para={aba.destino}
                  className="trilho__aba"
                  aria-current={aba.tela === ativa ? 'page' : undefined}
                >
                  <span className="trilho__indice dado" aria-hidden="true">
                    {String(indice + 1).padStart(2, '0')}
                  </span>
                  <span className="trilho__texto" data-curto={aba.curto}>
                    {aba.texto}
                  </span>
                </Elo>
              </li>
            ))}
          </ol>
        </nav>

        <section
          className="trilho__legenda"
          id={idDaLegenda}
          aria-labelledby={`${idDaLegenda}-titulo`}
          data-aberta={legendaAberta}
          onKeyDown={fecharComEsc}
        >
          <h2 className="rotulo" id={`${idDaLegenda}-titulo`}>
            Legenda dos sinais
          </h2>
          <ul>
            <li data-tom="ok">
              <Glifo glifo="circulo" /> Verde · dentro da meta
            </li>
            <li data-tom="atencao">
              <Glifo glifo="triangulo" /> Atenção
            </li>
            <li data-tom="critico">
              <Glifo glifo="losango" /> Crítico
            </li>
            <li data-tom="neutro">
              <Glifo glifo="traco" /> Sem desvio
            </li>
          </ul>
        </section>

        <div className="trilho__pe">
          <button
            type="button"
            ref={botaoDaLegenda}
            className="trilho__botao-legenda"
            aria-expanded={legendaAberta}
            aria-controls={idDaLegenda}
            onClick={() => setLegendaAberta((aberta) => !aberta)}
            onKeyDown={fecharComEsc}
          >
            <span className="trilho__glifos" aria-hidden="true">
              <span data-tom="ok">
                <Glifo glifo="circulo" />
              </span>
              <span data-tom="atencao">
                <Glifo glifo="triangulo" />
              </span>
              <span data-tom="critico">
                <Glifo glifo="losango" />
              </span>
            </span>
            <span className="trilho__texto-legenda">Legenda dos sinais</span>
          </button>
          <button
            type="button"
            className="trilho__tema"
            aria-pressed={tema === 'escuro'}
            onClick={alternarTema}
          >
            <span className="trilho__chave" aria-hidden="true" />
            Tema escuro
          </button>
          <p className="trilho__assinatura">Cadência · CR Digital</p>
        </div>
      </div>
    </header>
  );
}
