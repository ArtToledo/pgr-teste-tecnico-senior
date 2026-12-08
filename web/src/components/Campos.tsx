import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { lerInteiroPositivo } from '../lib/filtros';

const ATRASO_DA_DIGITACAO_MS = 300;

interface PropsCampoPlanta {
  valor: number | undefined;
  obrigatorio?: boolean;
  nomeResolvido?: string | undefined;
  aoMudar: (plantaId: number | undefined, digitado: boolean) => void;
}

export function CampoPlanta({
  valor,
  obrigatorio = false,
  nomeResolvido,
  aoMudar,
}: PropsCampoPlanta) {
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

  const espera = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const cancelarEspera = () => {
    clearTimeout(espera.current);
    espera.current = undefined;
  };

  const confirmar = (novo: number | undefined) => {
    cancelarEspera();
    setRascunho(novo === undefined ? '' : String(novo));
    if (novo !== valor) {
      setValorConfirmado(novo);
      aoMudar(novo, false);
    }
  };

  const aceitarDigitado = (texto: string) => {
    cancelarEspera();
    const novo = texto.trim() === '' ? undefined : lerInteiroPositivo(texto);
    const aceitavel = texto.trim() === '' ? !obrigatorio : novo !== undefined;
    if (aceitavel && novo !== valor) {
      setValorConfirmado(novo);
      aoMudar(novo, true);
    }
  };

  const ultimoAceite = useRef(aceitarDigitado);
  useEffect(() => {
    ultimoAceite.current = aceitarDigitado;
  });
  useEffect(() => () => clearTimeout(espera.current), []);

  const aoDigitar = (texto: string) => {
    setRascunho(texto);
    clearTimeout(espera.current);
    espera.current = setTimeout(() => ultimoAceite.current(texto), ATRASO_DA_DIGITACAO_MS);
  };

  const base = lido ?? valor;
  const anterior = base === undefined || base <= 1 ? undefined : base - 1;
  const proxima = base === undefined ? 1 : base + 1;

  const aoTeclar = (evento: KeyboardEvent<HTMLInputElement>) => {
    if (evento.key === 'Enter') {
      aceitarDigitado(rascunho);
    } else if (evento.key === 'ArrowUp') {
      evento.preventDefault();
      confirmar(proxima);
    } else if (evento.key === 'ArrowDown' && anterior !== undefined) {
      evento.preventDefault();
      confirmar(anterior);
    }
  };

  const descricao = invalido ? `${id}-erro` : `${id}-nome`;

  return (
    <div className="campo campo--planta">
      <label htmlFor={id}>Planta</label>
      <div className="passo">
        <button
          type="button"
          className="passo__botao"
          aria-label="Planta anterior"
          disabled={anterior === undefined}
          onClick={() => confirmar(anterior)}
        >
          <span aria-hidden="true">−</span>
        </button>
        <input
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          className="passo__entrada dado"
          placeholder={obrigatorio ? 'nº' : 'todas'}
          value={rascunho}
          aria-invalid={invalido}
          aria-describedby={descricao}
          onChange={(evento) => aoDigitar(evento.target.value)}
          onKeyDown={aoTeclar}
          onBlur={() => aceitarDigitado(rascunho)}
        />
        <button
          type="button"
          className="passo__botao"
          aria-label="Próxima planta"
          onClick={() => confirmar(proxima)}
        >
          <span aria-hidden="true">+</span>
        </button>
      </div>
      {invalido ? (
        <p className="campo__erro" id={`${id}-erro`}>
          Use um número inteiro a partir de 1.
        </p>
      ) : (
        <p className="campo__nota" id={`${id}-nome`} aria-live="polite">
          {nomeResolvido ?? (valor === undefined ? 'Todas as plantas' : ' ')}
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
      aria-label="Filtros"
      onSubmit={(evento) => evento.preventDefault()}
    >
      <p className="filtros__rotulo rotulo" aria-hidden="true">
        Filtrar
      </p>
      {children}
      {aoLimpar !== undefined && (
        <button
          type="button"
          className="botao botao--fio filtros__limpar"
          onClick={() => limpar(aoLimpar)}
        >
          Limpar filtros
        </button>
      )}
    </form>
  );
}
