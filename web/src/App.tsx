import { useEffect, useRef } from 'react';
import { Trilho } from './components/Trilho';
import { CabecaDaTela } from './components/CabecaDaTela';
import { Vazio } from './components/Estados';
import { Elo, navegar, useRota } from './lib/navegacao';
import { numeroDaPagina } from './lib/paginacao';
import { telaAtiva, type Rota } from './lib/rotas';
import { TelaDashboard } from './telas/TelaDashboard';
import { TelaEscalonamentos } from './telas/TelaEscalonamentos';
import { TelaPiaps } from './telas/TelaPiaps';
import { TelaResumo } from './telas/TelaResumo';
import { TelaReunioes } from './telas/TelaReunioes';

const TITULOS: Record<Rota['tela'], string> = {
  reunioes: 'Reuniões',
  resumo: 'Ata da reunião',
  dashboard: 'Painel da planta',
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

  const numero = 'paginacao' in rota ? numeroDaPagina(rota.paginacao) : 1;

  useEffect(() => {
    const pagina = numero > 1 ? ` · página ${String(numero)}` : '';
    document.title = `${TITULOS[rota.tela]}${pagina} · Cadência CR Digital`;
  }, [rota.tela, numero]);

  useEffect(() => {
    if (rota.tela !== 'inexistente') navegar(rota, { substituir: true });
  }, [rota]);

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
      <Trilho ativa={telaAtiva(rota)} />
      <main id="conteudo" className="conteudo" ref={conteudo} tabIndex={-1}>
        <Tela rota={rota} />
      </main>
    </div>
  );
}

function Tela({ rota }: { rota: Rota }) {
  switch (rota.tela) {
    case 'reunioes':
      return <TelaReunioes filtro={rota.filtro} paginacao={rota.paginacao} />;
    case 'resumo':
      return <TelaResumo reuniaoId={rota.reuniaoId} origem={rota.origem} />;
    case 'dashboard':
      return <TelaDashboard plantaId={rota.plantaId} dias={rota.dias} />;
    case 'piaps':
      return <TelaPiaps filtro={rota.filtro} paginacao={rota.paginacao} />;
    case 'escalonamentos':
      return <TelaEscalonamentos filtro={rota.filtro} paginacao={rota.paginacao} />;
    case 'inexistente':
      return (
        <>
          <CabecaDaTela
            sobretitulo="Endereço desconhecido"
            titulo="Página não encontrada"
            medicao={undefined}
          />
          <Vazio titulo="Nada neste endereço">
            Nada em <code>{rota.caminho}</code>.{' '}
            <Elo para={{ tela: 'reunioes', filtro: {}, paginacao: {} }}>
              Voltar ao livro de reuniões
            </Elo>
          </Vazio>
        </>
      );
  }
}
