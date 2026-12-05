import { createRoot } from 'react-dom/client';
import './styles/tokens.css';
import './styles/base.css';
import { App } from './App';
import { ViewProvider } from './context/ViewContext';

// Sin <StrictMode> a propósito: en desarrollo ejecuta los efectos dos veces
// y duplicaría la creación del proyecto y documento iniciales.
createRoot(document.getElementById('app') as HTMLElement).render(
  <ViewProvider>
    <App />
  </ViewProvider>,
);
