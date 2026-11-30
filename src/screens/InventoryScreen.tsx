import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Ban,
  Cloud,
  Search,
  Columns,
  ShoppingCart,
  FileDown,
  Truck,
  Store,
  Filter,
  MapPin,
  SlidersHorizontal,
  History,
  Send,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Cpu,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { Product } from '../types/store';
import { downloadCsv, formatClp } from '../utils/formatters';

const INV_CATEGORIES = [
  'Todos',
  'Abarrotes',
  'Lácteos',
  'Fiambrería',
  'Limpieza',
  'Frutas & Verduras',
  'Bebidas & Licores',
  'Panadería',
] as const;

export const InventoryScreen: React.FC = () => {
  const {
    products,
    selectedBranchId,
    updateProduct,
    receiveTruckStock,
    addOrUpdateOtiItem,
    setActiveScreen,
    showToast,
  } = useStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Todos');
  const [statusFilter, setStatusFilter] = useState<'all' | 'normal' | 'low' | 'out'>('all');
  const [branchFilter, setBranchFilter] = useState<string>(selectedBranchId);
  const [viewMode, setViewMode] = useState<'mixed' | 'ecom'>('mixed');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(6);

  // Modals
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editPrice, setEditPrice] = useState('');
  const [editMinStock, setEditMinStock] = useState('');
  const [editBuffer, setEditBuffer] = useState('');
  const [editAisle, setEditAisle] = useState('');

  const [historyProduct, setHistoryProduct] = useState<Product | null>(null);
  const [truckModalOpen, setTruckModalOpen] = useState(false);
  const [truckGuide, setTruckGuide] = useState('GD-882410');
  const [truckEntries, setTruckEntries] = useState<Record<string, number>>({});
  const [bufferRulesOpen, setBufferRulesOpen] = useState(false);
  const [safetyBufferPct, setSafetyBufferPct] = useState('5');

  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key === 'Escape' && document.activeElement === searchRef.current) {
        setSearchQuery('');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const stats = useMemo(() => {
    const outCount = products.filter((p) => p.stockSala + p.stockBodega === 0).length;
    const lowCount = products.filter((p) => {
      const t = p.stockSala + p.stockBodega;
      return t > 0 && t <= p.minStock;
    }).length;
    const normalCount = products.length - outCount - lowCount;
    const okPct = products.length > 0 ? Math.round((normalCount / products.length) * 100) : 100;
    return {
      availableDisplay: normalCount,
      totalCount: products.length,
      okPct,
      lowCount,
      outCount,
    };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const total = p.stockSala + p.stockBodega;
      const matchesCat = selectedCategory === 'Todos' || p.category === selectedCategory;
      const matchesStatus =
        statusFilter === 'all'
          ? true
          : statusFilter === 'out'
            ? total === 0
            : statusFilter === 'low'
              ? total > 0 && total <= p.minStock
              : total > p.minStock;
      const matchesSearch =
        !q ||
        p.sku.toLowerCase().includes(q) ||
        p.ean.includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q);
      return matchesCat && matchesStatus && matchesSearch;
    });
  }, [products, searchQuery, selectedCategory, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pagedProducts = useMemo(
    () => filteredProducts.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    [filteredProducts, currentPage, pageSize]
  );

  const openEditModal = (p: Product) => {
    setEditingProduct(p);
    setEditPrice(String(p.priceClp));
    setEditMinStock(String(p.minStock));
    setEditBuffer(String(p.ecomBuffer));
    setEditAisle(p.aisle);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    updateProduct(editingProduct.id, {
      priceClp: Math.max(100, Number(editPrice) || editingProduct.priceClp),
      minStock: Math.max(1, Number(editMinStock) || editingProduct.minStock),
      ecomBuffer: Math.max(0, Number(editBuffer) || 0),
      aisle: editAisle.trim() || editingProduct.aisle,
    });
    setEditingProduct(null);
  };

  const handleExportInventory = () => {
    downloadCsv(
      'andina-inventario-sucursal-104.csv',
      ['SKU', 'EAN', 'Producto', 'Marca', 'Categoría', 'Ubicación', 'PVP CLP', 'Stock Sala', 'Stock Bodega', 'Stock Mínimo', 'Buffer E-Com'],
      filteredProducts.map((p) => [
        p.sku,
        p.ean,
        p.name,
        p.brand,
        p.category,
        p.aisle,
        p.priceClp,
        p.stockSala,
        p.stockBodega,
        p.minStock,
        p.ecomBuffer,
      ])
    );
    showToast('Planilla exportada', 'Inventario multicanal descargado en formato CSV.', 'success');
  };

  const handleConfirmTruck = (e: React.FormEvent) => {
    e.preventDefault();
    const entries = Object.entries(truckEntries)
      .map(([productId, qty]) => ({ productId, qty }))
      .filter((x) => x.qty > 0);
    if (entries.length === 0) {
      showToast('Sin cantidades ingresadas', 'Ingresa al menos 1 unidad recibida.', 'warning');
      return;
    }
    receiveTruckStock(entries, truckGuide);
    setTruckEntries({});
    setTruckModalOpen(false);
  };

  return (
    <div className="p-5 flex flex-col gap-5 max-w-[1600px] mx-auto w-full">
      {/* Header */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-primary">
              <span>Módulo Operativo</span>
              <span className="text-outline-variant">·</span>
              <span className="flex items-center gap-1 text-on-surface-variant font-medium">
                <RefreshCw className="w-3.5 h-3.5 text-primary" />
                Sync Multicanal Activo
              </span>
            </div>
            <h1 className="font-display text-2xl font-bold text-on-surface tracking-tight mt-0.5">
              Inventario General y Stock en Tiempo Real
            </h1>
          </div>

          <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-surface-container-low text-on-surface text-xs border border-outline-variant/25">
            <span className="w-2 h-2 rounded-full bg-primary shrink-0" />
            <span className="font-semibold">
              Inventario recalculado en tiempo real tras cada venta POS
            </span>
          </div>
        </div>

        {/* 4 Metric Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-xl bg-surface-container-lowest border border-outline-variant/25 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                Stock Disponible
              </span>
              <span className="p-1.5 rounded-lg bg-primary-fixed/40 text-primary">
                <CheckCircle2 className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <div className="font-display text-2xl font-bold text-on-surface tabular-nums-mono">
                {stats.availableDisplay} / {stats.totalCount}{' '}
                <span className="text-sm font-sans font-normal text-on-surface-variant">SKUs</span>
              </div>
              <span className="text-xs text-primary font-semibold">{stats.okPct}%</span>
            </div>
            <div className="w-full bg-surface-container rounded-full h-1.5 mt-3 overflow-hidden">
              <div
                className="bg-primary h-full rounded-full transition-all"
                style={{ width: `${stats.okPct}%` }}
              />
            </div>
          </div>

          <div className="p-5 rounded-xl bg-surface-container-lowest border border-outline-variant/25 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                Stock Crítico
              </span>
              <span className="p-1.5 rounded-lg bg-secondary-container text-secondary">
                <AlertTriangle className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <div className="font-display text-2xl font-bold text-error tabular-nums-mono">
                {stats.lowCount}{' '}
                <span className="text-sm font-sans font-normal text-on-surface-variant">SKUs</span>
              </div>
              <span className="text-xs text-error font-semibold">Requiere compra</span>
            </div>
            <div className="w-full bg-surface-container rounded-full h-1.5 mt-3 overflow-hidden">
              <div className="bg-error h-full rounded-full" style={{ width: '18%' }} />
            </div>
          </div>

          <div className="p-5 rounded-xl bg-surface-container-lowest border border-outline-variant/25 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                Stock Agotado
              </span>
              <span className="p-1.5 rounded-lg bg-error-container text-on-error-container">
                <Ban className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <div className="font-display text-2xl font-bold text-error tabular-nums-mono">
                {stats.outCount}{' '}
                <span className="text-sm font-sans font-normal text-on-surface-variant">SKUs</span>
              </div>
              <span className="text-xs text-on-error-container font-semibold">0.04% quiebre</span>
            </div>
            <div className="w-full bg-surface-container rounded-full h-1.5 mt-3 overflow-hidden">
              <div className="bg-error h-full rounded-full" style={{ width: '8%' }} />
            </div>
          </div>

          <div className="p-5 rounded-xl bg-surface-container-low border border-outline-variant/25 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                Sincronización E-Com [Simulada]
              </span>
              <span className="flex items-center gap-1 text-xs text-primary font-semibold">
                <Cloud className="w-4 h-4" /> Activa
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs font-semibold text-on-surface mt-2">
              <span>Andina Online</span>
              <span className="text-outline-variant">·</span>
              <span>Rappi</span>
              <span className="text-outline-variant">·</span>
              <span>PedidosYa</span>
            </div>
            <p className="text-xs text-on-surface-variant mt-2 leading-snug">
              Integración externa simulada ({safetyBufferPct}% buffer reservado para evitar quiebres).
            </p>
          </div>
        </div>
      </div>

      {/* Filters & Action Bar */}
      <div className="p-4 rounded-xl bg-surface-container-lowest border border-outline-variant/25 flex flex-col gap-3.5">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none" />
            <input
              ref={searchRef}
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Buscar por SKU, código EAN, descripción de producto..."
              className="w-full pl-10 pr-24 py-2.5 rounded-lg bg-surface-container-low text-on-surface text-sm placeholder:text-on-surface-variant focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary transition-all"
            />
            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded bg-surface-container text-on-surface-variant text-[11px] font-mono">
                F2
              </kbd>
              <kbd className="px-1.5 py-0.5 rounded bg-surface-container text-on-surface-variant text-[11px] font-mono">
                Esc
              </kbd>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center rounded-lg bg-surface-container-low p-1 gap-1">
              <button
                type="button"
                onClick={() => setViewMode('mixed')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                  viewMode === 'mixed'
                    ? 'bg-primary-container text-on-primary shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <Columns className="w-3.5 h-3.5" />
                <span>Vista Mixta</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('ecom')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                  viewMode === 'ecom'
                    ? 'bg-primary-container text-on-primary shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                <span>Solo E-Com</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleExportInventory}
              className="px-3.5 py-2 rounded-lg bg-surface-container-low hover:bg-surface-container text-on-surface text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <FileDown className="w-4 h-4 text-tertiary" />
              <span>Exportar Planilla a Excel</span>
            </button>

            <button
              type="button"
              onClick={() => setTruckModalOpen(true)}
              className="px-3.5 py-2 rounded-lg bg-primary text-on-primary hover:bg-primary-container text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
            >
              <Truck className="w-4 h-4" />
              <span>Ajuste de Entrada / Recepción de Camión</span>
            </button>
          </div>
        </div>

        {/* Category Tabs + Selectors */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-on-surface-variant font-semibold uppercase mr-1">
              Categoría:
            </span>
            {INV_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat);
                  setPage(1);
                }}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-primary-container text-on-primary font-semibold'
                    : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 ml-auto">
            <div className="flex items-center gap-1.5 bg-surface-container-low px-2.5 py-1.5 rounded-lg text-xs">
              <Store className="w-3.5 h-3.5 text-on-surface-variant" />
              <select
                value={branchFilter}
                onChange={(e) => setBranchFilter(e.target.value)}
                className="bg-transparent text-on-surface font-medium focus:outline-none cursor-pointer"
              >
                <option value="104">Sucursal Providencia #104</option>
                <option value="all">Todas las sucursales (Nacional)</option>
                <option value="cd01">Centro de Distribución Lo Boza</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5 bg-surface-container-low px-2.5 py-1.5 rounded-lg text-xs">
              <Filter className="w-3.5 h-3.5 text-on-surface-variant" />
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as 'all' | 'normal' | 'low' | 'out');
                  setPage(1);
                }}
                className="bg-transparent text-on-surface font-medium focus:outline-none cursor-pointer"
              >
                <option value="all">Estado: Todos</option>
                <option value="normal">Normal / Disponible</option>
                <option value="low">Bajo stock / Crítico</option>
                <option value="out">Agotado</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* High-Density Enterprise Data Grid */}
      <div className="w-full bg-surface-container-lowest rounded-xl border border-outline-variant/25 overflow-hidden flex flex-col">
        <div className="overflow-x-auto w-full">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-surface-container-low text-on-surface-variant text-[11px] font-semibold uppercase tracking-wider h-10">
                <th className="py-2.5 px-4">SKU / EAN</th>
                <th className="py-2.5 px-4 min-w-[230px]">Producto y Marca</th>
                <th className="py-2.5 px-4">Categoría</th>
                {viewMode === 'mixed' && <th className="py-2.5 px-4">Ubicación / Pasillo</th>}
                <th className="py-2.5 px-4 text-right">PVP (CLP)</th>
                {viewMode === 'mixed' && (
                  <th className="py-2.5 px-4 text-right">Stock Sala + Bodega</th>
                )}
                {viewMode === 'mixed' && <th className="py-2.5 px-4 text-right">Stock Mín.</th>}
                <th className="py-2.5 px-4 text-right bg-surface-container/60">Buffer E-Com</th>
                <th className="py-2.5 px-4 text-center">Estado</th>
                <th className="py-2.5 px-4 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container text-xs text-on-surface">
              {pagedProducts.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-10 text-center text-on-surface-variant">
                    No se encontraron SKUs con los filtros aplicados.
                  </td>
                </tr>
              ) : (
                pagedProducts.map((p) => {
                  const total = Math.round(p.stockSala + p.stockBodega);
                  const isOut = total === 0;
                  const isLow = total > 0 && total <= p.minStock;
                  return (
                    <tr
                      key={p.id}
                      className={`hover:bg-surface-container-low/70 transition-colors ${
                        isOut ? 'bg-error/5' : isLow ? 'bg-error-container/10' : ''
                      }`}
                    >
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-mono font-semibold text-primary">{p.sku}</div>
                        <div className="text-[11px] text-on-surface-variant font-mono">{p.ean}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-on-surface">{p.name}</div>
                        <div className="text-[11px] text-on-surface-variant">
                          Marca: {p.brand} · {p.format}
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-on-surface-variant font-medium">
                        {p.category}
                      </td>
                      {viewMode === 'mixed' && (
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="font-semibold text-on-surface">Suc. Providencia</div>
                          <div className="text-[11px] text-on-surface-variant flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-tertiary" />
                            {p.aisle}
                          </div>
                        </td>
                      )}
                      <td className="py-3 px-4 text-right whitespace-nowrap font-mono font-semibold tabular-nums-mono">
                        {formatClp(p.priceClp)}
                      </td>
                      {viewMode === 'mixed' && (
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div
                            className={`font-mono font-bold tabular-nums-mono ${
                              isOut || isLow ? 'text-error' : 'text-on-surface'
                            }`}
                          >
                            {total} {p.unitLabel}
                          </div>
                          <div className="text-[11px] text-on-surface-variant">
                            {isOut
                              ? 'Quiebre en góndola'
                              : `${Math.round(p.stockSala)} Sala · ${Math.round(p.stockBodega)} Bodega`}
                          </div>
                        </td>
                      )}
                      {viewMode === 'mixed' && (
                        <td className="py-3 px-4 text-right whitespace-nowrap font-mono text-on-surface-variant tabular-nums-mono">
                          {p.minStock} {p.unitLabel}
                        </td>
                      )}
                      <td className="py-3 px-4 text-right whitespace-nowrap bg-surface-container/30">
                        <div
                          className={`font-mono font-semibold tabular-nums-mono ${
                            isOut ? 'text-error' : isLow ? 'text-secondary' : 'text-tertiary'
                          }`}
                        >
                          {p.ecomBuffer} {p.unitLabel}
                        </div>
                        <div
                          className={`text-[11px] ${
                            isOut ? 'text-error font-semibold' : 'text-on-surface-variant'
                          }`}
                        >
                          {p.ecomNotes}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        {isOut ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-error-container text-on-error-container text-[11px] font-semibold">
                            Agotado
                          </span>
                        ) : isLow ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container text-[11px] font-semibold">
                            Stock Crítico
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-primary-fixed/50 text-on-primary-fixed text-[11px] font-semibold">
                            Disponible
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(p)}
                            className="p-1.5 rounded hover:bg-surface-container text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
                            title="Editar parámetros"
                          >
                            <SlidersHorizontal className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setHistoryProduct(p)}
                            className="p-1.5 rounded hover:bg-surface-container text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
                            title="Historial de mermas"
                          >
                            <History className="w-4 h-4" />
                          </button>
                          {isOut ? (
                            <button
                              type="button"
                              onClick={() => {
                                addOrUpdateOtiItem(p, p.suggestedReorderQty || 40);
                                setActiveScreen('alerts');
                              }}
                              className="px-2 py-1 rounded bg-error text-on-error text-[11px] font-semibold hover:bg-on-error-container transition-colors flex items-center gap-1 cursor-pointer"
                            >
                              <Send className="w-3 h-3" />
                              <span>Pedir CD</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => addOrUpdateOtiItem(p, p.suggestedReorderQty || 50)}
                              className="p-1.5 rounded hover:bg-surface-container text-primary transition-colors cursor-pointer"
                              title="Agregar a orden de reposición"
                            >
                              <ShoppingCart className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="p-3.5 bg-surface-container-low flex flex-wrap items-center justify-between gap-3 text-xs text-on-surface-variant">
          <div className="flex items-center gap-2">
            <span>
              Mostrando {pagedProducts.length} de {filteredProducts.length} productos activos
            </span>
            <span>·</span>
            <label className="flex items-center gap-1.5">
              <span>Filas:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="bg-surface-container-lowest text-on-surface rounded px-2 py-0.5 font-mono text-xs focus:outline-none"
              >
                <option value={6}>6</option>
                <option value={10}>10</option>
                <option value={20}>20</option>
              </select>
            </label>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setPage(1)}
              className="p-1.5 rounded bg-surface-container-lowest text-on-surface-variant hover:text-on-surface disabled:opacity-40 cursor-pointer"
              aria-label="Primera página"
            >
              <ChevronsLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded bg-surface-container-lowest text-on-surface-variant hover:text-on-surface disabled:opacity-40 cursor-pointer"
              aria-label="Página anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setPage(num)}
                className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                  num === currentPage
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container-lowest text-on-surface hover:bg-surface-container'
                }`}
              >
                {num}
              </button>
            ))}
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded bg-surface-container-lowest text-on-surface-variant hover:text-on-surface disabled:opacity-40 cursor-pointer"
              aria-label="Página siguiente"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setPage(totalPages)}
              className="p-1.5 rounded bg-surface-container-lowest text-on-surface-variant hover:text-on-surface disabled:opacity-40 cursor-pointer"
              aria-label="Última página"
            >
              <ChevronsRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Informative Footer Banner */}
      <div className="p-5 rounded-xl bg-surface-container-low border border-outline-variant/25 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
        <div className="flex items-start gap-3.5">
          <div className="p-2.5 rounded-xl bg-primary text-on-primary shrink-0">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-sm font-semibold text-on-surface">
              Reserva E-Commerce Activa · Integración Externa Simulada
            </h2>
            <p className="text-xs text-on-surface-variant mt-1 max-w-4xl leading-relaxed">
              Cada venta en POS descuenta inventario inmediatamente del stock físico y actualiza el buffer digital simulado para{' '}
              <strong className="text-on-surface">Andina Online, Rappi y PedidosYa [Simulación]</strong>. Al llegar a stock 0, el canal digital pausa pedidos automáticamente.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <div>
            <span className="text-[11px] text-on-surface-variant uppercase block">
              Latencia API POS-Cloud
            </span>
            <span className="font-mono text-sm font-bold text-primary">34 ms</span>
          </div>
          <div className="h-8 w-px bg-outline-variant/40" />
          <div>
            <span className="text-[11px] text-on-surface-variant uppercase block">
              Órdenes Pickers Sala
            </span>
            <span className="font-mono text-sm font-bold text-tertiary">14 activas</span>
          </div>
          <button
            type="button"
            onClick={() => setBufferRulesOpen(true)}
            className="px-3.5 py-2 rounded-lg bg-surface-container-highest hover:bg-surface-container text-on-surface text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            Reglas de Buffer
          </button>
        </div>
      </div>

      {/* Modal: Editar Parámetros SKU */}
      {editingProduct && (
        <div
          className="fixed inset-0 z-50 bg-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEditingProduct(null)}
        >
          <form
            onSubmit={handleSaveEdit}
            onClick={(e) => e.stopPropagation()}
            className="bg-surface-container-lowest rounded-xl max-w-md w-full p-5 shadow-2xl border border-outline-variant/30 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="font-mono text-xs text-primary font-semibold">
                  {editingProduct.sku}
                </span>
                <h3 className="font-display font-bold text-base text-on-surface">
                  {editingProduct.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="p-1 rounded hover:bg-surface-container"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="font-medium text-on-surface-variant block mb-1">PVP (CLP)</label>
                <input
                  type="number"
                  value={editPrice}
                  onChange={(e) => setEditPrice(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-surface-container-low font-mono font-semibold"
                />
              </div>
              <div>
                <label className="font-medium text-on-surface-variant block mb-1">
                  Stock Mínimo
                </label>
                <input
                  type="number"
                  value={editMinStock}
                  onChange={(e) => setEditMinStock(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-surface-container-low font-mono font-semibold"
                />
              </div>
              <div>
                <label className="font-medium text-on-surface-variant block mb-1">
                  Buffer E-Com
                </label>
                <input
                  type="number"
                  value={editBuffer}
                  onChange={(e) => setEditBuffer(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-surface-container-low font-mono font-semibold"
                />
              </div>
              <div>
                <label className="font-medium text-on-surface-variant block mb-1">
                  Ubicación / Pasillo
                </label>
                <input
                  value={editAisle}
                  onChange={(e) => setEditAisle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-surface-container-low"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="px-3 py-2 rounded-lg bg-surface-container text-xs font-semibold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-primary-container text-on-primary text-xs font-semibold hover:bg-primary cursor-pointer"
              >
                Guardar Cambios
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Historial de Mermas */}
      {historyProduct && (
        <div
          className="fixed inset-0 z-50 bg-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setHistoryProduct(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-surface-container-lowest rounded-xl max-w-md w-full p-5 shadow-2xl border border-outline-variant/30 flex flex-col gap-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-on-surface">
                Historial de Mermas · {historyProduct.name}
              </h3>
              <button
                type="button"
                onClick={() => setHistoryProduct(null)}
                className="p-1 rounded hover:bg-surface-container"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {historyProduct.mermas && historyProduct.mermas.length > 0 ? (
              <div className="divide-y divide-surface-container text-xs">
                {historyProduct.mermas.map((m) => (
                  <div key={m.id} className="py-2.5 flex justify-between gap-2">
                    <div>
                      <p className="font-semibold text-on-surface">{m.reason}</p>
                      <p className="text-on-surface-variant">
                        {m.date} · {m.user}
                      </p>
                    </div>
                    <span className="font-mono font-bold text-error">-{m.qty} unid</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-on-surface-variant py-4 text-center bg-surface-container-low rounded-lg">
                Sin mermas registradas en los últimos 30 días para {historyProduct.sku}.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Modal: Recepción de Camión */}
      {truckModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setTruckModalOpen(false)}
        >
          <form
            onSubmit={handleConfirmTruck}
            onClick={(e) => e.stopPropagation()}
            className="bg-surface-container-lowest rounded-xl max-w-lg w-full p-5 shadow-2xl border border-outline-variant/30 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Truck className="w-5 h-5 text-primary" />
                <h3 className="font-display font-bold text-base text-on-surface">
                  Recepción de Camión CD Lo Boza
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setTruckModalOpen(false)}
                className="p-1 rounded hover:bg-surface-container"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs">
              <label className="font-medium text-on-surface-variant block mb-1">
                Número de Guía de Despacho Electrónica
              </label>
              <input
                value={truckGuide}
                onChange={(e) => setTruckGuide(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-surface-container-low font-mono font-semibold"
              />
            </div>

            <div className="max-h-60 overflow-y-auto divide-y divide-surface-container-low text-xs">
              {products.slice(0, 7).map((p) => (
                <div key={p.id} className="py-2 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-on-surface truncate">{p.name}</p>
                    <p className="text-[11px] text-secondary font-mono">
                      Actual: {Math.round(p.stockSala + p.stockBodega)} {p.unitLabel}
                    </p>
                  </div>
                  <input
                    type="number"
                    min={0}
                    placeholder="0"
                    value={truckEntries[p.id] ?? ''}
                    onChange={(e) =>
                      setTruckEntries((prev) => ({
                        ...prev,
                        [p.id]: Math.max(0, Number(e.target.value) || 0),
                      }))
                    }
                    className="w-24 px-2.5 py-1.5 rounded-lg bg-surface-container-low font-mono text-right font-semibold"
                  />
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setTruckModalOpen(false)}
                className="px-3 py-2 rounded-lg bg-surface-container text-xs font-semibold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-primary-container text-on-primary text-xs font-semibold hover:bg-primary cursor-pointer"
              >
                Confirmar Ingreso a Bodega
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Reglas de Buffer E-Commerce */}
      {bufferRulesOpen && (
        <div
          className="fixed inset-0 z-50 bg-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setBufferRulesOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-surface-container-lowest rounded-xl max-w-md w-full p-5 shadow-2xl border border-outline-variant/30 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-on-surface">
                Reglas de Buffer Omnicanal
              </h3>
              <button
                type="button"
                onClick={() => setBufferRulesOpen(false)}
                className="p-1 rounded hover:bg-surface-container"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="text-xs flex flex-col gap-2">
              <label className="font-medium text-on-surface-variant">
                Porcentaje de reserva de seguridad en sala (%)
              </label>
              <input
                type="number"
                min={1}
                max={30}
                value={safetyBufferPct}
                onChange={(e) => setSafetyBufferPct(e.target.value)}
                className="px-3 py-2 rounded-lg bg-surface-container-low font-mono font-semibold"
              />
              <p className="text-on-surface-variant leading-relaxed">
                Cuando el stock disponible desciende por debajo de este umbral, Andina Online, Rappi y PedidosYa pausan el SKU automáticamente.
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setBufferRulesOpen(false);
                  showToast(
                    'Regla de buffer actualizada',
                    `Reserva digital fijada en ${safetyBufferPct}%.`,
                    'success'
                  );
                }}
                className="px-4 py-2 rounded-lg bg-primary-container text-on-primary text-xs font-semibold hover:bg-primary cursor-pointer"
              >
                Aplicar Regla
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
