import { createContext, useContext } from 'react';

// Cuando está en true (ej. exportando video o captura), CountUp muestra el valor final de inmediato
export const StaticRenderContext = createContext<boolean>(false);

export function useStaticRender(): boolean {
  return useContext(StaticRenderContext);
}
