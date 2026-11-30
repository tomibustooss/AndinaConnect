import type { BranchInfo } from '../types/store';

export {
  ASSETS,
  INITIAL_PRODUCTS,
  INITIAL_CART,
  INITIAL_TRANSACTIONS,
  INITIAL_PENDING_SYNCS,
  INITIAL_SYNCED_HISTORY,
  INITIAL_OTI_ITEMS,
  INITIAL_DISPATCHES,
  INITIAL_EMAIL_LOGS,
  INITIAL_RECEIPT,
  createInitialSnapshot,
} from './seedData';

export const BRANCHES: BranchInfo[] = [
  {
    id: '104',
    name: 'Sucursal #104 - Av. Providencia 1420',
    shortName: 'Sucursal #104 - Av. Providencia',
    address: 'Av. Providencia 2185, Santiago',
    codeLabel: 'Tienda #104',
  },
  {
    id: '082',
    name: 'Sucursal #082 - Mall Plaza Vespucio',
    shortName: 'Sucursal #082 - Plaza Vespucio',
    address: 'Av. Vicuña Mackenna 7110, La Florida',
    codeLabel: 'Tienda #082',
  },
  {
    id: '015',
    name: 'Sucursal #015 - Viña del Mar Centro',
    shortName: 'Sucursal #015 - Viña del Mar',
    address: 'Av. Valparaíso 540, Viña del Mar',
    codeLabel: 'Tienda #015',
  },
  {
    id: 'cd01',
    name: 'Centro de Distribución Lo Boza (CD-01)',
    shortName: 'CD-01 Lo Boza (Pudahuel)',
    address: 'Camino Lo Boza 1080, Pudahuel',
    codeLabel: 'CD-01 Central',
  },
];
