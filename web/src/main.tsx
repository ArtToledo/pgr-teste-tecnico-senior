import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import { App } from './App';
import { criarClienteDeConsultas } from './lib/consultas';
import './styles/index.css';

const raiz = document.getElementById('root');
if (raiz === null) throw new Error('Elemento #root ausente em index.html');

createRoot(raiz).render(
  <StrictMode>
    <QueryClientProvider client={criarClienteDeConsultas()}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
);
