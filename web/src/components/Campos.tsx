import { useId, useRef, useState, type ReactNode } from 'react';
import { lerInteiroPositivo } from '../lib/filtros';

interface PropsCampoPlanta {
  valor: number | undefined;
  obrigatorio?: boolean;
  aoMudar: (plantaId: number | undefined) => void;
}

export function CampoPlanta({ valor, obrigatorio = false, aoMudar }: PropsCampoPlanta) {
  const id = useId();
  const [rascunho, setRascunho] = useState(valor === undefined ? '' : String(valor));
  const [valorConfirmado, setValorConfirmado] = useState(valor);

  if (valor !== valorConfirmado) {
    setValorConfirmado(valor);
    setRascunho(valor === undefined ? '' : String(valor));
  }

  const vazio = rascunho.trim() === '';
  const lido = lerInteiroPositivo(rascunho);
  const invalido = vazio ? obrigatorio : lido === undefined;

  const aoDigitar = (texto: string) => {
    setRascunho(texto);
    const novo = texto.trim() === '' ? undefined : lerInteiroPositivo(texto);
    const aceitavel = texto.trim() === '' ? !obrigatorio : novo !== undefined;
    if (aceitavel && novo !== valor) {
      setValorConfirmado(novo);
      aoMudar(novo);
    }
  };

  return (
    <div className="campo">
      <label htmlFor={id}>Planta (id)</label>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        placeholder={obrigatorio ? 'ex.: 1' : 'todas'}
        value={rascunho}
        aria-invalid={invalido}
        aria-describedby={invalido ? `${id}-erro` : undefined}
        onChange={(evento) => aoDigitar(evento.target.value)}
      />
      {invalido && (
        <p className="campo__erro" id={`${id}-erro`}>
          Use um número inteiro a partir de 1.
        </p>
      )}
    </div>
  );
}

interface Opcao {
  valor: string;
  texto: string;
}

interface PropsSelecao {
  rotulo: string;
  valor: string;
  opcoes: readonly Opcao[];
  aoMudar: (valor: string) => void;
}

export function Selecao({ rotulo, valor, opcoes, aoMudar }: PropsSelecao) {
  const id = useId();

  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      <select id={id} value={valor} onChange={(evento) => aoMudar(evento.target.value)}>
        {opcoes.map((opcao) => (
          <option key={opcao.valor} value={opcao.valor}>
            {opcao.texto}
          </option>
        ))}
      </select>
    </div>
  );
}

export function BarraDeFiltros({
  children,
  aoLimpar,
}: {
  children: ReactNode;
  aoLimpar?: (() => void) | undefined;
}) {
  const formulario = useRef<HTMLFormElement>(null);

  const limpar = (acao: () => void) => {
    acao();
    formulario.current?.querySelector<HTMLElement>('input, select')?.focus();
  };

  return (
    <form
      ref={formulario}
      className="filtros"
      role="search"
      onSubmit={(evento) => evento.preventDefault()}
    >
      {children}
      {aoLimpar !== undefined && (
        <button
          type="button"
          className="botao botao--discreto filtros__limpar"
          onClick={() => limpar(aoLimpar)}
        >
          Limpar filtros
        </button>
      )}
    </form>
  );
}
