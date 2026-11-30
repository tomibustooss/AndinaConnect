import React, { useEffect, useMemo, useState } from 'react';
import {
  LayoutGrid,
  MonitorSmartphone,
  PackageCheck,
  AlertTriangle,
  RefreshCw,
  Database,
  Info,
  HelpCircle,
  LogOut,
  ScanBarcode,
  Wifi,
  WifiOff,
  Bell,
  Store,
  ChevronDown,
  Menu,
  X,
  Phone,
  ShieldCheck,
  Search,
  ArrowRight,
  RotateCcw,
  Timer,
} from 'lucide-react';
import { ASSETS, BRANCHES } from '../data/initialData';
import { useStore } from '../context/StoreContext';
import type { ScreenId } from '../types/store';
import { formatClp } from '../utils/formatters';
import { BrandLogo, SafeImage } from './BrandLogo';

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    activeScreen,
    setActiveScreen,
    selectedBranchId,
    setSelectedBranchId,
    browserOnline,
    isOffline,
    autoSyncCountdown,
    lastSyncLabel,
    products,
    pendingSyncs,
    userName,
    userRole,
    logout,
    addToCart,
    resetDemoData,
    showToast,
  } = useStore();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [branchMenuOpen, setBranchMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [supportOpen, setSupportOpen] = useState(false);
  const [bufferInfoOpen, setBufferInfoOpen] = useState(false);

  const currentBranch = useMemo(
    () => BRANCHES.find((b) => b.id === selectedBranchId) ?? BRANCHES[0],
    [selectedBranchId]
  );

  const criticalAlertsCount = useMemo(
    () => products.filter((p) => p.stockSala + p.stockBodega <= p.minStock).length,
    [products]
  );

  const alertProducts = useMemo(
    () => products.filter((p) => p.stockSala + p.stockBodega <= p.minStock).slice(0, 4),
    [products]
  );

  // Ctrl+K / Cmd+K global product search shortcut
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setNotifOpen(false);
        setBranchMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return products.slice(0, 6);
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.ean.includes(q) ||
        (p.plu && p.plu.includes(q)) ||
        p.category.toLowerCase().includes(q)
    );
  }, [products, searchQuery]);

  const navItems: {
    id: ScreenId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string | number;
    badgeTone?: 'error' | 'secondary';
  }[] = [
    { id: 'dashboard', label: 'Dashboard General', icon: LayoutGrid },
    { id: 'pos', label: 'Punto de Venta (POS)', icon: MonitorSmartphone },
    { id: 'inventory', label: 'Inventario Central', icon: PackageCheck },
    {
      id: 'alerts',
      label: 'Alertas de Stock',
      icon: AlertTriangle,
      badge: criticalAlertsCount,
      badgeTone: 'error',
    },
    {
      id: 'sync',
      label: 'Sincronización Offline',
      icon: RefreshCw,
      badge: `${pendingSyncs.length} Pend.`,
      badgeTone: 'secondary',
    },
  ];

  const handleNav = (id: ScreenId) => {
    setActiveScreen(id);
    setMobileMenuOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col justify-between h-full">
      <div className="flex flex-col">
        <div className="p-5 bg-surface-container flex flex-col gap-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold tracking-wider uppercase text-secondary">
              Terminal POS
            </span>
            <span className="px-2 py-0.5 rounded-full bg-primary-container text-on-primary text-[11px] font-semibold whitespace-nowrap">
              Caja #04
            </span>
          </div>
          <div className="font-display font-semibold text-base text-on-surface mt-0.5">
            {currentBranch.codeLabel}
          </div>
          <div className="text-xs text-on-surface-variant truncate">{currentBranch.address}</div>
        </div>

        <nav className="flex flex-col gap-1.5 p-2.5" aria-label="Navegación principal">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeScreen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-primary-container text-on-primary font-semibold shadow-sm'
                    : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface font-medium'
                }`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                <span className="text-[13px] flex-1 truncate">{item.label}</span>
                {item.badge !== undefined && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold tabular-nums-mono shrink-0 ${
                      item.badgeTone === 'error'
                        ? 'bg-error text-on-error'
                        : isActive
                          ? 'bg-surface-container-lowest/20 text-on-primary'
                          : 'bg-secondary-container text-on-secondary-container'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-3 flex flex-col gap-2.5">
        <div className="p-3 rounded-xl bg-surface-container-lowest border border-outline-variant/30 flex flex-col gap-1">
          <div className="flex items-center justify-between text-on-surface">
            <span className="text-[11px] font-semibold flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-primary" />
              Buffer Local
            </span>
            <button
              type="button"
              onClick={() => setBufferInfoOpen((o) => !o)}
              className="text-primary hover:text-on-surface transition-colors p-0.5 rounded"
              title="Información del motor SQLite"
              aria-label="Información del buffer local"
            >
              <Info className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-xs text-on-surface-variant tabular-nums-mono">
            {pendingSyncs.length}{' '}
            {pendingSyncs.length === 1 ? 'transacción' : 'transacciones'} en IndexedDB
          </p>
          {bufferInfoOpen && (
            <p className="text-[11px] text-secondary pt-1 border-t border-surface-container leading-snug">
              Almacenamiento persistente IndexedDB activo para continuidad operacional sin internet y recuperación tras recarga.
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => void resetDemoData()}
          className="w-full py-1.5 px-2.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          title="Restablecer inventario, alertas y cola offline para demostración"
        >
          <RotateCcw className="w-3.5 h-3.5 text-primary" />
          <span>Reiniciar Datos Demo</span>
        </button>

        <div className="flex items-center justify-between pt-1 px-1">
          <button
            type="button"
            onClick={() => setSupportOpen(true)}
            className="flex items-center gap-1 text-on-surface-variant hover:text-on-surface text-xs font-medium cursor-pointer"
          >
            <HelpCircle className="w-4 h-4" />
            <span>Soporte TI</span>
          </button>
          <button
            type="button"
            onClick={logout}
            className="flex items-center gap-1 text-error hover:text-on-error-container text-xs font-semibold cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Cerrar Sesión</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface text-on-surface">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex fixed left-0 top-0 h-full w-64 bg-surface-container-low flex-col z-50 border-r border-outline-variant/25">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-inverse-surface/40 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-[82vw] h-full bg-surface-container-low z-10 shadow-xl flex flex-col">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute top-3 right-3 p-1.5 rounded-lg bg-surface-container text-on-surface"
              aria-label="Cerrar menú"
            >
              <X className="w-4 h-4" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Layout */}
      <div className="lg:pl-64 flex flex-col min-h-screen">
        {/* Top Bar */}
        <header className="fixed top-0 left-0 lg:left-64 right-0 h-14 bg-surface/95 backdrop-blur-md border-b border-outline-variant/25 z-40 flex items-center justify-between px-4 lg:px-5 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg bg-surface-container-low text-on-surface hover:bg-surface-container"
              aria-label="Abrir navegación"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => handleNav('dashboard')}
              className="flex items-center gap-2.5 text-left cursor-pointer shrink-0"
            >
              <BrandLogo size="sm" />
              <span className="hidden xl:inline text-xs text-on-surface-variant border-l border-outline-variant/50 pl-2.5 whitespace-nowrap">
                Supermercados Andina S.A. · {currentBranch.codeLabel}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Global Search Trigger */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="hidden md:flex items-center justify-between gap-2 pl-2.5 pr-2 h-8 rounded-lg bg-surface-container-low hover:bg-surface-container text-on-surface-variant text-xs w-56 xl:w-64 border border-outline-variant/30 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-1.5 truncate">
                <ScanBarcode className="w-4 h-4 text-primary shrink-0" />
                <span className="truncate">Buscar producto / SKU...</span>
              </span>
              <kbd className="px-1.5 py-0.5 rounded bg-surface-container-lowest text-[10px] font-mono text-secondary border border-outline-variant/30">
                Ctrl+K
              </kbd>
            </button>

            {/* Live Connection Status */}
            <button
              type="button"
              onClick={() => handleNav('sync')}
              className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                isOffline
                  ? 'bg-error-container text-on-error-container'
                  : autoSyncCountdown !== null
                    ? 'bg-tertiary-fixed text-on-tertiary-fixed'
                    : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
              }`}
              title="Ir a Monitor de Sincronización y Contingencia"
            >
              {isOffline ? (
                <>
                  <WifiOff className="w-3.5 h-3.5 text-error" />
                  <span>
                    {!browserOnline ? 'Sin Red Navegador · IndexedDB' : 'Offline Simulado · IndexedDB'}
                  </span>
                </>
              ) : autoSyncCountdown !== null ? (
                <>
                  <Timer className="w-3.5 h-3.5 text-tertiary" />
                  <span className="tabular-nums-mono font-semibold">
                    Auto-Sync en {autoSyncCountdown}s
                  </span>
                </>
              ) : (
                <>
                  <Wifi className="w-3.5 h-3.5 text-primary" />
                  <span>En Línea · Sync {lastSyncLabel}</span>
                </>
              )}
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setBranchMenuOpen(false);
                }}
                className="relative p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors cursor-pointer"
                aria-label="Notificaciones operacionales"
              >
                <Bell className="w-5 h-5" />
                {criticalAlertsCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 h-4 min-w-4 px-1 rounded-full bg-error text-on-error text-[10px] font-semibold flex items-center justify-center tabular-nums-mono">
                    {criticalAlertsCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl bg-surface-container-lowest shadow-xl border border-outline-variant/40 p-3 z-50">
                  <div className="flex items-center justify-between pb-2 border-b border-surface-container">
                    <span className="text-xs font-semibold text-on-surface">
                      Alertas de Reposición ({criticalAlertsCount})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        handleNav('alerts');
                      }}
                      className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
                    >
                      Ver todas
                    </button>
                  </div>
                  <div className="flex flex-col divide-y divide-surface-container-low mt-1">
                    {alertProducts.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          handleNav('alerts');
                        }}
                        className="py-2 text-left hover:bg-surface-container-low rounded px-1.5 flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-on-surface truncate">{p.name}</p>
                          <p className="text-[11px] text-secondary font-mono">{p.sku}</p>
                        </div>
                        <span className="text-xs font-mono font-bold text-error shrink-0">
                          {p.stockSala + p.stockBodega} / {p.minStock} u
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Branch Switcher */}
            <div className="relative hidden md:block">
              <button
                type="button"
                onClick={() => {
                  setBranchMenuOpen((o) => !o);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-container-low hover:bg-surface-container text-on-surface text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                <Store className="w-3.5 h-3.5 text-on-surface-variant" />
                <span className="max-w-[175px] truncate">{currentBranch.shortName}</span>
                <ChevronDown className="w-3.5 h-3.5 text-on-surface-variant" />
              </button>

              {branchMenuOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-xl bg-surface-container-lowest shadow-xl border border-outline-variant/40 p-1.5 z-50">
                  {BRANCHES.map((branch) => (
                    <button
                      key={branch.id}
                      type="button"
                      onClick={() => {
                        setSelectedBranchId(branch.id);
                        setBranchMenuOpen(false);
                        showToast('Sucursal cambiada', branch.name, 'info');
                      }}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors cursor-pointer ${
                        branch.id === selectedBranchId
                          ? 'bg-primary-container text-on-primary font-semibold'
                          : 'text-on-surface hover:bg-surface-container-low'
                      }`}
                    >
                      <div>{branch.name}</div>
                      <div
                        className={`text-[11px] ${
                          branch.id === selectedBranchId ? 'text-primary-fixed' : 'text-secondary'
                        }`}
                      >
                        {branch.address}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Profile */}
            <div className="flex items-center gap-2 pl-1">
              <SafeImage
                src={ASSETS.avatarCarolina}
                alt={userName}
                fallbackTitle={userName}
                className="w-8 h-8 rounded-full object-cover border border-outline-variant/40"
              />
              <div className="hidden sm:flex flex-col text-left">
                <span className="text-xs font-semibold text-on-surface leading-tight whitespace-nowrap">
                  {userName}
                </span>
                <span className="text-[11px] text-on-surface-variant leading-none whitespace-nowrap">
                  {userRole}
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 pt-14 bg-surface min-h-screen">{children}</main>
      </div>

      {/* Global Ctrl+K Search Modal */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 bg-inverse-surface/50 backdrop-blur-xs flex items-start justify-center pt-20 px-4"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="bg-surface-container-lowest rounded-xl max-w-2xl w-full shadow-2xl border border-outline-variant/40 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-3.5 border-b border-surface-container flex items-center gap-2.5">
              <Search className="w-5 h-5 text-primary shrink-0" />
              <input
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar SKU, código EAN, PLU o nombre de producto..."
                className="flex-1 bg-transparent text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="px-2 py-1 rounded bg-surface-container text-[11px] font-mono text-secondary"
              >
                ESC
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto divide-y divide-surface-container-low">
              {searchResults.length === 0 ? (
                <div className="p-6 text-center text-sm text-on-surface-variant">
                  No se encontraron productos para “{searchQuery}”.
                </div>
              ) : (
                searchResults.map((p) => {
                  const totalStock = p.stockSala + p.stockBodega;
                  return (
                    <div
                      key={p.id}
                      className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-surface-container-low transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-primary">{p.sku}</span>
                          <span className="text-sm font-semibold text-on-surface truncate">
                            {p.name}
                          </span>
                        </div>
                        <div className="text-xs text-on-surface-variant mt-0.5">
                          {p.category} · {p.aisle} · Stock: {totalStock} {p.unitLabel}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono text-sm font-bold text-on-surface">
                          {formatClp(p.priceClp)}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const res = addToCart(p);
                            if (!res.ok) {
                              showToast(
                                'Stock insuficiente',
                                `Abre el POS para autorizar con PIN de supervisor si corresponde.`,
                                'warning'
                              );
                            }
                            setActiveScreen('pos');
                            setSearchOpen(false);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-primary-container text-on-primary text-xs font-semibold hover:bg-primary cursor-pointer flex items-center gap-1"
                        >
                          <span>Enviar a POS</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mesa de Ayuda TI Modal */}
      {supportOpen && (
        <div
          className="fixed inset-0 z-50 bg-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSupportOpen(false)}
        >
          <div
            className="bg-surface-container-lowest rounded-xl max-w-md w-full p-6 shadow-2xl border border-outline-variant/30 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-primary" />
                <h3 className="font-display font-bold text-lg text-on-surface">
                  Mesa de Ayuda TI · Andina S.A.
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSupportOpen(false)}
                className="p-1 rounded-lg text-secondary hover:bg-surface-container"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              Soporte operacional 24/7 para terminales Verifone V240m, balanzas Toledo DICTUC y sincronización de folios SII.
            </p>
            <div className="p-3.5 rounded-xl bg-surface-container-low flex flex-col gap-2 text-xs">
              <div className="flex justify-between">
                <span className="text-secondary">Teléfono Mesa TI:</span>
                <span className="font-mono font-bold text-primary flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5" /> +56 2 2890 4000
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-secondary">Anexo Interno Sucursal:</span>
                <span className="font-mono font-semibold text-on-surface">Anexo 4040</span>
              </div>
              <div className="flex justify-between">
                <span className="text-secondary">Estación Activa:</span>
                <span className="font-mono text-on-surface">POS-SCL-{selectedBranchId}-04</span>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setSupportOpen(false);
                  showToast('Ticket TI #INC-4410 creado', 'Un técnico se contactará al Anexo 4040.', 'info');
                }}
                className="px-4 py-2 rounded-lg bg-primary-container text-on-primary text-xs font-semibold hover:bg-primary cursor-pointer"
              >
                Reportar Incidencia
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
