export type ScreenId = 'dashboard' | 'pos' | 'inventory' | 'alerts' | 'sync';

export type PaymentMethod = 'Transbank Débito' | 'Crédito Cuotas' | 'Efectivo';

export type ProductCategory =
  | 'Frutas & Verduras'
  | 'Lácteos'
  | 'Abarrotes'
  | 'Limpieza'
  | 'Panadería'
  | 'Bebidas & Licores'
  | 'Fiambrería'
  | 'Congelados';

export interface MermaLog {
  id: string;
  date: string;
  reason: string;
  qty: number;
  user: string;
}

export interface Product {
  id: string;
  sku: string;
  ean: string;
  plu?: string;
  name: string;
  brand: string;
  format: string;
  subtitle: string;
  category: ProductCategory;
  aisle: string;
  branchId: string;
  priceClp: number;
  isWeighable: boolean;
  unitLabel: string;
  stockSala: number;
  stockBodega: number;
  minStock: number;
  ecomBuffer: number;
  ecomNotes: string;
  image?: string;
  visualKind?:
    | 'avocado'
    | 'milk'
    | 'oil'
    | 'bread'
    | 'detergent'
    | 'cola'
    | 'rice'
    | 'coffee'
    | 'cheese'
    | 'paper'
    | 'banana'
    | 'flour';
  alertDate?: string;
  alertSource?: string;
  suggestedReorderQty?: number;
  mermas?: MermaLog[];
}

export interface CartItem {
  productId: string;
  sku: string;
  name: string;
  priceClp: number;
  quantity: number;
  isWeighable: boolean;
  plu?: string;
  supervisorAuthorized?: boolean;
  authorizedBy?: string;
  overrideReason?: string;
}

export interface SaleTransaction {
  id: string;
  idempotencyKey: string;
  folio: string;
  docType: 'Boleta Electrónica' | 'Factura 33 (SII Local)';
  time: string;
  register: string;
  cashier: string;
  paymentMethod: PaymentMethod;
  totalClp: number;
  syncStatus: 'Sincronizada (SII)' | 'Pendiente Local';
  itemsCount: number;
  authCode?: string;
  authorizedBy?: string;
  overrideReason?: string;
}

export interface PendingSyncRecord {
  id: string;
  idempotencyKey: string;
  localFolio: string;
  hash: string;
  time: string;
  dayLabel: string;
  register: string;
  cashier: string;
  paymentMethod: PaymentMethod;
  totalClp: number;
  itemsCount: number;
  items: CartItem[];
  status: 'Pendiente - Guardado en IndexedDB' | 'Sincronizando...';
  attempts: number;
  stockDeductedLocally: boolean;
  createdAt: number;
}

export interface SyncedSaleRecord {
  id: string;
  idempotencyKey: string;
  siiFolio: string;
  docType: string;
  localFolio: string;
  syncTime: string;
  relativeTime: string;
  totalClp: number;
  authCode: string;
}

export interface OtiLineItem {
  productId: string;
  sku: string;
  name: string;
  qty: number;
  priority: 'Quiebre Activo' | 'Prioridad Alta' | 'Rotación Media';
}

export interface DispatchRecord {
  id: string;
  truckCode: string;
  driver: string;
  eta: string;
  bultos: number;
  route: string;
  otiRef: string;
}

export interface EmailNotificationLog {
  id: string;
  timestamp: string;
  recipients: string[];
  subject: string;
  sku: string;
  productName: string;
  currentStock: number;
  minStock: number;
  trigger: string;
  simulated: true;
}

export interface ReceiptData {
  folio: string;
  time: string;
  paymentMethod: PaymentMethod;
  cardLabel: string;
  opNumber: string;
  subtotalNeto: number;
  ivaClp: number;
  roundingClp: number;
  totalClp: number;
  items: CartItem[];
  isContingency: boolean;
  authorizedBy?: string;
  overrideReason?: string;
}

export interface BranchInfo {
  id: string;
  name: string;
  shortName: string;
  address: string;
  codeLabel: string;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'warning' | 'error' | 'info';
}

export interface DatabaseSnapshot {
  products: Product[];
  transactions: SaleTransaction[];
  syncedHistory: SyncedSaleRecord[];
  otiItems: OtiLineItem[];
  dispatches: DispatchRecord[];
  emailLogs: EmailNotificationLog[];
  dailySalesTotal: number;
  dailyTxCount: number;
  nextFolioSeq: number;
  processedIdempotencyKeys: string[];
}
