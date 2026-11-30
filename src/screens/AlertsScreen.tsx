import React, { useMemo, useState } from 'react';
import {
  ChevronRight,
  SlidersHorizontal,
  ShoppingCart,
  AlertOctagon,
  TrendingDown,
  Truck,
  Search,
  MailCheck,
  ArrowRight,
  ShieldCheck,
  FileText,
  Send,
  LocateFixed,
  Plus,
  Minus,
  Trash2,
  X,
  CheckCircle2,
  Mail,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { DispatchVisual } from '../components/BrandLogo';

export const AlertsScreen: React.FC = () => {
  const {
    products,
    otiItems,
    dispatches,
    emailLogs,
    addOrUpdateOtiItem,
    updateOtiItemQty,
    removeOtiItem,
    submitOtiOrder,
    updateProduct,
    simulateEmailAlert,
    showToast,
  } = useStore();

  const [alertSearch, setAlertSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<'all' | 'high' | 'medium'>('all');
  const [otiModalOpen, setOtiModalOpen] = useState(false);
  const [thresholdModalOpen, setThresholdModalOpen] = useState(false);
  const [selectedThresholdSkuId, setSelectedThresholdSkuId] = useState<string>('p-aceite');
  const [customMinStockValue, setCustomMinStockValue] = useState<string>('30');

  const alertProducts = useMemo(() => {
    const q = alertSearch.trim().toLowerCase();
    return products
      .filter((p) => p.stockSala + p.stockBodega <= p.minStock)
      .filter((p) => {
        const total = p.stockSala + p.stockBodega;
        const isHigh = total === 0 || total < p.minStock * 0.25;
        if (priorityFilter === 'high' && !isHigh) return false;
        if (priorityFilter === 'medium' && isHigh) return false;
        if (!q) return true;
        return p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q);
      });
  }, [products, alertSearch, priorityFilter]);

  const highCount = useMemo(
    () =>
      products.filter((p) => {
        const t = p.stockSala + p.stockBodega;
        return t <= p.minStock && (t === 0 || t < p.minStock * 0.25);
      }).length,
    [products]
  );

  const mediumCount = useMemo(
    () =>
      products.filter((p) => {
        const t = p.stockSala + p.stockBodega;
        return t <= p.minStock && t > 0 && t >= p.minStock * 0.25;
      }).length,
    [products]
  );

  const totalOtiUnits = useMemo(
    () => otiItems.reduce((sum, item) => sum + item.qty, 0),
    [otiItems]
  );

  const handleConfirmOti = () => {
    submitOtiOrder();
    setOtiModalOpen(false);
  };

  return (
    <div className="p-5 flex flex-col gap-5 max-w-[1600px] mx-auto w-full">
      {/* Breadcrumb & Notification Info */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5 text-secondary font-medium">
          <span>Operaciones</span>
          <ChevronRight className="w-3.5 h-3.5" />
          <span>Control de Inventario</span>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-on-surface font-semibold">Prevención de Quiebres</span>
        </div>
        <div className="text-xs text-on-surface-variant flex items-center gap-2">
          <span className="font-semibold text-primary">
            Notificaciones por correo [Simulación SMTP]: ACTIVAS
          </span>
          <span className="hidden xl:inline text-outline-variant">|</span>
          <span className="hidden xl:inline font-mono">
            bodega.providencia@supermercadosandina.cl
          </span>
        </div>
      </div>

      {/* Executive Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-surface-container-lowest p-5 rounded-xl border border-outline-variant/25">
        <div className="max-w-3xl">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <span className="text-error">Módulo Preventivo de Reposición</span>
            <span className="text-outline-variant">·</span>
            <span className="text-on-surface-variant font-medium">SLA Reposición: 4 Horas</span>
          </div>
          <h1 className="font-display text-2xl font-bold text-on-surface tracking-tight mt-1">
            Centro de Alertas de Stock y Sugerencias de Abastecimiento
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Monitoreo preventivo de quiebres de existencias con cálculo automático de órdenes de compra al CD Lo Boza.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              const first = products[0];
              if (first) {
                setSelectedThresholdSkuId(first.id);
                setCustomMinStockValue(String(first.minStock));
              }
              setThresholdModalOpen(true);
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface-container-high text-on-surface text-xs font-semibold hover:bg-surface-container-highest transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4 text-secondary" />
            <span>Configurar Umbrales de Stock</span>
          </button>
          <button
            type="button"
            onClick={() => {
              alertProducts.forEach((p) => {
                const total = Math.round(p.stockSala + p.stockBodega);
                const suggested = p.suggestedReorderQty ?? Math.max(30, p.minStock * 2 - total);
                addOrUpdateOtiItem(p, suggested);
              });
              setOtiModalOpen(true);
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-colors shadow-sm cursor-pointer"
          >
            <ShoppingCart className="w-4 h-4" />
            <span>Generar Sugerencia de Reposición Masiva</span>
          </button>
        </div>
      </div>

      {/* 3 KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-surface-container-lowest p-5 rounded-xl border border-outline-variant/25 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider text-error font-semibold flex items-center gap-1.5">
              <AlertOctagon className="w-4 h-4" />
              Quiebres Inminentes (Prioridad Alta)
            </span>
            <span className="px-2 py-0.5 rounded-full bg-error text-on-error text-[11px] font-semibold">
              Urgente
            </span>
          </div>
          <div className="font-display text-3xl font-bold text-on-surface tabular-nums-mono">
            {highCount} productos
          </div>
          <div className="flex items-center justify-between text-xs bg-surface-container-low px-3 py-2 rounded-lg">
            <span className="text-error font-semibold">Tiempo est. quiebre: &lt; 6 horas</span>
            <span className="font-mono text-on-surface-variant">3 en Góndola</span>
          </div>
        </div>

        <div className="bg-surface-container-lowest p-5 rounded-xl border border-outline-variant/25 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider text-secondary font-semibold flex items-center gap-1.5">
              <TrendingDown className="w-4 h-4" />
              Bajo Stock Medio (Prioridad Media)
            </span>
            <span className="px-2 py-0.5 rounded-full bg-secondary-container text-on-secondary-container text-[11px] font-semibold">
              Atención
            </span>
          </div>
          <div className="font-display text-3xl font-bold text-on-surface tabular-nums-mono">
            {mediumCount} productos
          </div>
          <div className="flex items-center justify-between text-xs bg-surface-container-low px-3 py-2 rounded-lg">
            <span className="text-on-surface-variant font-medium">Menos de 2 días de rotación</span>
            <span className="font-mono text-on-surface-variant">Buffer 38%</span>
          </div>
        </div>

        <div className="bg-surface-container-lowest p-5 rounded-xl border border-outline-variant/25 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider text-primary font-semibold flex items-center gap-1.5">
              <Truck className="w-4 h-4" />
              Reposición en Camino desde CD
            </span>
            <span className="px-2 py-0.5 rounded-full bg-primary-container text-on-primary text-[11px] font-semibold">
              En Tránsito
            </span>
          </div>
          <div className="font-display text-3xl font-bold text-on-surface tabular-nums-mono">
            {dispatches.length} camiones
          </div>
          <div className="flex items-center justify-between text-xs bg-surface-container-low px-3 py-2 rounded-lg">
            <span className="text-primary font-semibold">
              Próximo arribo: {dispatches[0]?.eta || '15:30 hrs'}
            </span>
            <span className="font-mono text-on-surface-variant">
              {dispatches[0]?.otiRef || 'Ruta #R-402'}
            </span>
          </div>
        </div>
      </div>

      {/* Main Content: Interactive Table + Lateral Active Order */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left 8 cols */}
        <div className="xl:col-span-8 flex flex-col gap-5">
          <div className="bg-surface-container-lowest rounded-xl border border-outline-variant/25 overflow-hidden flex flex-col">
            <div className="p-4 bg-surface-container-low flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <h2 className="font-display text-base font-semibold text-on-surface">
                  Alertas Activas en Góndola y Bodega
                </h2>
                <span className="text-xs font-mono text-on-surface-variant">
                  · {alertProducts.length} activas
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-outline" />
                  <input
                    value={alertSearch}
                    onChange={(e) => setAlertSearch(e.target.value)}
                    placeholder="Filtrar SKU o Nombre..."
                    className="pl-8 pr-3 py-1.5 text-xs bg-surface-container-lowest rounded-lg text-on-surface placeholder:text-outline focus:outline-none focus:ring-1 focus:ring-primary w-44"
                  />
                </div>
                <select
                  value={priorityFilter}
                  onChange={(e) =>
                    setPriorityFilter(e.target.value as 'all' | 'high' | 'medium')
                  }
                  className="px-2.5 py-1.5 rounded-lg bg-surface-container-lowest text-xs text-on-surface font-medium focus:outline-none cursor-pointer"
                >
                  <option value="all">Todas las prioridades</option>
                  <option value="high">Solo Prioridad Alta</option>
                  <option value="medium">Solo Prioridad Media</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto w-full">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-container text-secondary text-[11px] font-semibold uppercase tracking-wider">
                    <th className="py-2.5 px-3.5">Prioridad</th>
                    <th className="py-2.5 px-3.5">Producto & SKU</th>
                    <th className="py-2.5 px-3.5">Categoría</th>
                    <th className="py-2.5 px-3.5">Stock vs Mín.</th>
                    <th className="py-2.5 px-3.5 text-right">Déficit</th>
                    <th className="py-2.5 px-3.5">Origen Alerta</th>
                    <th className="py-2.5 px-3.5 text-center">Notificado</th>
                    <th className="py-2.5 px-3.5 text-center">Acción Directa</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-container-low text-xs text-on-surface">
                  {alertProducts.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-on-surface-variant">
                        No hay alertas activas para el filtro seleccionado.
                      </td>
                    </tr>
                  ) : (
                    alertProducts.map((p) => {
                      const total = Math.round(p.stockSala + p.stockBodega);
                      const isZero = total === 0;
                      const isHigh = isZero || total < p.minStock * 0.25;
                      const deficit = total - p.minStock;
                      const pct = Math.min(100, Math.round((total / p.minStock) * 100));
                      const suggestedQty = p.suggestedReorderQty ?? Math.max(30, p.minStock * 2);

                      return (
                        <tr
                          key={p.id}
                          className={`transition-colors ${
                            isZero ? 'bg-error-container/15' : 'hover:bg-surface-container-low/60'
                          }`}
                        >
                          <td className="py-3 px-3.5 whitespace-nowrap">
                            {isZero ? (
                              <span className="inline-flex items-center px-2 py-1 rounded bg-error text-on-error text-[11px] font-semibold">
                                AGOTADO TOTAL
                              </span>
                            ) : isHigh ? (
                              <span className="inline-flex items-center px-2 py-1 rounded bg-error text-on-error text-[11px] font-semibold">
                                ALTA · Riesgo Quiebre
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2 py-1 rounded bg-secondary-container text-on-secondary-container text-[11px] font-semibold">
                                MEDIA · Rotación
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3.5">
                            <div className="font-semibold text-on-surface">{p.name}</div>
                            <div className="font-mono text-[11px] text-secondary">{p.sku}</div>
                          </td>
                          <td className="py-3 px-3.5 text-on-surface-variant font-medium">
                            {p.category}
                          </td>
                          <td className="py-3 px-3.5">
                            <div className="flex flex-col gap-1 w-24">
                              <div className="flex justify-between font-mono text-[11px]">
                                <span className={isHigh ? 'text-error font-bold' : 'font-semibold'}>
                                  {total} u
                                </span>
                                <span className="text-secondary">/ {p.minStock} u</span>
                              </div>
                              <div className="w-full bg-surface-container h-1.5 rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${
                                    isHigh ? 'bg-error' : 'bg-secondary'
                                  }`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          </td>
                          <td
                            className={`py-3 px-3.5 text-right font-mono font-bold tabular-nums-mono ${
                              isHigh ? 'text-error' : 'text-secondary'
                            }`}
                          >
                            {deficit} u
                          </td>
                          <td className="py-3 px-3.5">
                            <div className="font-medium text-on-surface">
                              {p.alertDate || 'Hoy, 11:00 hrs'}
                            </div>
                            <div className="text-[11px] text-secondary">
                              {p.alertSource || 'Monitor POS'}
                            </div>
                          </td>
                          <td className="py-3 px-3.5 text-center">
                            <button
                              type="button"
                              onClick={() => void simulateEmailAlert(p, 'Envío manual desde Alertas')}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-primary-fixed text-on-primary-fixed-variant hover:bg-primary hover:text-on-primary text-[11px] font-medium transition-colors cursor-pointer"
                              title="Simular envío de notificación por correo electrónico"
                            >
                              <MailCheck className="w-3.5 h-3.5" />
                              Simular Email
                            </button>
                          </td>
                          <td className="py-3 px-3.5 text-center">
                            <button
                              type="button"
                              onClick={() => addOrUpdateOtiItem(p, suggestedQty)}
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 w-full cursor-pointer transition-colors ${
                                isZero
                                  ? 'bg-error text-on-error hover:bg-on-error-container'
                                  : 'bg-primary-container text-on-primary hover:bg-primary'
                              }`}
                            >
                              <ArrowRight className="w-3.5 h-3.5" />
                              <span>Sugerir: {suggestedQty} u</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div className="p-3.5 bg-surface-container-low flex flex-wrap items-center justify-between text-xs text-on-surface-variant gap-2">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-primary" />
                <span>
                  Regla automática (HU-3):{' '}
                  <strong>Stock actual ≤ Stock mínimo configurado</strong> dispara alerta y correo simulado.
                </span>
              </div>
              <span className="font-mono text-secondary">Mostrando {alertProducts.length} alertas</span>
            </div>
          </div>

          {/* Analytics Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Velocidad de Consumo */}
            <div className="bg-surface-container-lowest p-4 rounded-xl border border-outline-variant/25 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="font-display text-sm font-semibold text-on-surface">
                  Velocidad de Consumo vs Reposición
                </span>
                <span className="font-mono text-[11px] text-secondary">Últimos 7 días</span>
              </div>
              <p className="text-xs text-on-surface-variant">
                Rotación promedio de 382 unidades diarias en categorías críticas.
              </p>
              <div className="w-full h-24 pt-2">
                <svg className="w-full h-full overflow-visible" viewBox="0 0 300 80">
                  <defs>
                    <linearGradient id="areaGradientAlerts" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="#005d42" stopOpacity="0.3" />
                      <stop offset="100%" stopColor="#005d42" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>
                  <line
                    stroke="#bdc9c1"
                    strokeDasharray="3 3"
                    strokeWidth="1"
                    x1="0"
                    x2="300"
                    y1="50"
                    y2="50"
                  />
                  <path
                    d="M0 65 Q 40 45, 80 52 T 160 30 T 240 40 T 300 15 L 300 80 L 0 80 Z"
                    fill="url(#areaGradientAlerts)"
                  />
                  <path
                    d="M0 65 Q 40 45, 80 52 T 160 30 T 240 40 T 300 15"
                    fill="none"
                    stroke="#005d42"
                    strokeWidth="2.5"
                  />
                  <circle cx="80" cy="52" r="3" fill="#ffffff" stroke="#005d42" strokeWidth="2" />
                  <circle cx="160" cy="30" r="3" fill="#ffffff" stroke="#005d42" strokeWidth="2" />
                  <circle cx="300" cy="15" r="4" fill="#005d42" />
                </svg>
              </div>
              <div className="flex justify-between text-[11px] text-secondary pt-1">
                <span>Lun</span>
                <span>Mar</span>
                <span>Mié</span>
                <span>Jue</span>
                <span>Vie</span>
                <span>Sáb</span>
                <span className="font-bold text-primary">Hoy (Pico)</span>
              </div>
            </div>

            {/* Logística CD Lo Boza */}
            <div className="bg-surface-container-lowest p-4 rounded-xl border border-outline-variant/25 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-display text-sm font-semibold text-on-surface">
                    Logística CD Lo Boza
                  </span>
                  <span className="px-2 py-0.5 rounded bg-primary-fixed text-on-primary-fixed-variant text-[11px] font-semibold">
                    Despacho Activo
                  </span>
                </div>
                <div className="mt-3 flex items-center gap-3">
                  <DispatchVisual />
                  <div className="flex flex-col">
                    <span className="text-xs font-semibold text-on-surface">
                      {dispatches[0]?.truckCode}
                    </span>
                    <span className="text-xs text-on-surface-variant">
                      Conductor: {dispatches[0]?.driver}
                    </span>
                    <span className="font-mono text-xs text-primary font-bold">
                      Llegada ETA: {dispatches[0]?.eta}
                    </span>
                  </div>
                </div>
              </div>
              <div className="bg-surface-container-low p-2.5 rounded-lg flex items-center justify-between text-xs">
                <span className="text-on-surface-variant">
                  Carga: <strong>{dispatches[0]?.bultos} bultos mixtos</strong>
                </span>
                <span className="text-primary font-semibold flex items-center gap-1">
                  <LocateFixed className="w-3.5 h-3.5" /> {dispatches[0]?.route}
                </span>
              </div>
            </div>
          </div>

          {/* Simulación de Notificaciones por Correo Electrónico (HU-3) */}
          <div className="bg-surface-container-lowest rounded-xl border border-outline-variant/25 p-4 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-primary-fixed text-on-primary-fixed flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-sm font-bold text-on-surface">
                      Bandeja de Notificaciones por Correo Electrónico
                    </h3>
                    <span className="px-2 py-0.5 rounded bg-secondary-container text-on-secondary-container text-[10px] font-semibold">
                      INTEGRACIÓN SIMULADA
                    </span>
                  </div>
                  <p className="text-[11px] text-on-surface-variant">
                    Registro automático de correos simulados cuando un producto alcanza o baja de su stock mínimo en POS o inventario.
                  </p>
                </div>
              </div>
              <span className="font-mono text-xs text-secondary">
                {emailLogs.length} envíos simulados
              </span>
            </div>

            <div className="flex flex-col divide-y divide-surface-container-low max-h-56 overflow-y-auto">
              {emailLogs.map((mail) => (
                <div key={mail.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-[11px] font-semibold text-primary">
                        {mail.sku}
                      </span>
                      <span className="font-semibold text-on-surface truncate">
                        {mail.subject}
                      </span>
                    </div>
                    <p className="text-[11px] text-on-surface-variant mt-0.5 truncate">
                      Para: {mail.recipients.join(', ')} · Gatillo: {mail.trigger}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono text-[11px] text-secondary">{mail.timestamp}</span>
                    <span className="px-2 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed text-[10px] font-semibold">
                      Simulado OK
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right 4 cols: Active OTI Summary */}
        <div className="xl:col-span-4">
          <div className="bg-surface-container-lowest p-5 rounded-xl border border-outline-variant/25 flex flex-col gap-4 sticky top-20">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-primary" />
                <span className="font-display text-base font-bold text-on-surface">
                  Orden Sugerida Activa
                </span>
              </div>
              <span className="px-2 py-0.5 rounded font-mono text-xs bg-surface-container-high text-on-surface font-bold">
                #OTI-2024-8812
              </span>
            </div>

            <div className="p-3 rounded-lg bg-surface-container-low flex flex-col gap-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-secondary">Origen:</span>
                <span className="font-semibold text-on-surface">Centro Distribución Lo Boza</span>
              </div>
              <div className="flex justify-between">
                <span className="text-secondary">Destino:</span>
                <span className="font-semibold text-on-surface">Sucursal Providencia #104</span>
              </div>
              <div className="flex justify-between">
                <span className="text-secondary">Cálculo:</span>
                <span className="text-primary font-semibold">Velocidad 7 días + Buffer 20%</span>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] uppercase tracking-wider text-secondary font-semibold">
                Detalle de SKUs a Reponer
              </span>
              <div className="flex flex-col divide-y divide-surface-container-low max-h-64 overflow-y-auto pr-1">
                {otiItems.length === 0 ? (
                  <p className="py-6 text-center text-xs text-on-surface-variant">
                    Selecciona productos de la tabla para armar la orden.
                  </p>
                ) : (
                  otiItems.map((item) => (
                    <div
                      key={item.productId}
                      className="py-2.5 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-on-surface truncate">{item.name}</div>
                        <div className="font-mono text-[11px] text-secondary">
                          {item.sku} ·{' '}
                          <span
                            className={
                              item.priority === 'Quiebre Activo'
                                ? 'text-error font-semibold'
                                : 'text-primary'
                            }
                          >
                            {item.priority}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateOtiItemQty(item.productId, item.qty - 10)}
                          className="w-6 h-6 rounded bg-surface-container hover:bg-surface-container-high flex items-center justify-center cursor-pointer"
                          aria-label="Restar 10"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-12 text-center font-mono font-bold tabular-nums-mono">
                          {item.qty} u
                        </span>
                        <button
                          type="button"
                          onClick={() => updateOtiItemQty(item.productId, item.qty + 10)}
                          className="w-6 h-6 rounded bg-surface-container hover:bg-surface-container-high flex items-center justify-center cursor-pointer"
                          aria-label="Sumar 10"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeOtiItem(item.productId)}
                          className="p-1 text-error hover:bg-error-container/40 rounded cursor-pointer"
                          aria-label="Eliminar de orden"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-surface-container flex flex-col gap-1.5">
              <div className="flex justify-between items-baseline text-xs">
                <span className="text-on-surface-variant font-medium">
                  Total Productos Seleccionados:
                </span>
                <span className="font-display font-bold text-on-surface">
                  {otiItems.length} SKUs
                </span>
              </div>
              <div className="flex justify-between items-baseline">
                <span className="text-xs text-on-surface-variant font-medium">
                  Volumen de Reposición:
                </span>
                <span className="font-mono text-xl font-bold text-primary tabular-nums-mono">
                  {totalOtiUnits} unidades
                </span>
              </div>
              <div className="flex justify-between items-baseline text-[11px] text-secondary pt-0.5">
                <span>Tiempo de surtido estimado CD:</span>
                <span>1 hr 20 min</span>
              </div>
            </div>

            <button
              type="button"
              disabled={otiItems.length === 0}
              onClick={() => setOtiModalOpen(true)}
              className="w-full py-3 px-4 rounded-xl bg-primary text-on-primary font-display text-sm font-semibold hover:bg-primary-container transition-colors shadow-md flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Aprobar y Enviar a Logística Central</span>
            </button>

            <p className="text-[11px] text-secondary text-center leading-snug">
              Esta acción reserva inmediatamente el stock en el CD Lo Boza y genera la guía de despacho electrónica automática.
            </p>
          </div>
        </div>
      </div>

      {/* Modal Confirmar OTI */}
      {otiModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setOtiModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-surface-container-lowest rounded-xl max-w-lg w-full p-6 shadow-2xl border border-outline-variant/30 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Truck className="w-5 h-5 text-primary" />
                <h3 className="font-display text-lg font-bold text-on-surface">
                  Confirmar Pedido a CD Lo Boza
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setOtiModalOpen(false)}
                className="p-1 rounded-lg text-secondary hover:bg-surface-container"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-surface-container-low rounded-lg flex items-center gap-2.5 text-xs text-on-surface">
              <CheckCircle2 className="w-5 h-5 text-primary shrink-0" />
              <span>
                Se reservarán las existencias en el Centro de Distribución Lo Boza para despacho en el próximo camión térmico.
              </span>
            </div>

            <div className="flex flex-col divide-y divide-surface-container-low text-xs">
              <div className="flex justify-between py-2">
                <span className="text-secondary">Sucursal Solicitante:</span>
                <span className="font-medium text-on-surface">Sucursal Providencia #104</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-secondary">Centro Distribuidor:</span>
                <span className="font-medium text-on-surface">CD Lo Boza · Nave 4 (Pudahuel)</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-secondary">SKUs Involucrados:</span>
                <span className="font-bold text-on-surface">{otiItems.length} productos críticos</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-secondary">Unidades Totales a despachar:</span>
                <span className="font-bold text-primary font-mono">{totalOtiUnits} unidades</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setOtiModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-surface-container-high text-on-surface text-xs font-semibold hover:bg-surface-container-highest cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmOti}
                className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container shadow-md cursor-pointer"
              >
                Confirmar y Emitir OTI
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Configurar Umbrales */}
      {thresholdModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setThresholdModalOpen(false)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const target = products.find((p) => p.id === selectedThresholdSkuId);
              const nextMin = Math.max(1, Number(customMinStockValue) || 1);
              if (target) {
                void updateProduct(target.id, { minStock: nextMin });
                const currentTotal = Math.round(target.stockSala + target.stockBodega);
                if (currentTotal <= nextMin) {
                  void simulateEmailAlert(
                    { ...target, minStock: nextMin },
                    'Actualización de umbral mínimo'
                  );
                }
              }
              setThresholdModalOpen(false);
            }}
            onClick={(e) => e.stopPropagation()}
            className="bg-surface-container-lowest rounded-xl max-w-md w-full p-5 shadow-2xl border border-outline-variant/30 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-on-surface">
                Configurar Stock Mínimo por Producto
              </h3>
              <button
                type="button"
                onClick={() => setThresholdModalOpen(false)}
                className="p-1 rounded hover:bg-surface-container"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="text-xs flex flex-col gap-3">
              <div>
                <label className="font-medium text-on-surface-variant block mb-1">
                  Producto del Catálogo
                </label>
                <select
                  value={selectedThresholdSkuId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setSelectedThresholdSkuId(id);
                    const found = products.find((p) => p.id === id);
                    if (found) setCustomMinStockValue(String(found.minStock));
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-surface-container-low text-on-surface font-medium"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (Stock actual: {Math.round(p.stockSala + p.stockBodega)} · Mín: {p.minStock})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-medium text-on-surface-variant block mb-1">
                  Nuevo Stock Mínimo Configurable ({products.find((p) => p.id === selectedThresholdSkuId)?.unitLabel || 'unid'})
                </label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={customMinStockValue}
                  onChange={(e) => setCustomMinStockValue(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-surface-container-low font-mono font-semibold"
                />
                <p className="text-[11px] text-on-surface-variant mt-1">
                  Si el stock actual queda ≤ al umbral configurado, el sistema genera automáticamente la alerta y un correo simulado.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setThresholdModalOpen(false)}
                className="px-3 py-2 rounded-lg bg-surface-container text-xs font-semibold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-primary-container text-on-primary text-xs font-semibold hover:bg-primary cursor-pointer"
              >
                Guardar Stock Mínimo
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
