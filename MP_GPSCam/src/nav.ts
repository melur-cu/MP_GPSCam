import { createContext, useContext } from 'react';
export type Screen =
  | { name: 'camera' } | { name: 'location'; pending?: boolean } | { name: 'stamp' } | { name: 'review' } | { name: 'gallery' }
  | { name: 'photo'; id: string } | { name: 'share'; id: string } | { name: 'report'; project: string } | { name: 'settings' } | { name: 'project' };
export interface Nav { push: (s: Screen) => void; back: () => void; replace: (s: Screen) => void }
export const NavContext = createContext<Nav>({ push() {}, back() {}, replace() {} });
export const useNav = () => useContext(NavContext);
