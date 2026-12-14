import { createBrowserRouter } from 'react-router';
import { AppShell } from './shell/AppShell';
import { Inicio } from './pages/Inicio';
import { RutaPage } from './pages/RutaPage';
import { LeccionPage } from './pages/LeccionPage';
import { LabPage } from './pages/LabPage';
import { Repaso } from './pages/Repaso';
import { Laboratorios } from './pages/Laboratorios';
import { Ajustes } from './pages/Ajustes';
import { NoEncontrada } from './pages/NoEncontrada';

export const router = createBrowserRouter([
  {
    element: <AppShell />,
    children: [
      { path: '/', element: <Inicio /> },
      { path: '/repaso', element: <Repaso /> },
      { path: '/laboratorios', element: <Laboratorios /> },
      { path: '/ajustes', element: <Ajustes /> },
      { path: '/:ruta', element: <RutaPage /> },
      { path: '/:ruta/:modulo/lab', element: <LabPage /> },
      { path: '/:ruta/:modulo/:leccion', element: <LeccionPage /> },
      { path: '*', element: <NoEncontrada /> },
    ],
  },
]);
