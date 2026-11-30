import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Terminal,
  BadgeCheck,
  MapPin,
  Wifi,
  WifiOff,
  ScanBarcode,
  Scale,
  Plus,
  Minus,
  Trash2,
  AlertTriangle,
  CreditCard,
  Banknote,
  PauseCircle,
  PlayCircle,
  XCircle,
  CheckCircle2,
  Printer,
  Send,
  Lock,
  ShieldCheck,
  ShieldAlert,
  Timer,
  Keyboard,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { PaymentMethod, Product } from '../types/store';
import { computeLey20956Rounding, computeTaxBreakdown, formatClp } from '../utils/formatters';
import { FiscalQrCode, ProductVisual } from '../components/BrandLogo';

const POS_CATEGORIES = [
  'Más Vendidos',
  'Frutas & Verduras',
  'Lácteos',
  'Abarrotes',
  'Bebidas & Licores',
  'Panadería',
  'Limpieza',
] as const;

export const PosScreen: React.FC = () => {
  const {
    products,
    cart,
    heldCart,
    browserOnline,
    isOffline,
    setIsOffline,
    autoSyncCountdown,
    lastReceipt,
    addToCart,
    updateCartQty,
    removeCartItem,
    clearCart,
    holdCart,
    restoreHeldCart,
    checkoutSale,
    showToast,
  } = useStore();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Más Vendidos');
  const [scaleWeightKg, setScaleWeightKg] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Transbank Débito');
  const [receiptHighlight, setReceiptHighlight] = useState(false);
  const [sendModalOpen, setSendModalOpen] = useState(false);
  const [customerContact, setCustomerContact] = useState('+56 9 8412 3390');
  const [customerRut, setCustomerRut] = useState('16.482.910-K');
  const [weighTarget, setWeighTarget] = useState<Product | null>(null);
  const [customWeight, setCustomWeight] = useState('1.250');

  // HU-1 Supervisor Authorization Modal for Insufficient Stock
  const [stockAlertModal, setStockAlertModal] = useState<{
    mode: 'add' | 'update';
    product: Product;
    qty: number;
    available: number;
    requested: number;
  } | null>(null);
  const [supervisorPin, setSupervisorPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [overrideReason, setOverrideReason] = useState('');
  const [reasonError, setReasonError] = useState('');
  const pinInputRef = useRef<HTMLInputElement>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const receiptRef = useRef<HTMLDivElement>(null);

  const visibleProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return products.filter((p) => {
      const matchesCat =
        selectedCategory === 'Más Vendidos'
          ? ['p-palta', 'p-leche-colun', 'p-aceite', 'p-omo', 'p-marraqueta', 'p-cocazero'].includes(
              p.id
            )
          : p.category === selectedCategory;

      if (!q) return matchesCat;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.ean.includes(q) ||
        (p.plu && p.plu.includes(q)) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [products, searchTerm, selectedCategory]);

  const rawCartTotal = useMemo(
    () => cart.reduce((acc, item) => acc + Math.round(item.priceClp * item.quantity), 0),
    [cart]
  );

  const rounding = useMemo(
    () =>
      paymentMethod === 'Efectivo'
        ? computeLey20956Rounding(rawCartTotal)
        : { roundedTotal: rawCartTotal, diff: 0 },
    [rawCartTotal, paymentMethod]
  );

  const { neto, iva, total } = useMemo(
    () => computeTaxBreakdown(rounding.roundedTotal),
    [rounding.roundedTotal]
  );

  const lowStockWarningItem = useMemo(() => {
    for (const item of cart) {
      const prod = products.find((p) => p.id === item.productId);
      if (prod && prod.stockSala + prod.stockBodega <= prod.minStock) {
        return { item, remaining: prod.stockSala + prod.stockBodega };
      }
    }
    return null;
  }, [cart, products]);

  const handleCheckout = () => {
    const receipt = checkoutSale(paymentMethod);
    if (receipt) {
      setReceiptHighlight(true);
      receiptRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      setTimeout(() => setReceiptHighlight(false), 1600);
    }
  };

  // Keyboard hotkeys for POS
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (stockAlertModal) {
        if (e.key === 'Escape') {
          e.preventDefault();
          setStockAlertModal(null);
        }
        return;
      }
      if (e.key === 'F2') {
        e.preventDefault();
        setSearchTerm('');
        searchInputRef.current?.focus();
      } else if (e.key === 'F3') {
        e.preventDefault();
        const simulated = Number((0.45 + Math.random() * 1.4).toFixed(3));
        setScaleWeightKg(simulated);
        showToast('Balanza Toledo leída', `Peso estabilizado: ${simulated.toFixed(3)} kg`, 'info');
      } else if (e.key === 'F6') {
        e.preventDefault();
        if (cart.length > 0) holdCart();
        else if (heldCart) restoreHeldCart();
      } else if (e.key === 'F8' || e.key === 'F9') {
        e.preventDefault();
        showToast(
          'Impresión térmica enviada',
          `Boleta Nº ${lastReceipt.folio} enviada a impresora Epson TM-T88.`,
          'success'
        );
      } else if (e.key === 'F12') {
        e.preventDefault();
        handleCheckout();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const openSupervisorModal = (params: {
    mode: 'add' | 'update';
    product: Product;
    qty: number;
    available: number;
    requested: number;
  }) => {
    setSupervisorPin('');
    setPinError('');
    setOverrideReason('');
    setReasonError('');
    setStockAlertModal(params);
    setTimeout(() => pinInputRef.current?.focus(), 40);
  };

  const tryAddToCart = (product: Product, qty?: number) => {
    const res = addToCart(product, qty);
    if (!res.ok) {
      openSupervisorModal({
        mode: 'add',
        product,
        qty: qty ?? (product.isWeighable ? 1.0 : 1),
        available: res.available,
        requested: res.requested,
      });
    }
    return res.ok;
  };

  const tryUpdateCartQty = (productId: string, newQty: number) => {
    const res = updateCartQty(productId, newQty);
    if (!res.ok) {
      const prod = products.find((p) => p.id === productId);
      if (prod) {
        openSupervisorModal({
          mode: 'update',
          product: prod,
          qty: newQty,
          available: res.available,
          requested: res.requested,
        });
      }
    }
  };

  const handleScanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim().toLowerCase();
    if (!q) return;
    const exact = products.find(
      (p) =>
        p.ean.toLowerCase() === q ||
        p.sku.toLowerCase() === q ||
        (p.plu && p.plu.toLowerCase() === q)
    );
    if (exact) {
      tryAddToCart(exact, exact.isWeighable && scaleWeightKg > 0 ? scaleWeightKg : undefined);
      setSearchTerm('');
      setScaleWeightKg(0);
    } else if (visibleProducts.length === 1) {
      tryAddToCart(visibleProducts[0]);
      setSearchTerm('');
    }
  };

  const handleQuickPlu = (pluCode: string) => {
    const prod = products.find((p) => p.plu === pluCode);
    if (!prod) return;
    const weight = scaleWeightKg > 0 ? scaleWeightKg : 1.0;
    tryAddToCart(prod, weight);
    setScaleWeightKg(0);
  };

  const handleProductClick = (product: Product) => {
    if (product.isWeighable) {
      if (scaleWeightKg > 0) {
        tryAddToCart(product, scaleWeightKg);
        setScaleWeightKg(0);
      } else {
        setWeighTarget(product);
        setCustomWeight('1.000');
      }
    } else {
      tryAddToCart(product, 1);
    }
  };

  return (
    <div className="flex flex-col w-full">
      {/* Top POS Context Bar */}
      <div className="w-full bg-surface-container-lowest border-b border-outline-variant/25 px-5 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-2 text-xs">
            <Terminal className="w-4 h-4 text-primary" />
            <span className="font-semibold text-on-surface">Caja #04</span>
            <span className="text-on-surface-variant">· Terminal Verifone V240m Conectado</span>
          </div>
          <div className="hidden xl:flex items-center gap-2 text-xs text-on-surface-variant">
            <BadgeCheck className="w-4 h-4 text-secondary" />
            <span>
              Cajera: <strong className="text-on-surface">Francisca Morales</strong>
            </span>
            <span className="text-outline-variant">|</span>
            <MapPin className="w-4 h-4 text-secondary" />
            <span>Sucursal Providencia</span>
          </div>
        </div>

        {/* Online / Offline Interactive Simulator */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <div
            className={`flex items-center gap-2 px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
              isOffline
                ? 'bg-error-container text-on-error-container'
                : 'bg-primary-fixed text-on-primary-fixed'
            }`}
          >
            {isOffline ? <WifiOff className="w-3.5 h-3.5" /> : <Wifi className="w-3.5 h-3.5" />}
            <span>
              {isOffline
                ? !browserOnline
                  ? 'RED NAVEGADOR OFFLINE (IndexedDB Activo)'
                  : 'MODO OFFLINE SIMULADO (IndexedDB Activo)'
                : 'MODO ONLINE (Sincronizado)'}
            </span>
          </div>
          {!isOffline && autoSyncCountdown !== null && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-tertiary-fixed text-on-tertiary-fixed text-xs font-semibold tabular-nums-mono">
              <Timer className="w-3.5 h-3.5" />
              <span>Auto-sync en {autoSyncCountdown}s</span>
            </div>
          )}
          <button
            type="button"
            onClick={() => setIsOffline(!isOffline)}
            className="px-3 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            {isOffline ? <Wifi className="w-3.5 h-3.5 text-primary" /> : <WifiOff className="w-3.5 h-3.5 text-error" />}
            <span>{isOffline ? 'Restablecer Conexión' : 'Simular Pérdida de Conexión'}</span>
          </button>
        </div>

        {/* Quick Hotkeys */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSearchTerm('');
              searchInputRef.current?.focus();
            }}
            className="px-3 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <kbd className="px-1.5 py-0.5 rounded bg-surface-container-highest text-on-surface-variant font-mono text-[11px]">
              F2
            </kbd>
            <span>Nuevo Cliente</span>
          </button>
          <button
            type="button"
            onClick={() =>
              showToast(
                'Ticket reimpreso',
                `Copia de Boleta Nº ${lastReceipt.folio} enviada a impresora térmica.`,
                'info'
              )
            }
            className="px-3 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <kbd className="px-1.5 py-0.5 rounded bg-surface-container-highest text-on-surface-variant font-mono text-[11px]">
              F8
            </kbd>
            <span>Reimprimir Último Ticket</span>
          </button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="w-full p-4 lg:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 max-w-[1600px] mx-auto">
        {/* LEFT COLUMN (7/12): Search & Product Catalog */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          {/* Barcode / SKU Omnichannel Search */}
          <div className="bg-surface-container-lowest rounded-xl p-4 border border-outline-variant/25 flex flex-col gap-3">
            <form onSubmit={handleScanSubmit} className="relative flex items-center w-full">
              <ScanBarcode className="w-5 h-5 text-primary absolute left-3.5 pointer-events-none" />
              <input
                ref={searchInputRef}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Escanear código de barras (EAN-13) o buscar por nombre (ej. Palta Hass, Marraqueta, Leche)..."
                className="w-full pl-11 pr-36 py-2.5 rounded-lg bg-surface-container-low text-on-surface text-sm placeholder:text-on-surface-variant focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary transition-all"
              />
              <div className="absolute right-2 flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    const w = Number((0.45 + Math.random() * 1.4).toFixed(3));
                    setScaleWeightKg(w);
                    showToast('Balanza Toledo', `Lectura estabilizada: ${w.toFixed(3)} kg`, 'info');
                  }}
                  className="px-2 py-1 rounded bg-surface-container hover:bg-surface-container-high text-[11px] font-mono text-on-surface cursor-pointer"
                >
                  [F3] Balanza
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCategory('Frutas & Verduras')}
                  className="px-2 py-1 rounded bg-surface-container hover:bg-surface-container-high text-[11px] font-mono text-on-surface cursor-pointer"
                >
                  [F4] PLU
                </button>
              </div>
            </form>

            {/* Balanza Toledo & Quick PLUs */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <div className="flex items-center gap-2 text-xs text-on-surface-variant">
                <Scale className="w-4 h-4 text-tertiary" />
                <span>Balanza Toledo:</span>
                <span className="font-mono font-semibold text-primary px-2 py-0.5 rounded bg-surface-container-high tabular-nums-mono">
                  {scaleWeightKg.toFixed(3)} kg (Tara: 0.00)
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-secondary font-medium">PLU Rápido:</span>
                <button
                  type="button"
                  onClick={() => handleQuickPlu('4011')}
                  className="px-2 py-1 rounded bg-surface-container hover:bg-surface-container-high text-on-surface font-medium cursor-pointer"
                >
                  4011 Plátano
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickPlu('4046')}
                  className="px-2 py-1 rounded bg-surface-container hover:bg-surface-container-high text-on-surface font-medium cursor-pointer"
                >
                  4046 Palta
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickPlu('1001')}
                  className="px-2 py-1 rounded bg-surface-container hover:bg-surface-container-high text-on-surface font-medium cursor-pointer"
                >
                  1001 Pan
                </button>
              </div>
            </div>
          </div>

          {/* Category Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {POS_CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-primary-container text-on-primary shadow-sm'
                      : 'bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container border border-outline-variant/25'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Product Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
            {visibleProducts.length === 0 ? (
              <div className="col-span-full bg-surface-container-lowest rounded-xl p-8 text-center border border-outline-variant/25">
                <p className="text-sm font-medium text-on-surface">
                  No hay productos que coincidan con “{searchTerm}”.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setSelectedCategory('Más Vendidos');
                  }}
                  className="mt-3 px-4 py-2 rounded-lg bg-primary-container text-on-primary text-xs font-semibold cursor-pointer"
                >
                  Restablecer filtros
                </button>
              </div>
            ) : (
              visibleProducts.map((product) => {
                const totalStock = Math.round(product.stockSala + product.stockBodega);
                const isOutOfStock = totalStock <= 0;

                return (
                  <div
                    key={product.id}
                    className={`bg-surface-container-lowest rounded-xl p-3.5 border border-outline-variant/25 flex flex-col justify-between transition-all ${
                      isOutOfStock ? 'opacity-80' : 'hover:shadow-md'
                    }`}
                  >
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between text-[11px] font-mono">
                        <span
                          className={`font-semibold ${
                            isOutOfStock
                              ? 'text-error'
                              : product.plu
                                ? 'text-primary'
                                : 'text-secondary'
                          }`}
                        >
                          {isOutOfStock
                            ? 'AGOTADO'
                            : product.plu
                              ? `PLU #${product.plu}`
                              : `EAN ${product.ean.slice(0, 9)}`}
                        </span>
                        <span
                          className={`font-medium flex items-center gap-1 ${
                            isOutOfStock
                              ? 'text-error'
                              : product.isWeighable
                                ? 'text-primary'
                                : 'text-secondary'
                          }`}
                        >
                          {product.isWeighable && <Scale className="w-3 h-3" />}
                          {totalStock} {product.unitLabel}
                        </span>
                      </div>

                      <div className="w-full h-28 rounded-lg bg-surface-container-low overflow-hidden relative my-0.5">
                        <ProductVisual
                          product={product}
                          className={`w-full h-28 ${isOutOfStock ? 'grayscale opacity-60' : ''}`}
                        />
                        {isOutOfStock && (
                          <div className="absolute inset-0 bg-surface/40 flex items-center justify-center">
                            <XCircle className="w-8 h-8 text-error" />
                          </div>
                        )}
                      </div>

                      <h2
                        className={`font-display text-sm font-semibold text-on-surface leading-snug ${
                          isOutOfStock ? 'line-through opacity-70' : ''
                        }`}
                      >
                        {product.name}
                      </h2>

                      {isOutOfStock ? (
                        <div className="p-2 rounded-lg bg-error-container text-on-error-container text-[11px] font-medium leading-tight">
                          Sin existencias en sala ni bodega. Venta bloqueada.
                        </div>
                      ) : (
                        <p className="text-xs text-on-surface-variant">{product.subtitle}</p>
                      )}
                    </div>

                    <div className="pt-3 flex items-end justify-between gap-2">
                      <div className="flex flex-col">
                        <span className="text-[11px] text-on-surface-variant">
                          {product.isWeighable ? 'Precio Kg' : 'Unidad'}
                        </span>
                        <span
                          className={`font-mono text-lg font-bold tabular-nums-mono ${
                            isOutOfStock ? 'text-outline line-through' : 'text-on-surface'
                          }`}
                        >
                          {formatClp(product.priceClp)}{' '}
                          <span className="text-[11px] font-sans font-normal text-secondary">CLP</span>
                        </span>
                      </div>

                      {isOutOfStock ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            const existingQty =
                              cart.find((c) => c.productId === product.id)?.quantity ?? 0;
                            openSupervisorModal({
                              mode: 'add',
                              product,
                              qty: 1,
                              available: 0,
                              requested: existingQty + 1,
                            });
                          }}
                          className="relative z-10 px-3 py-2 rounded-lg bg-error-container text-on-error-container hover:bg-error hover:text-on-error text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                          title="Venta bloqueada · Requiere autorización de supervisor"
                        >
                          <Lock className="w-3.5 h-3.5" />
                          <span>Autorizar / Bloqueado</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleProductClick(product)}
                          className="px-3 py-2 rounded-lg bg-primary hover:bg-primary-container text-on-primary text-xs font-semibold flex items-center gap-1 shadow-sm active:scale-95 transition-all cursor-pointer whitespace-nowrap"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Agregar</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Quick Numeric / Scale Shortcut Strip */}
          <div className="bg-surface-container rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-semibold text-on-surface flex items-center gap-1.5">
                <Keyboard className="w-4 h-4 text-primary" />
                Atajos Cajero:
              </span>
              <div className="flex items-center gap-1.5 text-[11px] font-mono flex-wrap">
                <kbd className="px-2 py-1 rounded bg-surface-container-lowest text-on-surface font-semibold">
                  [F3] Pesar
                </kbd>
                <kbd className="px-2 py-1 rounded bg-surface-container-lowest text-on-surface font-semibold">
                  [F6] Retener
                </kbd>
                <kbd className="px-2 py-1 rounded bg-surface-container-lowest text-on-surface font-semibold">
                  [F12] Cobrar
                </kbd>
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-on-surface-variant">
              <ShieldCheck className="w-4 h-4 text-primary" />
              <span>Balanza DICTUC #9921 · Verifone V240m [Simulación]</span>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (5/12): Cart & Checkout & SII DTE Receipt */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          {/* Active Cart */}
          <div className="bg-surface-container-lowest rounded-xl border border-outline-variant/25 p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between pb-1 border-b border-surface-container">
              <div>
                <span className="text-[11px] text-secondary uppercase tracking-wider font-semibold">
                  Ticket en Proceso
                </span>
                <h1 className="font-display text-base font-bold text-on-surface">
                  Comprobante de Venta Activo
                </h1>
                <span className="font-mono text-xs text-tertiary">
                  {isOffline ? 'Folio Contingencia Local' : 'Folio Provisorio #B-88219'}
                </span>
              </div>
              <div className="text-right">
                <span className="px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary text-xs font-semibold tabular-nums-mono">
                  {cart.length} {cart.length === 1 ? 'Ítem' : 'Ítems'}
                </span>
                <div className="text-xs text-on-surface-variant font-mono mt-1">Caja #04</div>
              </div>
            </div>

            {lowStockWarningItem && (
              <div className="p-2.5 rounded-lg bg-surface-container-high text-on-surface flex items-start gap-2 text-xs">
                <AlertTriangle className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold">Alerta de existencias en carrito: </span>
                  <span className="text-on-surface-variant">
                    Quedan {Math.round(lowStockWarningItem.remaining)} unidades totales de{' '}
                    <em>{lowStockWarningItem.item.name}</em>.
                  </span>
                </div>
              </div>
            )}

            {/* Cart Items */}
            <div className="flex flex-col gap-2 max-h-[300px] overflow-y-auto pr-0.5">
              {cart.length === 0 ? (
                <div className="py-8 text-center text-xs text-on-surface-variant bg-surface-container-low rounded-lg">
                  <p className="font-medium text-on-surface">Carrito sin productos</p>
                  <p className="mt-1">Escanea un código de barras o selecciona productos del catálogo.</p>
                  {heldCart && (
                    <button
                      type="button"
                      onClick={restoreHeldCart}
                      className="mt-3 px-3 py-1.5 rounded-lg bg-tertiary-container text-on-tertiary-container text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <PlayCircle className="w-3.5 h-3.5" />
                      <span>Restaurar Carrito Retenido ({heldCart.length} ítems)</span>
                    </button>
                  )}
                </div>
              ) : (
                cart.map((item, idx) => {
                  const lineTotal = Math.round(item.priceClp * item.quantity);
                  return (
                    <div
                      key={item.productId}
                      className="p-2.5 rounded-lg bg-surface-container-low hover:bg-surface-container flex items-center justify-between gap-2 transition-colors"
                    >
                      <div className="flex items-start gap-2.5 min-w-0 flex-1">
                        <span className="px-2 py-0.5 rounded bg-surface-container-lowest text-on-surface font-mono text-xs font-semibold mt-0.5">
                          {idx + 1}
                        </span>
                        <div className="flex flex-col min-w-0">
                          <span className="text-xs font-semibold text-on-surface truncate">
                            {item.name}
                          </span>
                          <span className="text-[11px] text-on-surface-variant font-mono">
                            {item.isWeighable
                              ? `${item.quantity.toFixed(3)} kg × ${formatClp(item.priceClp)}/kg`
                              : `${item.quantity} un × ${formatClp(item.priceClp)} CLP`}
                          </span>
                          {item.supervisorAuthorized && (
                            <span className="text-[10px] font-semibold text-error truncate">
                              Excepción Supervisor: {item.overrideReason || 'Autorizado'}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <div className="flex items-center bg-surface-container-lowest rounded-lg p-0.5 border border-outline-variant/30">
                          <button
                            type="button"
                            onClick={() =>
                              tryUpdateCartQty(
                                item.productId,
                                item.isWeighable ? item.quantity - 0.25 : item.quantity - 1
                              )
                            }
                            className="w-6 h-6 rounded flex items-center justify-center text-on-surface hover:bg-surface-container cursor-pointer"
                            aria-label="Disminuir cantidad"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-10 text-center font-mono text-xs font-semibold text-on-surface tabular-nums-mono">
                            {item.isWeighable ? item.quantity.toFixed(2) : item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              tryUpdateCartQty(
                                item.productId,
                                item.isWeighable ? item.quantity + 0.25 : item.quantity + 1
                              )
                            }
                            className="w-6 h-6 rounded flex items-center justify-center text-on-surface hover:bg-surface-container cursor-pointer"
                            aria-label="Aumentar cantidad"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        <span className="font-mono text-xs font-semibold text-on-surface w-16 text-right tabular-nums-mono">
                          {formatClp(lineTotal)}
                        </span>

                        <button
                          type="button"
                          onClick={() => removeCartItem(item.productId)}
                          className="text-error hover:bg-error-container/40 p-1 rounded transition-colors cursor-pointer"
                          aria-label={`Quitar ${item.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Payment Method Selector */}
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-secondary">
                Medio de Pago
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {(['Transbank Débito', 'Crédito Cuotas', 'Efectivo'] as PaymentMethod[]).map(
                  (method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={`py-2 px-2 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                        paymentMethod === method
                          ? 'bg-primary-container text-on-primary shadow-sm'
                          : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                      }`}
                    >
                      {method === 'Efectivo' ? (
                        <Banknote className="w-3.5 h-3.5" />
                      ) : (
                        <CreditCard className="w-3.5 h-3.5" />
                      )}
                      <span className="truncate">{method}</span>
                    </button>
                  )
                )}
              </div>
            </div>

            {/* Financial Subtotals */}
            <div className="p-3.5 rounded-xl bg-surface-container flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-on-surface-variant">Subtotal Neto:</span>
                <span className="font-mono font-medium text-on-surface tabular-nums-mono">
                  {formatClp(neto)} CLP
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-on-surface-variant">IVA Débito Fiscal (19%):</span>
                <span className="font-mono font-medium text-on-surface tabular-nums-mono">
                  {formatClp(iva)} CLP
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-on-surface-variant">Redondeo Ley 20.956 (Efectivo):</span>
                <span className="font-mono font-medium text-on-surface tabular-nums-mono">
                  {rounding.diff >= 0 ? `+${formatClp(rounding.diff)}` : formatClp(rounding.diff)} CLP
                </span>
              </div>
              <div className="pt-2 mt-1 border-t border-outline-variant/30 flex items-baseline justify-between">
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-secondary font-semibold block">
                    Total a Cobrar
                  </span>
                  <span className="text-[11px] text-on-surface-variant">{paymentMethod}</span>
                </div>
                <span className="font-mono text-2xl font-bold text-primary tabular-nums-mono">
                  {formatClp(total)} <span className="text-xs font-sans font-semibold">CLP</span>
                </span>
              </div>
            </div>

            {/* Checkout Actions */}
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={handleCheckout}
                className="w-full py-3 px-4 rounded-xl bg-primary-container hover:bg-primary text-on-primary font-display text-sm font-bold flex items-center justify-center gap-2 shadow-md active:scale-[0.99] transition-all cursor-pointer"
              >
                <CheckCircle2 className="w-5 h-5" />
                <span>Confirmar Venta y Cobrar (F12)</span>
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={heldCart && cart.length === 0 ? restoreHeldCart : holdCart}
                  className="py-2 px-3 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <PauseCircle className="w-4 h-4 text-tertiary" />
                  <span>
                    {heldCart && cart.length === 0 ? 'Recuperar Carrito (F6)' : 'Retener Carrito (F6)'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={clearCart}
                  className="py-2 px-3 rounded-lg bg-error-container text-on-error-container hover:bg-error hover:text-on-error text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <XCircle className="w-4 h-4" />
                  <span>Anular Ticket</span>
                </button>
              </div>
            </div>
          </div>

          {/* Receipt Success Mirror Card */}
          <div
            ref={receiptRef}
            className={`bg-surface-container-lowest rounded-xl p-4 border border-outline-variant/25 flex flex-col gap-3 transition-all ${
              receiptHighlight ? 'ring-2 ring-primary shadow-lg' : ''
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-primary-fixed flex items-center justify-center text-on-primary-fixed shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-display text-sm font-bold text-on-surface">
                    Comprobante Emitido con Éxito
                  </h2>
                  <p className="text-[11px] text-on-surface-variant">
                    {lastReceipt.isContingency
                      ? 'Contingencia IndexedDB · Pendiente Timbraje SII (Simulado)'
                      : 'Boleta Electrónica SII (Simulada) · Timbre Válido'}
                  </p>
                </div>
              </div>
              <span
                className={`px-2 py-0.5 rounded text-[11px] font-semibold whitespace-nowrap ${
                  lastReceipt.isContingency
                    ? 'bg-secondary-container text-on-secondary-container'
                    : 'bg-primary-fixed text-on-primary-fixed'
                }`}
              >
                {lastReceipt.isContingency ? 'Buffer Local' : 'DTE Aprobado'}
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-surface-container-low flex flex-col gap-2 font-mono text-xs text-on-surface">
              <div className="text-center pb-2 border-b border-outline-variant/30">
                <p className="font-bold">SUPERMERCADOS ANDINA S.A.</p>
                <p className="text-[11px] text-on-surface-variant">R.U.T.: 76.432.890-K</p>
                <p className="text-[11px] text-on-surface-variant">
                  Sucursal #104: Av. Providencia 2185, Stgo
                </p>
                <p className="font-bold text-tertiary mt-1">
                  BOLETA ELECTRÓNICA Nº {lastReceipt.folio}
                </p>
              </div>

              <div className="flex justify-between py-0.5 font-semibold">
                <span>TOTAL PAGADO:</span>
                <span className="text-primary tabular-nums-mono">
                  {formatClp(lastReceipt.totalClp)} CLP
                </span>
              </div>

              <div className="p-2 rounded bg-surface-container-lowest flex items-center justify-between text-[11px] font-sans">
                <div className="flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-tertiary shrink-0" />
                  <div>
                    <p className="font-semibold text-on-surface">{lastReceipt.paymentMethod}</p>
                    <p className="text-on-surface-variant">{lastReceipt.cardLabel}</p>
                  </div>
                </div>
                <div className="text-right font-mono">
                  <p className="font-bold text-on-surface">Op: {lastReceipt.opNumber}</p>
                  <p className="text-primary font-medium">
                    {lastReceipt.isContingency ? 'Respaldo Local' : 'Aprobado'}
                  </p>
                </div>
              </div>

              <div className="pt-1 flex items-center gap-3 font-sans">
                <div className="w-14 h-14 rounded bg-surface-container-lowest p-1 flex items-center justify-center shrink-0">
                  <FiscalQrCode />
                </div>
                <div className="flex flex-col text-on-surface-variant text-[11px] leading-snug">
                  <span className="font-semibold text-on-surface">
                    Timbre Electrónico SII [Simulado]
                  </span>
                  <span>Res. Exenta Nº 80 de 2014</span>
                  <span>Emitido: {lastReceipt.time}</span>
                  {lastReceipt.authorizedBy && (
                    <span className="text-error font-semibold mt-0.5">
                      Excepción Stock: {lastReceipt.authorizedBy}
                      {lastReceipt.overrideReason ? ` · ${lastReceipt.overrideReason}` : ''}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() =>
                  showToast(
                    'Impresión física enviada',
                    `Boleta Nº ${lastReceipt.folio} impresa en Caja #04.`,
                    'success'
                  )
                }
                className="px-3 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Imprimir Físico (F9)</span>
              </button>
              <button
                type="button"
                onClick={() => setSendModalOpen(true)}
                className="px-3 py-1.5 rounded-lg bg-tertiary-container text-on-tertiary hover:bg-tertiary text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Enviar al WhatsApp / RUT</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modal: Pesar Producto en Balanza Toledo */}
      {weighTarget && (
        <div
          className="fixed inset-0 z-50 bg-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setWeighTarget(null)}
        >
          <div
            className="bg-surface-container-lowest rounded-xl max-w-sm w-full p-5 shadow-2xl border border-outline-variant/30 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Scale className="w-5 h-5 text-primary" />
                <h3 className="font-display font-bold text-base text-on-surface">
                  Balanza Toledo · {weighTarget.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setWeighTarget(null)}
                className="p-1 rounded hover:bg-surface-container text-secondary"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-on-surface-variant">
                Peso capturado (kg) — Precio: {formatClp(weighTarget.priceClp)} / kg
              </label>
              <input
                type="number"
                step="0.05"
                min="0.05"
                value={customWeight}
                onChange={(e) => setCustomWeight(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg bg-surface-container-low font-mono text-lg font-bold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <div className="flex gap-1.5 pt-1">
                {['0.500', '1.000', '1.500', '2.000'].map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setCustomWeight(w)}
                    className="flex-1 py-1 rounded bg-surface-container text-xs font-mono font-semibold hover:bg-surface-container-high cursor-pointer"
                  >
                    {w} kg
                  </button>
                ))}
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setWeighTarget(null)}
                className="px-3 py-2 rounded-lg bg-surface-container text-xs font-semibold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  const parsed = parseFloat(customWeight);
                  if (!isNaN(parsed) && parsed > 0) {
                    tryAddToCart(weighTarget, parsed);
                    setWeighTarget(null);
                  }
                }}
                className="px-4 py-2 rounded-lg bg-primary-container text-on-primary text-xs font-semibold hover:bg-primary cursor-pointer"
              >
                Agregar al Ticket
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Enviar Boleta al WhatsApp / RUT */}
      {sendModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSendModalOpen(false)}
        >
          <div
            className="bg-surface-container-lowest rounded-xl max-w-md w-full p-5 shadow-2xl border border-outline-variant/30 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-on-surface">
                Enviar Comprobante Digital SII
              </h3>
              <button
                type="button"
                onClick={() => setSendModalOpen(false)}
                className="p-1 rounded hover:bg-surface-container text-secondary"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex flex-col gap-3 text-xs">
              <div>
                <label className="font-medium text-on-surface-variant block mb-1">
                  RUT Cliente (Club Andina)
                </label>
                <input
                  value={customerRut}
                  onChange={(e) => setCustomerRut(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-surface-container-low font-mono text-on-surface"
                />
              </div>
              <div>
                <label className="font-medium text-on-surface-variant block mb-1">
                  WhatsApp o Correo Electrónico
                </label>
                <input
                  value={customerContact}
                  onChange={(e) => setCustomerContact(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-surface-container-low font-mono text-on-surface"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSendModalOpen(false)}
                className="px-3 py-2 rounded-lg bg-surface-container text-xs font-semibold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  setSendModalOpen(false);
                  showToast(
                    'DTE enviado al cliente',
                    `Boleta Nº ${lastReceipt.folio} enviada a ${customerContact}`,
                    'success'
                  );
                }}
                className="px-4 py-2 rounded-lg bg-primary-container text-on-primary text-xs font-semibold hover:bg-primary cursor-pointer"
              >
                Enviar Comprobante
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Autorización de Supervisor por Falta de Stock (HU-1) */}
      {stockAlertModal &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] bg-inverse-surface/60 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setStockAlertModal(null)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="supervisor-auth-title"
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                let hasError = false;
                if (supervisorPin.trim() !== '1234') {
                  setPinError('PIN incorrecto. Ingresa el PIN de demostración 1234 para autorizar.');
                  hasError = true;
                }
                if (overrideReason.trim().length < 3) {
                  setReasonError(
                    'Ingresa el motivo de autorización excepcional (ej. Producto de muestra).'
                  );
                  hasError = true;
                }
                if (hasError) return;

                const cleanReason = overrideReason.trim();
                const overrideOpts = {
                  supervisorOverride: true,
                  authorizedBy: 'Carolina Soto (PIN #1234)',
                  overrideReason: cleanReason,
                };
                if (stockAlertModal.mode === 'add') {
                  addToCart(stockAlertModal.product, stockAlertModal.qty, overrideOpts);
                } else {
                  updateCartQty(stockAlertModal.product.id, stockAlertModal.qty, overrideOpts);
                }
                setStockAlertModal(null);
              }}
              onClick={(e) => e.stopPropagation()}
              className="bg-surface-container-lowest rounded-xl max-w-md w-full p-5 shadow-2xl border border-error/40 flex flex-col gap-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-error">
                  <ShieldAlert className="w-5 h-5 shrink-0" />
                  <h3 id="supervisor-auth-title" className="font-display font-bold text-base">
                    Autorización del Supervisor · Stock Insuficiente
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setStockAlertModal(null)}
                  className="p-1 rounded hover:bg-surface-container text-secondary cursor-pointer"
                  aria-label="Cerrar"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-3 rounded-lg bg-error-container/50 text-on-error-container text-xs flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-sm">{stockAlertModal.product.name}</p>
                  <span className="font-mono text-[11px] font-semibold">
                    {stockAlertModal.product.sku}
                  </span>
                </div>
                <p>
                  <strong>Motivo del bloqueo:</strong>{' '}
                  {stockAlertModal.available <= 0
                    ? `Producto agotado en sala y bodega (stock disponible: 0 ${stockAlertModal.product.unitLabel}). Venta normal bloqueada por falta de stock.`
                    : `Stock insuficiente en sucursal (disponible: ${stockAlertModal.available} ${stockAlertModal.product.unitLabel}, solicitado: ${stockAlertModal.requested} ${stockAlertModal.product.unitLabel}). Venta normal bloqueada por falta de stock.`}
                </p>
                <p className="text-[11px] opacity-90 mt-0.5">
                  La venta continuará únicamente bajo esta excepción registrada, manteniendo el inventario físico en 0 sin generar saldo negativo.
                </p>
              </div>

              <div className="flex flex-col gap-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <label htmlFor="supervisor-pin-input" className="font-semibold text-on-surface">
                    PIN del Supervisor
                  </label>
                  <span className="font-mono text-[11px] text-primary font-semibold">
                    PIN Demo: 1234
                  </span>
                </div>
                <input
                  id="supervisor-pin-input"
                  ref={pinInputRef}
                  type="password"
                  inputMode="numeric"
                  autoFocus
                  value={supervisorPin}
                  onChange={(e) => {
                    setSupervisorPin(e.target.value);
                    setPinError('');
                  }}
                  placeholder="Ingresa PIN de supervisor (1234)"
                  className="w-full px-3 py-2 rounded-lg bg-surface-container-low font-mono text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                />
                {pinError && (
                  <p className="text-error text-[11px] font-semibold" role="alert">
                    {pinError}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1.5 text-xs">
                <label htmlFor="override-reason-input" className="font-semibold text-on-surface">
                  Motivo de autorización excepcional
                </label>
                <input
                  id="override-reason-input"
                  type="text"
                  value={overrideReason}
                  onChange={(e) => {
                    setOverrideReason(e.target.value);
                    setReasonError('');
                  }}
                  placeholder="Ej: Producto de muestra en sala / exhibición"
                  className="w-full px-3 py-2 rounded-lg bg-surface-container-low text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                />
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'Producto de muestra en sala',
                    'Exhibición / degustación autorizada',
                    'Reposición física pendiente de ingreso',
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setOverrideReason(preset);
                        setReasonError('');
                      }}
                      className="px-2 py-1 rounded bg-surface-container hover:bg-surface-container-high text-[11px] text-on-surface font-medium cursor-pointer"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                {reasonError && (
                  <p className="text-error text-[11px] font-semibold" role="alert">
                    {reasonError}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setStockAlertModal(null)}
                  className="px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                {stockAlertModal.available > 0 && stockAlertModal.mode === 'update' && (
                  <button
                    type="button"
                    onClick={() => {
                      updateCartQty(stockAlertModal.product.id, stockAlertModal.available);
                      setStockAlertModal(null);
                      showToast(
                        'Cantidad ajustada',
                        `Se fijó el máximo disponible (${stockAlertModal.available} ${stockAlertModal.product.unitLabel}).`,
                        'info'
                      );
                    }}
                    className="px-3 py-2 rounded-lg bg-surface-container-high text-on-surface text-xs font-semibold hover:bg-surface-container cursor-pointer"
                  >
                    Ajustar a {stockAlertModal.available} {stockAlertModal.product.unitLabel}
                  </button>
                )}
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-error text-on-error text-xs font-semibold hover:bg-on-error-container cursor-pointer"
                >
                  Autorizar
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}
    </div>
  );
};
