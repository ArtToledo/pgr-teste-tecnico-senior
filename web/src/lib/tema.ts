import { useState } from 'react';

export type Tema = 'claro' | 'escuro';

const CHAVE = 'cr-tema';

function temaInicial(): Tema {
  const atributo = document.documentElement.dataset.tema;
  if (atributo === 'claro' || atributo === 'escuro') return atributo;

  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'escuro' : 'claro';
}

function guardarPreferencia(tema: Tema): void {
  try {
    localStorage.setItem(CHAVE, tema);
  } catch {
    return;
  }
}

export function useTema(): [Tema, () => void] {
  const [tema, setTema] = useState<Tema>(temaInicial);

  const alternar = () => {
    const proximo: Tema = tema === 'escuro' ? 'claro' : 'escuro';
    document.documentElement.dataset.tema = proximo;
    guardarPreferencia(proximo);
    setTema(proximo);
  };

  return [tema, alternar];
}
