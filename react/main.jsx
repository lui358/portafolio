import { createRoot } from 'react-dom/client';
import Tablero from './Tablero.jsx';
import Limpieza from './Limpieza.jsx';
createRoot(document.getElementById('tablero-datos')).render(<Tablero />);
createRoot(document.getElementById('limpieza')).render(<Limpieza />);
