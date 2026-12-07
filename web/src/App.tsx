import { useEffect, useRef } from 'react';
import { Cabecalho } from './components/Cabecalho';
import { Vazio } from './components/Estados';
import { Elo, useRota } from './lib/navegacao';
import { telaAtiva, type Rota } from './lib/rotas';
import { TelaDashboard } from './telas/TelaDashboard';
import { TelaEscalonamentos } from './telas/TelaEscalonamentos';
import { TelaPiaps } from './telas/TelaPiaps';
import { TelaResumo } from './telas/TelaResumo';
import { TelaReunioes } from './telas/TelaReunioes';

const TITULOS: Record<Rota['tela'], string> = {
  reunioes: 'Reuniões',
  resumo: 'Resumo da reunião',
  dashboard: 'Dashboard da planta',
  piaps: 'PIAPS',
  escalonamentos: 'Escalonamentos',
  inexistente: 'Página não encontrada',
};

function identidadeDaPagina(rota: Rota): string {
  return rota.tela === 'resumo' ? `resumo-${rota.reuniaoId}` : rota.tela;
}

export function App() {
  const rota = useRota();
  const conteudo = useRef<HTMLElement>(null);
  const pagina = identidadeDaPagina(rota);
  const paginaAnterior = useRef(pagina);

  useEffect(() => {
    document.title = `${TITULOS[rota.tela]} · CR Digital`;
  }, [rota.tela]);

  useEffect(() => {
    if (paginaAnterior.current === pagina) return;
    paginaAnterior.current = pagina;
    conteudo.current?.focus();
  }, [pagina]);

  return (
    <div className="moldura">
      <a className="pular" href="#conteudo">
        Pular para o conteúdo
      </a>
      <Cabecalho ativa={telaAtiva(rota)} />
      <main id="conteudo" className="conteudo" ref={conteudo} tabIndex={-1}>
        <Tela rota={rota} />
      </main>
    </div>
  );
}

function Tela({ rota }: { rota: Rota }) {
  switch (rota.tela) {
    case 'reunioes':
      return <TelaReunioes filtro={rota.filtro} />;
    case 'resumo':
      return <TelaResumo reuniaoId={rota.reuniaoId} />;
    case 'dashboard':
      return <TelaDashboard plantaId={rota.plantaId} dias={rota.dias} />;
    case 'piaps':
      return <TelaPiaps filtro={rota.filtro} />;
    case 'escalonamentos':
      return <TelaEscalonamentos filtro={rota.filtro} />;
    case 'inexistente':
      return (
        <Vazio titulo="Página não encontrada">
          Nada em <code>{rota.caminho}</code>.{' '}
          <Elo para={{ tela: 'reunioes', filtro: {} }}>Voltar às reuniões</Elo>
        </Vazio>
      );
  }
}
