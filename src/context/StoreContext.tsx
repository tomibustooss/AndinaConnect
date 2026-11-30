import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  BRANCHES,
  INITIAL_CART,
  INITIAL_DISPATCHES,
  INITIAL_EMAIL_LOGS,
  INITIAL_OTI_ITEMS,
  INITIAL_PENDING_SYNCS,
  INITIAL_PRODUCTS,
  INITIAL_RECEIPT,
  INITIAL_SYNCED_HISTORY,
  INITIAL_TRANSACTIONS,
} from '../data/initialData';
import type {
  CartItem,
  DatabaseSnapshot,
  DispatchRecord,
  EmailNotificationLog,
  OtiLineItem,
  PaymentMethod,
  PendingSyncRecord,
  Product,
  ReceiptData,
  SaleTransaction,
  ScreenId,
  SyncedSaleRecord,
  ToastMessage,
} from '../types/store';
import {
  computeLey20956Rounding,
  computeTaxBreakdown,
  formatClp,
  formatShortTimeNow,
  formatTimeNow,
} from '../utils/formatters';
import {
  idbAddPendingSale,
  idbDeletePendingSales,
  idbGetLastReceipt,
  idbGetPendingSales,
  idbGetSnapshot,
  idbSaveLastReceipt,
  idbSavePendingSales,
  idbSaveSnapshot,
} from '../utils/indexedDb';

export interface StockActionResult {
  ok: boolean;
  reason?: 'out_of_stock' | 'insufficient_stock';
  available: number;
  requested: number;
}

export interface StockOverrideOptions {
  supervisorOverride?: boolean;
  authorizedBy?: string;
  overrideReason?: string;
}

interface StoreContextValue {
  isAuthenticated: boolean;
  userEmail: string;
  userName: string;
  userRole: string;
  activeScreen: ScreenId;
  selectedBranchId: string;
  browserOnline: boolean;
  simulatedOffline: boolean;
  isOffline: boolean;
  autoSyncCountdown: number | null;
  lastSyncLabel: string;
  products: Product[];
  cart: CartItem[];
  heldCart: CartItem[] | null;
  transactions: SaleTransaction[];
  pendingSyncs: PendingSyncRecord[];
  syncedHistory: SyncedSaleRecord[];
  lastReceipt: ReceiptData;
  otiItems: OtiLineItem[];
  dispatches: DispatchRecord[];
  emailLogs: EmailNotificationLog[];
  dailySalesTotal: number;
  dailyTxCount: number;
  toasts: ToastMessage[];
  login: (email: string, branchId: string) => void;
  logout: () => void;
  setActiveScreen: (screen: ScreenId) => void;
  setSelectedBranchId: (branchId: string) => void;
  setIsOffline: (offline: boolean) => void;
  addToCart: (product: Product, qty?: number, options?: StockOverrideOptions) => StockActionResult;
  updateCartQty: (
    productId: string,
    newQty: number,
    options?: StockOverrideOptions
  ) => StockActionResult;
  removeCartItem: (productId: string) => void;
  clearCart: () => void;
  holdCart: () => void;
  restoreHeldCart: () => void;
  checkoutSale: (paymentMethod: PaymentMethod) => ReceiptData | null;
  syncAllPending: (isAuto?: boolean) => Promise<void>;
  syncSinglePending: (id: string) => Promise<void>;
  updateProduct: (productId: string, patch: Partial<Product>) => Promise<void>;
  receiveTruckStock: (
    entries: { productId: string; qty: number }[],
    guideNumber: string
  ) => Promise<void>;
  addOrUpdateOtiItem: (product: Product, qty: number) => void;
  updateOtiItemQty: (productId: string, qty: number) => void;
  removeOtiItem: (productId: string) => void;
  submitOtiOrder: () => Promise<string>;
  simulateEmailAlert: (product: Product, trigger?: string) => Promise<void>;
  resetDemoData: () => Promise<void>;
  showToast: (title: string, description?: string, variant?: ToastMessage['variant']) => void;
  dismissToast: (id: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function applyItemsDeductionLocally(
  products: Product[],
  items: CartItem[],
  triggerSource: string,
  prevEmailLogs: EmailNotificationLog[]
): { nextProducts: Product[]; newEmails: EmailNotificationLog[] } {
  const newEmails: EmailNotificationLog[] = [];
  const nextProducts = products.map((prod) => {
    const sold = items.find((c) => c.productId === prod.id);
    if (!sold) return prod;

    const prevTotal = prod.stockSala + prod.stockBodega;
    let newSala = prod.stockSala - sold.quantity;
    let newBodega = prod.stockBodega;
    if (newSala < 0) {
      newBodega = Math.max(0, newBodega + newSala);
      newSala = 0;
    }
    const cleanSala = Math.max(0, Number(newSala.toFixed(2)));
    const cleanBodega = Math.max(0, Number(newBodega.toFixed(2)));
    const newTotal = cleanSala + cleanBodega;

    const crossed = newTotal <= prod.minStock && (prevTotal > prod.minStock || newTotal === 0);
    if (crossed) {
      const alreadyRecent = prevEmailLogs.some(
        (m) => m.sku === prod.sku && m.trigger === triggerSource
      );
      if (!alreadyRecent) {
        newEmails.push({
          id: 'mail-' + Date.now() + '-' + prod.sku + '-' + Math.random().toString(36).slice(2, 5),
          timestamp: `Hoy, ${formatShortTimeNow()}`,
          recipients: [
            'bodega.providencia@supermercadosandina.cl',
            'compras@supermercadosandina.cl',
          ],
          subject:
            newTotal === 0
              ? `[ALERTA QUIEBRE TOTAL] ${prod.name} sin stock en Sucursal #104`
              : `[ALERTA STOCK MÍNIMO] ${prod.name} bajo umbral (${Math.round(newTotal)} / ${prod.minStock} ${prod.unitLabel})`,
          sku: prod.sku,
          productName: prod.name,
          currentStock: Math.round(newTotal),
          minStock: prod.minStock,
          trigger: triggerSource,
          simulated: true,
        });
      }
    }

    const newBuffer =
      newTotal <= 0 ? 0 : Math.min(prod.ecomBuffer, Math.max(0, Math.floor(newTotal * 0.25)));

    return {
      ...prod,
      stockSala: cleanSala,
      stockBodega: cleanBodega,
      ecomBuffer: newBuffer,
      ecomNotes: newTotal <= 0 ? 'Pausado en Apps' : prod.ecomNotes,
      alertDate: newTotal <= prod.minStock ? `Hoy, ${formatShortTimeNow()}` : prod.alertDate,
      alertSource: newTotal <= prod.minStock ? triggerSource : prod.alertSource,
    };
  });

  return { nextProducts, newEmails };
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem('andina_auth') === 'true';
  });
  const [userEmail, setUserEmail] = useState<string>(() => {
    return localStorage.getItem('andina_email') || 'carolina.soto@supermercadosandina.cl';
  });
  const [activeScreen, setActiveScreen] = useState<ScreenId>(() => {
    const saved = localStorage.getItem('andina_screen') as ScreenId | null;
    return saved && ['dashboard', 'pos', 'inventory', 'alerts', 'sync'].includes(saved)
      ? saved
      : 'dashboard';
  });
  const [selectedBranchId, setSelectedBranchId] = useState<string>(() => {
    return localStorage.getItem('andina_branch') || '104';
  });

  const [browserOnline, setBrowserOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [simulatedOffline, setSimulatedOffline] = useState<boolean>(() => {
    return localStorage.getItem('andina_sim_offline') === 'true';
  });
  const isOffline = !browserOnline || simulatedOffline;

  const [autoSyncCountdown, setAutoSyncCountdown] = useState<number | null>(null);
  const [autoSyncArmed, setAutoSyncArmed] = useState<boolean>(false);
  const [lastSyncLabel, setLastSyncLabel] = useState<string>('hace 1m');

  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('andina_cart');
      return saved ? (JSON.parse(saved) as CartItem[]) : INITIAL_CART;
    } catch {
      return INITIAL_CART;
    }
  });
  const [heldCart, setHeldCart] = useState<CartItem[] | null>(null);
  const [transactions, setTransactions] = useState<SaleTransaction[]>(INITIAL_TRANSACTIONS);
  const [pendingSyncs, setPendingSyncs] = useState<PendingSyncRecord[]>(INITIAL_PENDING_SYNCS);
  const [syncedHistory, setSyncedHistory] = useState<SyncedSaleRecord[]>(INITIAL_SYNCED_HISTORY);
  const [lastReceipt, setLastReceipt] = useState<ReceiptData>(INITIAL_RECEIPT);
  const [otiItems, setOtiItems] = useState<OtiLineItem[]>(INITIAL_OTI_ITEMS);
  const [dispatches, setDispatches] = useState<DispatchRecord[]>(INITIAL_DISPATCHES);
  const [emailLogs, setEmailLogs] = useState<EmailNotificationLog[]>(INITIAL_EMAIL_LOGS);
  const [dailySalesTotal, setDailySalesTotal] = useState<number>(18450290);
  const [dailyTxCount, setDailyTxCount] = useState<number>(1240);
  const [nextFolioSeq, setNextFolioSeq] = useState<number>(89205);
  const [nextLocalSeq, setNextLocalSeq] = useState<number>(() => {
    const saved = Number(localStorage.getItem('andina_next_local_seq'));
    return Number.isFinite(saved) && saved >= 1031 ? saved : 1031;
  });
  const [processedKeys, setProcessedKeys] = useState<string[]>([
    'IDEMP-INIT-89198',
    'IDEMP-INIT-89199',
    'IDEMP-INIT-89200',
    'IDEMP-INIT-89201',
    'IDEMP-INIT-89202',
  ]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const broadcastRef = useRef<BroadcastChannel | null>(null);
  const prevOfflineRef = useRef<boolean>(isOffline);
  const isSyncingRef = useRef<boolean>(false);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (title: string, description?: string, variant: ToastMessage['variant'] = 'info') => {
      const id = 'toast-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
      setToasts((prev) => [...prev.slice(-3), { id, title, description, variant }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    []
  );

  // Persist lightweight UI state
  useEffect(() => {
    localStorage.setItem('andina_screen', activeScreen);
  }, [activeScreen]);

  useEffect(() => {
    localStorage.setItem('andina_branch', selectedBranchId);
  }, [selectedBranchId]);

  useEffect(() => {
    localStorage.setItem('andina_sim_offline', String(simulatedOffline));
  }, [simulatedOffline]);

  useEffect(() => {
    try {
      localStorage.setItem('andina_cart', JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart]);

  useEffect(() => {
    localStorage.setItem('andina_next_local_seq', String(nextLocalSeq));
  }, [nextLocalSeq]);

  const applyServerSnapshot = useCallback(
    (snap: DatabaseSnapshot, unSyncedPending: PendingSyncRecord[]) => {
      let mergedProducts = snap.products;
      let mergedTransactions = [...snap.transactions];
      let mergedEmails = [...snap.emailLogs];
      let mergedDailyTotal = snap.dailySalesTotal;
      let mergedDailyCount = snap.dailyTxCount;

      const serverKeys = new Set(snap.processedIdempotencyKeys || []);
      for (const pend of unSyncedPending) {
        if (!serverKeys.has(pend.idempotencyKey)) {
          if (pend.items && pend.items.length > 0) {
            const res = applyItemsDeductionLocally(
              mergedProducts,
              pend.items,
              `Venta Offline ${pend.localFolio}`,
              mergedEmails
            );
            mergedProducts = res.nextProducts;
            if (res.newEmails.length > 0) {
              mergedEmails = [...res.newEmails, ...mergedEmails].slice(0, 30);
            }
          }
          const hasTx = mergedTransactions.some(
            (t) => t.idempotencyKey === pend.idempotencyKey || t.folio === pend.localFolio
          );
          if (!hasTx) {
            mergedTransactions.unshift({
              id: 'tx-idb-' + pend.id,
              idempotencyKey: pend.idempotencyKey,
              folio: pend.localFolio,
              docType: 'Factura 33 (SII Local)',
              time: pend.time.replace(' hrs', ':00'),
              register: pend.register,
              cashier: pend.cashier,
              paymentMethod: pend.paymentMethod || 'Transbank Débito',
              totalClp: pend.totalClp,
              syncStatus: 'Pendiente Local',
              itemsCount: pend.itemsCount,
            });
            mergedDailyTotal += pend.totalClp;
            mergedDailyCount += 1;
          }
        }
      }

      setProducts(mergedProducts);
      setTransactions(mergedTransactions);
      setSyncedHistory(snap.syncedHistory);
      setOtiItems(snap.otiItems);
      setDispatches(snap.dispatches);
      setEmailLogs(mergedEmails);
      setDailySalesTotal(mergedDailyTotal);
      setDailyTxCount(mergedDailyCount);
      setNextFolioSeq(snap.nextFolioSeq);
      setProcessedKeys(snap.processedIdempotencyKeys || []);
    },
    []
  );

  // Build snapshot helper for IndexedDB caching
  const persistSnapshotToIdb = useCallback(
    (override?: Partial<DatabaseSnapshot>) => {
      const snap: DatabaseSnapshot = {
        products: override?.products ?? products,
        transactions: override?.transactions ?? transactions,
        syncedHistory: override?.syncedHistory ?? syncedHistory,
        otiItems: override?.otiItems ?? otiItems,
        dispatches: override?.dispatches ?? dispatches,
        emailLogs: override?.emailLogs ?? emailLogs,
        dailySalesTotal: override?.dailySalesTotal ?? dailySalesTotal,
        dailyTxCount: override?.dailyTxCount ?? dailyTxCount,
        nextFolioSeq: override?.nextFolioSeq ?? nextFolioSeq,
        processedIdempotencyKeys: override?.processedIdempotencyKeys ?? processedKeys,
      };
      void idbSaveSnapshot(snap);
    },
    [
      products,
      transactions,
      syncedHistory,
      otiItems,
      dispatches,
      emailLogs,
      dailySalesTotal,
      dailyTxCount,
      nextFolioSeq,
      processedKeys,
    ]
  );

  // Initial hydration: IndexedDB first (works offline immediately), then Express /api/state if online
  useEffect(() => {
    let active = true;
    async function hydrate() {
      const [idbPending, idbSnap, idbReceipt] = await Promise.all([
        idbGetPendingSales(),
        idbGetSnapshot(),
        idbGetLastReceipt(),
      ]);

      if (!active) return;

      const resolvedPending =
        idbPending !== null ? idbPending : INITIAL_PENDING_SYNCS;
      if (idbPending === null) {
        void idbSavePendingSales(INITIAL_PENDING_SYNCS);
      }
      setPendingSyncs(resolvedPending);

      if (idbReceipt) {
        setLastReceipt(idbReceipt);
      }

      if (idbSnap) {
        applyServerSnapshot(idbSnap, resolvedPending);
      }

      // If browser is online and simulator not active, fetch latest server state
      if (typeof navigator !== 'undefined' && navigator.onLine && !simulatedOffline) {
        try {
          const resp = await fetch('/api/state');
          if (resp.ok && active) {
            const serverState = (await resp.json()) as DatabaseSnapshot;
            const serverKeys = new Set(serverState.processedIdempotencyKeys || []);
            const stillPending = resolvedPending.filter(
              (p) => !serverKeys.has(p.idempotencyKey)
            );
            if (stillPending.length !== resolvedPending.length) {
              const removedIds = resolvedPending
                .filter((p) => serverKeys.has(p.idempotencyKey))
                .map((p) => p.id);
              await idbDeletePendingSales(removedIds);
            }
            setPendingSyncs(stillPending);
            applyServerSnapshot(serverState, stillPending);
            void idbSaveSnapshot(serverState);
            if (stillPending.some((p) => p.items && p.items.length > 0)) {
              setAutoSyncArmed(true);
            }
          }
        } catch {
          // Backend unreachable — rely on IndexedDB snapshot seamlessly
        }
      }
    }
    void hydrate();
    return () => {
      active = false;
    };
  }, [applyServerSnapshot, simulatedOffline]);

  // Real browser connectivity listeners (online / offline)
  useEffect(() => {
    const handleOnline = () => {
      setBrowserOnline(true);
      showToast(
        'Red del navegador detectada',
        simulatedOffline
          ? 'El navegador recuperó red, pero el simulador Offline sigue activo.'
          : 'Conectividad real restablecida.',
        'info'
      );
    };
    const handleOffline = () => {
      setBrowserOnline(false);
      showToast(
        'Pérdida real de red detectada',
        'El navegador pasó a modo offline. Las ventas se almacenarán en IndexedDB.',
        'warning'
      );
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [simulatedOffline, showToast]);

  // Multi-tab real-time sync (< 2s across screens/tabs)
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const channel = new BroadcastChannel('andina-realtime-sync');
    broadcastRef.current = channel;
    channel.onmessage = (event) => {
      if (event.data?.type === 'STATE_UPDATED') {
        void (async () => {
          const idbPending = (await idbGetPendingSales()) ?? [];
          setPendingSyncs(idbPending);
          if (event.data.snapshot) {
            applyServerSnapshot(event.data.snapshot as DatabaseSnapshot, idbPending);
          }
        })();
      }
    };
    return () => {
      channel.close();
      broadcastRef.current = null;
    };
  }, [applyServerSnapshot]);

  const broadcastUpdate = useCallback((snapshot?: DatabaseSnapshot) => {
    try {
      broadcastRef.current?.postMessage({ type: 'STATE_UPDATED', snapshot });
    } catch {
      // ignore
    }
  }, []);

  const syncAllPending = useCallback(
    async (isAuto = false) => {
      if (isSyncingRef.current) return;
      if (isOffline) {
        if (!isAuto) {
          showToast(
            'Contingencia Offline Activa',
            'Restablece la conexión antes de ejecutar la sincronización con Central/SII.',
            'error'
          );
        }
        return;
      }
      if (pendingSyncs.length === 0) {
        if (!isAuto) {
          showToast('Cola vacía', 'Todas las transacciones ya están sincronizadas con el SII.', 'info');
        }
        return;
      }

      isSyncingRef.current = true;
      setAutoSyncCountdown(null);
      setAutoSyncArmed(false);
      const batch = [...pendingSyncs];
      setPendingSyncs((prev) => prev.map((p) => ({ ...p, status: 'Sincronizando...' })));

      try {
        const resp = await fetch('/api/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ branchId: selectedBranchId, records: batch }),
        });
        if (!resp.ok) throw new Error('Error en servidor de sincronización');
        const data = (await resp.json()) as {
          syncedIds: string[];
          newlyProcessed: number;
          duplicatesSkipped: number;
          state: DatabaseSnapshot;
        };

        await idbDeletePendingSales(data.syncedIds);
        setPendingSyncs((prev) => prev.filter((p) => !data.syncedIds.includes(p.id)));
        applyServerSnapshot(data.state, []);
        void idbSaveSnapshot(data.state);
        broadcastUpdate(data.state);
        setLastSyncLabel('ahora');

        showToast(
          isAuto
            ? `Auto-sincronización completada (${data.newlyProcessed})`
            : `¡${data.newlyProcessed} ${data.newlyProcessed === 1 ? 'boleta sincronizada' : 'boletas sincronizadas'}!`,
          data.duplicatesSkipped > 0
            ? `${data.duplicatesSkipped} duplicado(s) evitado(s) por llave de idempotencia.`
            : 'Timbraje SII e inventario central conciliados sin duplicados.',
          'success'
        );
      } catch {
        // Restore pending status in IndexedDB if network flaked mid-flight
        const restored = batch.map((b) => ({
          ...b,
          status: 'Pendiente - Guardado en IndexedDB' as const,
          attempts: b.attempts + 1,
        }));
        setPendingSyncs(restored);
        void idbSavePendingSales(restored);
        showToast(
          'Error al sincronizar',
          'Las transacciones permanecen protegidas en IndexedDB para reintento automático.',
          'error'
        );
      } finally {
        isSyncingRef.current = false;
      }
    },
    [applyServerSnapshot, broadcastUpdate, isOffline, pendingSyncs, selectedBranchId, showToast]
  );

  // Detect transition from offline -> online to arm 10-second stable auto-sync
  useEffect(() => {
    const wasOffline = prevOfflineRef.current;
    prevOfflineRef.current = isOffline;

    if (isOffline) {
      setAutoSyncCountdown(null);
      if (pendingSyncs.length > 0) {
        setAutoSyncArmed(true);
      }
    } else if (wasOffline && pendingSyncs.length > 0) {
      setAutoSyncArmed(true);
      setAutoSyncCountdown(10);
      showToast(
        'Conexión estable detectada',
        `Auto-sincronización programada en 10 segundos (${pendingSyncs.length} pendiente(s) en IndexedDB).`,
        'info'
      );
    }
  }, [isOffline, pendingSyncs.length, showToast]);

  // Trigger countdown if armed & online with pending syncs
  useEffect(() => {
    if (!isOffline && autoSyncArmed && pendingSyncs.length > 0 && autoSyncCountdown === null) {
      setAutoSyncCountdown(10);
    }
    if (isOffline || pendingSyncs.length === 0) {
      if (autoSyncCountdown !== null) setAutoSyncCountdown(null);
    }
  }, [isOffline, autoSyncArmed, pendingSyncs.length, autoSyncCountdown]);

  // 10-second stable connection countdown ticker
  useEffect(() => {
    if (autoSyncCountdown === null || isOffline || pendingSyncs.length === 0) return;

    if (autoSyncCountdown <= 0) {
      void syncAllPending(true);
      return;
    }

    const timer = window.setTimeout(() => {
      setAutoSyncCountdown((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [autoSyncCountdown, isOffline, pendingSyncs.length, syncAllPending]);

  const login = useCallback(
    (email: string, branchId: string) => {
      setUserEmail(email);
      setSelectedBranchId(branchId);
      setIsAuthenticated(true);
      localStorage.setItem('andina_auth', 'true');
      localStorage.setItem('andina_email', email);
      setActiveScreen('dashboard');
      const branch = BRANCHES.find((b) => b.id === branchId);
      showToast('Sesión iniciada', `Conectado a ${branch?.shortName || 'Sucursal #104'}`, 'success');
    },
    [showToast]
  );

  const logout = useCallback(() => {
    setIsAuthenticated(false);
    localStorage.removeItem('andina_auth');
    showToast('Sesión cerrada', 'Estación de trabajo POS #04 liberada.', 'info');
  }, [showToast]);

  const setIsOffline = useCallback(
    (offline: boolean) => {
      setSimulatedOffline(offline);
      if (offline) {
        setAutoSyncCountdown(null);
        showToast(
          'Pérdida de Conexión Simulada',
          'Modo Offline activo: las ventas se guardan de forma persistente en IndexedDB.',
          'warning'
        );
      } else if (!browserOnline) {
        showToast(
          'Simulador desactivado, sin red real',
          'El navegador sigue reportando Offline.',
          'warning'
        );
      } else {
        setLastSyncLabel('ahora');
        showToast('Conexión Restablecida', 'Enlace con Central Andina y SII operativo.', 'success');
      }
    },
    [browserOnline, showToast]
  );

  const addToCart = useCallback(
    (product: Product, qty?: number, options?: StockOverrideOptions): StockActionResult => {
      const totalStock = Number((product.stockSala + product.stockBodega).toFixed(3));
      const addAmount = qty ?? (product.isWeighable ? 1.0 : 1);
      const existing = cart.find((item) => item.productId === product.id);
      const requestedTotal = Number(((existing?.quantity ?? 0) + addAmount).toFixed(3));

      if ((totalStock <= 0 || requestedTotal > totalStock) && !options?.supervisorOverride) {
        return {
          ok: false,
          reason: totalStock <= 0 ? 'out_of_stock' : 'insufficient_stock',
          available: totalStock,
          requested: requestedTotal,
        };
      }

      setCart((prev) => {
        const cur = prev.find((item) => item.productId === product.id);
        if (cur) {
          return prev.map((item) =>
            item.productId === product.id
              ? {
                  ...item,
                  quantity: Number((cur.quantity + addAmount).toFixed(3)),
                  supervisorAuthorized:
                    options?.supervisorOverride || item.supervisorAuthorized,
                  authorizedBy: options?.authorizedBy || item.authorizedBy,
                  overrideReason: options?.overrideReason || item.overrideReason,
                }
              : item
          );
        }
        return [
          ...prev,
          {
            productId: product.id,
            sku: product.sku,
            name: product.name,
            priceClp: product.priceClp,
            quantity: addAmount,
            isWeighable: product.isWeighable,
            plu: product.plu,
            supervisorAuthorized: options?.supervisorOverride,
            authorizedBy: options?.authorizedBy,
            overrideReason: options?.overrideReason,
          },
        ];
      });

      showToast(
        options?.supervisorOverride ? 'Autorización de supervisor registrada' : 'Producto agregado',
        options?.overrideReason
          ? `${product.name} (${addAmount} ${product.unitLabel}) · Motivo: ${options.overrideReason}`
          : `${product.name} (${addAmount} ${product.unitLabel})`,
        options?.supervisorOverride ? 'warning' : 'success'
      );
      return { ok: true, available: totalStock, requested: requestedTotal };
    },
    [cart, showToast]
  );

  const updateCartQty = useCallback(
    (productId: string, newQty: number, options?: StockOverrideOptions): StockActionResult => {
      if (newQty <= 0) {
        setCart((prev) => prev.filter((item) => item.productId !== productId));
        return { ok: true, available: 999, requested: 0 };
      }
      const product = products.find((p) => p.id === productId);
      const maxStock = product ? Number((product.stockSala + product.stockBodega).toFixed(3)) : 999;
      const cleanQty = Number(newQty.toFixed(3));

      if (cleanQty > maxStock && !options?.supervisorOverride) {
        return {
          ok: false,
          reason: maxStock <= 0 ? 'out_of_stock' : 'insufficient_stock',
          available: maxStock,
          requested: cleanQty,
        };
      }

      setCart((prev) =>
        prev.map((item) =>
          item.productId === productId
            ? {
                ...item,
                quantity: cleanQty,
                supervisorAuthorized:
                  options?.supervisorOverride || item.supervisorAuthorized,
                authorizedBy: options?.authorizedBy || item.authorizedBy,
                overrideReason: options?.overrideReason || item.overrideReason,
              }
            : item
        )
      );
      return { ok: true, available: maxStock, requested: cleanQty };
    },
    [products]
  );

  const removeCartItem = useCallback((productId: string) => {
    setCart((prev) => prev.filter((item) => item.productId !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    showToast('Ticket anulado', 'El carrito activo ha sido limpiado.', 'info');
  }, [showToast]);

  const holdCart = useCallback(() => {
    if (cart.length === 0) {
      showToast('Carrito vacío', 'No hay ítems para retener.', 'warning');
      return;
    }
    setHeldCart(cart);
    setCart([]);
    showToast('Carrito retenido (F6)', `${cart.length} líneas guardadas temporalmente.`, 'info');
  }, [cart, showToast]);

  const restoreHeldCart = useCallback(() => {
    if (!heldCart) return;
    setCart(heldCart);
    setHeldCart(null);
    showToast('Carrito restaurado', 'Se recuperó el ticket retenido.', 'success');
  }, [heldCart, showToast]);

  const checkoutSale = useCallback(
    (paymentMethod: PaymentMethod): ReceiptData | null => {
      if (cart.length === 0) {
        showToast('Carrito vacío', 'Agrega al menos un producto para emitir el comprobante.', 'warning');
        return null;
      }

      const rawTotal = cart.reduce((acc, item) => acc + Math.round(item.priceClp * item.quantity), 0);
      const rounding =
        paymentMethod === 'Efectivo'
          ? computeLey20956Rounding(rawTotal)
          : { roundedTotal: rawTotal, diff: 0 };
      const { neto, iva, total } = computeTaxBreakdown(rounding.roundedTotal);

      const idempotencyKey = `IDEMP-${selectedBranchId}-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 7)}`;
      const currentFolio = `${selectedBranchId}-${nextFolioSeq}`;
      const currentLocalFolio = `#LOC-04-${nextLocalSeq}`;
      const timeFull = formatTimeNow();
      const timeShort = formatShortTimeNow();
      const authCode = `AUT-${Math.floor(100000 + Math.random() * 900000)}-CL`;
      const opNum = `#${Math.floor(884000 + Math.random() * 999)}`;
      const authorizedItem = cart.find((c) => c.authorizedBy);
      const authorizedBy = authorizedItem?.authorizedBy;
      const overrideReason = authorizedItem?.overrideReason;
      const itemsSnapshot = [...cart];

      // Optimistic local stock deduction (< 2s across all UI views)
      const triggerLabel = isOffline
        ? `Venta Offline ${currentLocalFolio}`
        : `Venta POS #${currentFolio}`;
      const { nextProducts, newEmails } = applyItemsDeductionLocally(
        products,
        itemsSnapshot,
        triggerLabel,
        emailLogs
      );
      const nextEmailsList =
        newEmails.length > 0 ? [...newEmails, ...emailLogs].slice(0, 30) : emailLogs;

      setProducts(nextProducts);
      if (newEmails.length > 0) {
        setEmailLogs(nextEmailsList);
        showToast(
          'Alerta automática de stock mínimo',
          `Correo simulado enviado a bodega por ${newEmails.map((m) => m.productName).join(', ')}.`,
          'warning'
        );
      }

      const receipt: ReceiptData = {
        folio: isOffline ? currentLocalFolio.replace('#', '') : currentFolio,
        time: `${timeFull} hrs`,
        paymentMethod,
        cardLabel:
          paymentMethod === 'Transbank Débito'
            ? 'BancoEstado · CuentaRUT ****9412'
            : paymentMethod === 'Crédito Cuotas'
              ? 'Visa Santander · 3 Cuotas Sin Interés'
              : 'Pago en Efectivo · Caja #04',
        opNumber: opNum,
        subtotalNeto: neto,
        ivaClp: iva,
        roundingClp: rounding.diff,
        totalClp: total,
        items: itemsSnapshot,
        isContingency: isOffline,
        authorizedBy,
        overrideReason,
      };

      setLastReceipt(receipt);
      void idbSaveLastReceipt(receipt);

      const newDailyTotal = dailySalesTotal + total;
      const newDailyCount = dailyTxCount + 1;
      setDailySalesTotal(newDailyTotal);
      setDailyTxCount(newDailyCount);

      const newTx: SaleTransaction = {
        id: 'tx-' + Date.now(),
        idempotencyKey,
        folio: isOffline ? currentLocalFolio : `#${currentFolio}`,
        docType: isOffline ? 'Factura 33 (SII Local)' : 'Boleta Electrónica',
        time: timeFull,
        register: 'Caja 04',
        cashier: 'F. Morales',
        paymentMethod,
        totalClp: total,
        syncStatus: isOffline ? 'Pendiente Local' : 'Sincronizada (SII)',
        itemsCount: itemsSnapshot.length,
        authCode: isOffline ? undefined : authCode,
        authorizedBy,
        overrideReason,
      };
      const nextTransactions = [newTx, ...transactions];
      setTransactions(nextTransactions);
      setCart([]);

      if (isOffline) {
        const pending: PendingSyncRecord = {
          id: 'loc-' + nextLocalSeq + '-' + Date.now(),
          idempotencyKey,
          localFolio: currentLocalFolio,
          hash: Math.random().toString(16).slice(2, 8) + '...',
          time: timeShort,
          dayLabel: 'Hoy',
          register: 'Caja 04',
          cashier: 'F. Morales',
          paymentMethod,
          totalClp: total,
          itemsCount: itemsSnapshot.length,
          items: itemsSnapshot,
          status: 'Pendiente - Guardado en IndexedDB',
          attempts: 0,
          stockDeductedLocally: true,
          createdAt: Date.now(),
        };
        const nextPending = [pending, ...pendingSyncs];
        setPendingSyncs(nextPending);
        setNextLocalSeq((n) => n + 1);
        setAutoSyncArmed(true);

        void idbAddPendingSale(pending);
        persistSnapshotToIdb({
          products: nextProducts,
          transactions: nextTransactions,
          emailLogs: nextEmailsList,
          dailySalesTotal: newDailyTotal,
          dailyTxCount: newDailyCount,
        });
        broadcastUpdate();

        showToast(
          'Venta persistida en IndexedDB',
          `${currentLocalFolio} por ${formatClp(total)} CLP en cola offline (sobrevive recarga).`,
          'warning'
        );
      } else {
        setNextFolioSeq((n) => n + 1);
        setLastSyncLabel('ahora');
        showToast(
          `Boleta #${currentFolio} emitida`,
          `Timbre SII aprobado · Total ${formatClp(total)} CLP`,
          'success'
        );

        // Persist online sale to Express backend asynchronously
        void (async () => {
          try {
            const resp = await fetch('/api/sales', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                idempotencyKey,
                branchId: selectedBranchId,
                paymentMethod,
                totalClp: total,
                items: itemsSnapshot,
                authorizedBy,
              }),
            });
            if (resp.ok) {
              const data = (await resp.json()) as {
                folio: string;
                authCode: string;
                state: DatabaseSnapshot;
              };
              const updatedReceipt: ReceiptData = {
                ...receipt,
                folio: data.folio,
              };
              setLastReceipt(updatedReceipt);
              void idbSaveLastReceipt(updatedReceipt);
              applyServerSnapshot(data.state, pendingSyncs);
              void idbSaveSnapshot(data.state);
              broadcastUpdate(data.state);
            }
          } catch {
            // If backend is momentarily down, keep optimistic state in IndexedDB
            persistSnapshotToIdb({
              products: nextProducts,
              transactions: nextTransactions,
              emailLogs: nextEmailsList,
              dailySalesTotal: newDailyTotal,
              dailyTxCount: newDailyCount,
            });
          }
        })();
      }

      return receipt;
    },
    [
      applyServerSnapshot,
      broadcastUpdate,
      cart,
      dailySalesTotal,
      dailyTxCount,
      emailLogs,
      isOffline,
      nextFolioSeq,
      nextLocalSeq,
      pendingSyncs,
      persistSnapshotToIdb,
      products,
      selectedBranchId,
      showToast,
      transactions,
    ]
  );

  const syncSinglePending = useCallback(
    async (id: string) => {
      if (isOffline) {
        showToast(
          'Sin conexión a Central',
          'Restablece la conexión antes de sincronizar con el SII.',
          'error'
        );
        return;
      }
      const target = pendingSyncs.find((p) => p.id === id);
      if (!target) return;

      setPendingSyncs((prev) =>
        prev.map((p) => (p.id === id ? { ...p, status: 'Sincronizando...' } : p))
      );

      try {
        const resp = await fetch('/api/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ branchId: selectedBranchId, records: [target] }),
        });
        if (!resp.ok) throw new Error('Sync error');
        const data = (await resp.json()) as {
          syncedIds: string[];
          duplicatesSkipped: number;
          state: DatabaseSnapshot;
        };

        await idbDeletePendingSales(data.syncedIds);
        const remaining = pendingSyncs.filter((p) => !data.syncedIds.includes(p.id));
        setPendingSyncs(remaining);
        applyServerSnapshot(data.state, remaining);
        void idbSaveSnapshot(data.state);
        broadcastUpdate(data.state);
        setLastSyncLabel('ahora');
        showToast(
          'Transacción sincronizada',
          data.duplicatesSkipped > 0
            ? `${target.localFolio} ya estaba registrada (duplicado evitado).`
            : `${target.localFolio} conciliada con Central sin doble descuento.`,
          'success'
        );
      } catch {
        setPendingSyncs((prev) =>
          prev.map((p) =>
            p.id === id
              ? { ...p, status: 'Pendiente - Guardado en IndexedDB', attempts: p.attempts + 1 }
              : p
          )
        );
        showToast('Reintento fallido', 'El registro permanece seguro en IndexedDB.', 'error');
      }
    },
    [applyServerSnapshot, broadcastUpdate, isOffline, pendingSyncs, selectedBranchId, showToast]
  );

  const updateProduct = useCallback(
    async (productId: string, patch: Partial<Product>) => {
      const nextProducts = products.map((p) => (p.id === productId ? { ...p, ...patch } : p));
      setProducts(nextProducts);
      persistSnapshotToIdb({ products: nextProducts });
      showToast('SKU actualizado', 'Parámetros guardados en catálogo central.', 'success');

      if (!isOffline) {
        try {
          const resp = await fetch(`/api/products/${productId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(patch),
          });
          if (resp.ok) {
            const data = (await resp.json()) as { state: DatabaseSnapshot };
            applyServerSnapshot(data.state, pendingSyncs);
            void idbSaveSnapshot(data.state);
            broadcastUpdate(data.state);
          }
        } catch {
          // keep local update
        }
      }
    },
    [applyServerSnapshot, broadcastUpdate, isOffline, pendingSyncs, persistSnapshotToIdb, products, showToast]
  );

  const receiveTruckStock = useCallback(
    async (entries: { productId: string; qty: number }[], guideNumber: string) => {
      const valid = entries.filter((e) => e.qty > 0);
      if (valid.length === 0) return;

      const nextProducts = products.map((p) => {
        const match = valid.find((e) => e.productId === p.id);
        if (!match) return p;
        const newBodega = p.stockBodega + match.qty;
        const newSala = p.stockSala === 0 ? Math.min(match.qty, p.minStock) : p.stockSala;
        const adjustedBodega = p.stockSala === 0 ? Math.max(0, newBodega - newSala) : newBodega;
        return {
          ...p,
          stockSala: newSala,
          stockBodega: adjustedBodega,
          ecomBuffer: Math.max(p.ecomBuffer, 5),
          ecomNotes: 'Online + App',
        };
      });

      setProducts(nextProducts);
      persistSnapshotToIdb({ products: nextProducts });
      showToast(
        `Recepción Guía ${guideNumber} registrada`,
        `Se ingresaron ${valid.reduce((s, e) => s + e.qty, 0)} unidades al stock de sucursal.`,
        'success'
      );

      if (!isOffline) {
        try {
          const resp = await fetch('/api/inventory/receive', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ entries: valid, guideNumber }),
          });
          if (resp.ok) {
            const data = (await resp.json()) as { state: DatabaseSnapshot };
            applyServerSnapshot(data.state, pendingSyncs);
            void idbSaveSnapshot(data.state);
            broadcastUpdate(data.state);
          }
        } catch {
          // ignore
        }
      }
    },
    [applyServerSnapshot, broadcastUpdate, isOffline, pendingSyncs, persistSnapshotToIdb, products, showToast]
  );

  const addOrUpdateOtiItem = useCallback(
    (product: Product, qty: number) => {
      const total = product.stockSala + product.stockBodega;
      const priority: OtiLineItem['priority'] =
        total === 0
          ? 'Quiebre Activo'
          : total < product.minStock * 0.4
            ? 'Prioridad Alta'
            : 'Rotación Media';
      setOtiItems((prev) => {
        const exists = prev.find((i) => i.productId === product.id);
        if (exists) {
          return prev.map((i) => (i.productId === product.id ? { ...i, qty } : i));
        }
        return [
          ...prev,
          { productId: product.id, sku: product.sku, name: product.name, qty, priority },
        ];
      });
      showToast('Agregado a orden #OTI-2024-8812', `${product.name}: ${qty} unidades.`, 'success');
    },
    [showToast]
  );

  const updateOtiItemQty = useCallback((productId: string, qty: number) => {
    setOtiItems((prev) =>
      prev.map((item) => (item.productId === productId ? { ...item, qty: Math.max(1, qty) } : item))
    );
  }, []);

  const removeOtiItem = useCallback((productId: string) => {
    setOtiItems((prev) => prev.filter((item) => item.productId !== productId));
  }, []);

  const submitOtiOrder = useCallback(async () => {
    const totalUnits = otiItems.reduce((sum, i) => sum + i.qty, 0);
    let otiCode = `OTI-2024-${Math.floor(8813 + Math.random() * 90)}`;
    if (!isOffline) {
      try {
        const resp = await fetch('/api/oti', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ items: otiItems }),
        });
        if (resp.ok) {
          const data = (await resp.json()) as { otiCode: string; state: DatabaseSnapshot };
          otiCode = data.otiCode;
          applyServerSnapshot(data.state, pendingSyncs);
          void idbSaveSnapshot(data.state);
          broadcastUpdate(data.state);
        }
      } catch {
        // fallback local
      }
    } else {
      setDispatches((prev) => [
        {
          id: 'disp-' + Date.now(),
          truckCode: `Camión Programado #TR-${Math.floor(890 + Math.random() * 90)}`,
          driver: 'Carlos Fuenzalida',
          eta: '18:45 hrs',
          bultos: Math.max(12, Math.round(totalUnits / 10)),
          route: 'En preparación CD Lo Boza (Nave 4)',
          otiRef: otiCode,
        },
        ...prev,
      ]);
    }
    showToast(
      `Orden ${otiCode} enviada a CD Lo Boza`,
      `${otiItems.length} SKUs (${totalUnits} unidades) reservados para despacho (Simulado).`,
      'success'
    );
    return otiCode;
  }, [applyServerSnapshot, broadcastUpdate, isOffline, otiItems, pendingSyncs, showToast]);

  const simulateEmailAlert = useCallback(
    async (product: Product, trigger = 'Envío manual de supervisor') => {
      const currentStock = Math.round(product.stockSala + product.stockBodega);
      const localEntry: EmailNotificationLog = {
        id: 'mail-' + Date.now(),
        timestamp: `Hoy, ${formatShortTimeNow()}`,
        recipients: [
          'bodega.providencia@supermercadosandina.cl',
          'compras@supermercadosandina.cl',
        ],
        subject: `[ALERTA REPOSICIÓN SIMULADA] ${product.name} (${currentStock} / ${product.minStock} ${product.unitLabel})`,
        sku: product.sku,
        productName: product.name,
        currentStock,
        minStock: product.minStock,
        trigger,
        simulated: true,
      };
      setEmailLogs((prev) => [localEntry, ...prev].slice(0, 30));

      if (!isOffline) {
        try {
          const resp = await fetch('/api/emails/simulate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              sku: product.sku,
              productName: product.name,
              currentStock,
              minStock: product.minStock,
              trigger,
            }),
          });
          if (resp.ok) {
            const data = (await resp.json()) as { state: DatabaseSnapshot };
            applyServerSnapshot(data.state, pendingSyncs);
            void idbSaveSnapshot(data.state);
          }
        } catch {
          // ignore
        }
      }

      showToast(
        'Notificación por correo simulada',
        `Aviso generado para ${product.name} (${currentStock}/${product.minStock} ${product.unitLabel}).`,
        'info'
      );
    },
    [applyServerSnapshot, isOffline, pendingSyncs, showToast]
  );

  const resetDemoData = useCallback(async () => {
    setSimulatedOffline(false);
    setAutoSyncCountdown(null);
    setAutoSyncArmed(false);
    localStorage.removeItem('andina_sim_offline');
    localStorage.setItem('andina_next_local_seq', '1031');
    setNextLocalSeq(1031);
    setCart(INITIAL_CART);
    setLastReceipt(INITIAL_RECEIPT);
    void idbSaveLastReceipt(INITIAL_RECEIPT);
    await idbSavePendingSales(INITIAL_PENDING_SYNCS);
    setPendingSyncs(INITIAL_PENDING_SYNCS);

    try {
      const resp = await fetch('/api/reset', { method: 'POST' });
      if (resp.ok) {
        const data = (await resp.json()) as { state: DatabaseSnapshot };
        applyServerSnapshot(data.state, INITIAL_PENDING_SYNCS);
        void idbSaveSnapshot(data.state);
        broadcastUpdate(data.state);
      }
    } catch {
      // ignore if offline
    }
    showToast(
      'Datos de demostración reiniciados',
      'Catálogo, inventario, cola IndexedDB y ventas restaurados al estado inicial.',
      'success'
    );
  }, [applyServerSnapshot, broadcastUpdate, showToast]);

  const value = useMemo<StoreContextValue>(
    () => ({
      isAuthenticated,
      userEmail,
      userName: 'Carolina Soto',
      userRole: 'Supervisora de Tienda',
      activeScreen,
      selectedBranchId,
      browserOnline,
      simulatedOffline,
      isOffline,
      autoSyncCountdown,
      lastSyncLabel,
      products,
      cart,
      heldCart,
      transactions,
      pendingSyncs,
      syncedHistory,
      lastReceipt,
      otiItems,
      dispatches,
      emailLogs,
      dailySalesTotal,
      dailyTxCount,
      toasts,
      login,
      logout,
      setActiveScreen,
      setSelectedBranchId,
      setIsOffline,
      addToCart,
      updateCartQty,
      removeCartItem,
      clearCart,
      holdCart,
      restoreHeldCart,
      checkoutSale,
      syncAllPending,
      syncSinglePending,
      updateProduct,
      receiveTruckStock,
      addOrUpdateOtiItem,
      updateOtiItemQty,
      removeOtiItem,
      submitOtiOrder,
      simulateEmailAlert,
      resetDemoData,
      showToast,
      dismissToast,
    }),
    [
      isAuthenticated,
      userEmail,
      activeScreen,
      selectedBranchId,
      browserOnline,
      simulatedOffline,
      isOffline,
      autoSyncCountdown,
      lastSyncLabel,
      products,
      cart,
      heldCart,
      transactions,
      pendingSyncs,
      syncedHistory,
      lastReceipt,
      otiItems,
      dispatches,
      emailLogs,
      dailySalesTotal,
      dailyTxCount,
      toasts,
      login,
      logout,
      setIsOffline,
      addToCart,
      updateCartQty,
      removeCartItem,
      clearCart,
      holdCart,
      restoreHeldCart,
      checkoutSale,
      syncAllPending,
      syncSinglePending,
      updateProduct,
      receiveTruckStock,
      addOrUpdateOtiItem,
      updateOtiItemQty,
      removeOtiItem,
      submitOtiOrder,
      simulateEmailAlert,
      resetDemoData,
      showToast,
      dismissToast,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
