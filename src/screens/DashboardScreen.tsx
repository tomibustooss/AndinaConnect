import React, { useMemo, useState } from 'react';
import {
  Cloud,
  CloudOff,
  History,
  DollarSign,
  TrendingUp,
  Warehouse,
  AlertTriangle,
  RefreshCw,
  ChevronRight,
  PieChart,
  Filter,
  Download,
  CreditCard,
  Banknote,
  Save,
  ArrowRight,
  PackageX,
  Truck,
  CheckCircle2,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { downloadCsv, formatClp } from '../utils/formatters';

type PeriodKey = 'today' | 'yesterday' | 'week';

export const DashboardScreen: React.FC = () => {
  const {
    userName,
    isOffline,
    lastSyncLabel,
    products,
    transactions,
    pendingSyncs,
    dailySalesTotal,
    dailyTxCount,
    setActiveScreen,
    syncAllPending,
    showToast,
  } = useStore();

  const [period, setPeriod] = useState<PeriodKey>('today');
  const [txFilter, setTxFilter] = useState<'all' | 'Sincronizada (SII)' | 'Pendiente Local'>('all');
  const [syncingBtn, setSyncingBtn] = useState(false);

  const periodStats = useMemo(() => {
    if (period === 'yesterday') {
      return {
        sales: 16156120,
        delta: '+6.4%',
        txCount: 1108,
        curvePath:
          'M 0,138 C 60,130 110,115 170,102 C 230,90 280,108 340,72 C 400,45 450,82 520,56 C 580,38 640,42 700,34',
        areaPath:
          'M 0,138 C 60,130 110,115 170,102 C 230,90 280,108 340,72 C 400,45 450,82 520,56 C 580,38 640,42 700,34 L 700,150 L 0,150 Z',
        progressPct: 71,
        subtitle: 'vs anteayer · 1.108 transacc.',
      };
    }
    if (period === 'week') {
      return {
        sales: 112840500,
        delta: '+11.8%',
        txCount: 7820,
        curvePath:
          'M 0,128 C 70,118 120,88 180,82 C 240,76 290,92 350,48 C 410,28 460,55 530,30 C 590,20 650,24 700,16',
        areaPath:
          'M 0,128 C 70,118 120,88 180,82 C 240,76 290,92 350,48 C 410,28 460,55 530,30 C 590,20 650,24 700,16 L 700,150 L 0,150 Z',
        progressPct: 86,
        subtitle: 'vs semana anterior · 7.820 transacc.',
      };
    }
    return {
      sales: dailySalesTotal,
      delta: '+14.2%',
      txCount: dailyTxCount,
      curvePath:
        'M 0,140 C 60,135 100,105 160,95 C 220,85 270,115 330,60 C 390,20 440,75 510,40 C 570,15 630,30 700,20',
      areaPath:
        'M 0,140 C 60,135 100,105 160,95 C 220,85 270,115 330,60 C 390,20 440,75 510,40 C 570,15 630,30 700,20 L 700,150 L 0,150 Z',
      progressPct: 78,
      subtitle: `vs ayer · ${dailyTxCount.toLocaleString('es-CL')} transacc.`,
    };
  }, [period, dailySalesTotal, dailyTxCount]);

  const criticalProducts = useMemo(
    () =>
      products
        .filter((p) => p.stockSala + p.stockBodega <= p.minStock)
        .sort((a, b) => a.stockSala + a.stockBodega - (b.stockSala + b.stockBodega)),
    [products]
  );

  const inventorySummary = useMemo(() => {
    const salaUnits = products.reduce((sum, p) => sum + Math.round(p.stockSala), 0);
    const bodegaUnits = products.reduce((sum, p) => sum + Math.round(p.stockBodega), 0);
    const totalUnits = Math.max(1, salaUnits + bodegaUnits);
    const salaPct = Math.round((salaUnits / totalUnits) * 100);
    return {
      skuCount: products.length,
      salaUnits,
      bodegaUnits,
      salaPct,
      bodegaPct: 100 - salaPct,
    };
  }, [products]);

  const categoryBreakdown = useMemo(() => {
    const groups = [
      {
        name: 'Lácteos & Frescos',
        match: (c: string) => c === 'Lácteos' || c === 'Frutas & Verduras' || c === 'Fiambrería',
        colorClass: 'bg-primary',
        stroke: '#005d42',
      },
      {
        name: 'Abarrotes',
        match: (c: string) => c === 'Abarrotes',
        colorClass: 'bg-tertiary-container',
        stroke: '#0070a0',
      },
      {
        name: 'Limpieza & Bebidas',
        match: (c: string) => c === 'Limpieza' || c === 'Bebidas & Licores',
        colorClass: 'bg-secondary',
        stroke: '#565e74',
      },
      {
        name: 'Panadería',
        match: (c: string) => c === 'Panadería',
        colorClass: 'bg-primary-fixed-dim',
        stroke: '#7bd8b1',
      },
    ];

    const values = groups.map((g) => {
      const valClp = products
        .filter((p) => g.match(p.category))
        .reduce((sum, p) => sum + Math.round((p.stockSala + p.stockBodega) * p.priceClp), 0);
      return { ...g, valClp };
    });

    const grandTotal = Math.max(1, values.reduce((s, v) => s + v.valClp, 0));
    let offset = 0;
    return values.map((v) => {
      const pctNum = Math.round((v.valClp / grandTotal) * 100);
      const dashLen = Number(((v.valClp / grandTotal) * 87.96).toFixed(2));
      const currentOffset = offset;
      offset -= dashLen;
      return {
        ...v,
        pctNum,
        dashArray: `${dashLen} 100`,
        dashOffset: currentOffset.toFixed(2),
      };
    });
  }, [products]);

  const zeroStockCount = useMemo(
    () => products.filter((p) => p.stockSala + p.stockBodega === 0).length,
    [products]
  );

  const pendingAmountTotal = useMemo(
    () => pendingSyncs.reduce((sum, p) => sum + p.totalClp, 0),
    [pendingSyncs]
  );

  const filteredTx = useMemo(() => {
    if (txFilter === 'all') return transactions.slice(0, 6);
    return transactions.filter((tx) => tx.syncStatus === txFilter).slice(0, 6);
  }, [transactions, txFilter]);

  const handleQuickSync = async () => {
    setSyncingBtn(true);
    await new Promise((r) => setTimeout(r, 700));
    await syncAllPending();
    setSyncingBtn(false);
  };

  const handleExportCsv = () => {
    downloadCsv(
      'andina-transacciones-hoy.csv',
      ['Folio', 'Documento', 'Hora', 'Caja', 'Operador', 'Medio Pago', 'Total CLP', 'Estado Sync'],
      transactions.map((t) => [
        t.folio,
        t.docType,
        t.time,
        t.register,
        t.cashier,
        t.paymentMethod,
        t.totalClp,
        t.syncStatus,
      ])
    );
    showToast('Archivo CSV exportado', 'Registro de transacciones descargado.', 'success');
  };

  return (
    <div className="px-5 py-4 flex flex-col gap-5 max-w-[1440px] mx-auto w-full">
      {/* Banner Operativo y Bienvenida */}
      <section className="bg-surface-container-lowest p-5 rounded-xl border border-outline-variant/25 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="font-display text-xl font-semibold text-on-surface">
              Buen día, {userName}
            </h1>
            <span className="text-xs font-medium text-primary">
              Turno Mañana · Cajas 01 a 08 operativas
            </span>
          </div>
          <div className="flex items-center gap-4 text-on-surface-variant text-xs flex-wrap">
            <div className="flex items-center gap-1.5">
              {isOffline ? (
                <CloudOff className="w-4 h-4 text-error" />
              ) : (
                <Cloud className="w-4 h-4 text-primary" />
              )}
              <span>
                Conectividad Central:{' '}
                <strong className={isOffline ? 'text-error' : 'text-on-surface'}>
                  {isOffline ? 'Offline (IndexedDB Local)' : 'Online'}
                </strong>{' '}
                {isOffline
                  ? '(Enlace interrumpido)'
                  : '(Backend Express + SII Simulado)'}
              </span>
            </div>
            <span className="text-outline-variant">·</span>
            <div className="flex items-center gap-1.5">
              <History className="w-4 h-4 text-tertiary" />
              <span>
                Última sync automática:{' '}
                <span className="font-mono font-medium text-on-surface">{lastSyncLabel}</span>
              </span>
            </div>
          </div>
        </div>

        {/* Selector de Período */}
        <div className="flex items-center gap-1 bg-surface-container-low p-1 rounded-xl self-start lg:self-auto">
          {(
            [
              { id: 'today', label: 'Hoy (Tiempo Real)' },
              { id: 'yesterday', label: 'Ayer' },
              { id: 'week', label: 'Esta Semana' },
            ] as { id: PeriodKey; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPeriod(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                period === tab.id
                  ? 'bg-surface-container-lowest text-primary font-semibold shadow-sm'
                  : 'text-secondary hover:text-on-surface hover:bg-surface-container'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>

      {/* 4 Tarjetas KPI Principales */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* KPI 1: Total Ventas */}
        <div className="bg-surface-container-lowest p-5 rounded-xl border border-outline-variant/25 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-secondary">
              Total Ventas del Día
            </span>
            <div className="w-8 h-8 rounded-lg bg-surface-container-high flex items-center justify-center text-primary">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="font-display text-2xl font-bold text-on-surface tabular-nums-mono">
              {formatClp(periodStats.sales)}{' '}
              <span className="text-xs font-sans font-medium text-secondary">CLP</span>
            </div>
            <div className="flex items-center gap-2 mt-1.5">
              <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-primary">
                <TrendingUp className="w-3.5 h-3.5" />
                {periodStats.delta}
              </span>
              <span className="text-xs text-on-surface-variant">{periodStats.subtitle}</span>
            </div>
          </div>
          <div className="w-full bg-surface-container h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-primary h-full rounded-full transition-all"
              style={{ width: `${periodStats.progressPct}%` }}
            />
          </div>
        </div>

        {/* KPI 2: Catálogo Registrado */}
        <div className="bg-surface-container-lowest p-5 rounded-xl border border-outline-variant/25 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-secondary">
              Inventario Activo Sucursal
            </span>
            <div className="w-8 h-8 rounded-lg bg-secondary-container flex items-center justify-center text-on-secondary-fixed">
              <Warehouse className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="font-display text-2xl font-bold text-on-surface tabular-nums-mono">
              {inventorySummary.skuCount}{' '}
              <span className="text-xs font-sans font-medium text-secondary">SKUs monitoreados</span>
            </div>
            <div className="flex items-center justify-between text-xs text-on-surface-variant mt-1.5 tabular-nums-mono">
              <span>{inventorySummary.salaUnits} unid en sala</span>
              <span>·</span>
              <span>{inventorySummary.bodegaUnits} bodega</span>
            </div>
          </div>
          <div className="flex w-full h-1.5 rounded-full overflow-hidden bg-surface-container">
            <div
              className="bg-primary-container h-full transition-all"
              style={{ width: `${inventorySummary.salaPct}%` }}
            />
            <div
              className="bg-secondary h-full transition-all"
              style={{ width: `${inventorySummary.bodegaPct}%` }}
            />
          </div>
        </div>

        {/* KPI 3: Stock Crítico */}
        <div className="bg-surface-container-lowest p-5 rounded-xl border border-outline-variant/25 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-secondary">
              Stock Crítico en Sala
            </span>
            <div className="w-8 h-8 rounded-lg bg-error-container flex items-center justify-center text-error">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="font-display text-2xl font-bold text-error tabular-nums-mono">
                {criticalProducts.length}
              </span>
              <span className="text-sm font-semibold text-secondary">SKUs</span>
              <span className="text-xs font-semibold text-error">· Atención</span>
            </div>
            <p className="text-xs text-on-surface-variant mt-1.5">
              {zeroStockCount} productos agotados sin existencias en sala
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveScreen('alerts')}
            className="inline-flex items-center justify-between text-primary hover:text-on-primary-fixed-variant text-xs font-semibold py-1 cursor-pointer"
          >
            <span>Ver alertas de reposición</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* KPI 4: Pendientes de Sync */}
        <div className="bg-surface-container-lowest p-5 rounded-xl border border-outline-variant/25 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-secondary">
              Pendientes de Sync
            </span>
            <div className="w-8 h-8 rounded-lg bg-tertiary-fixed flex items-center justify-center text-tertiary">
              <RefreshCw className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="font-display text-2xl font-bold text-tertiary tabular-nums-mono">
                {pendingSyncs.length}
              </span>
              <span className="text-sm font-semibold text-secondary">transacc.</span>
            </div>
            <div className="text-xs text-on-surface-variant mt-1.5 flex items-center justify-between">
              <span>Retenido en POS:</span>
              <strong className="font-mono text-on-surface">{formatClp(pendingAmountTotal)} CLP</strong>
            </div>
          </div>
          <button
            type="button"
            disabled={syncingBtn}
            onClick={handleQuickSync}
            className={`w-full py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              pendingSyncs.length === 0
                ? 'bg-surface-container text-primary'
                : 'bg-primary-container text-on-primary hover:bg-primary'
            }`}
          >
            {syncingBtn ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Sincronizando con SII...</span>
              </>
            ) : pendingSyncs.length === 0 ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Todo Sincronizado</span>
              </>
            ) : (
              <>
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Sincronizar ahora</span>
              </>
            )}
          </button>
        </div>
      </section>

      {/* Sección Gráficas de Venta y Categorías */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
        {/* Gráfico Horario de Ventas */}
        <div className="lg:col-span-2 bg-surface-container-lowest p-5 rounded-xl border border-outline-variant/25 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-on-surface">
                Curva de Flujo de Venta Diaria
              </h2>
              <p className="text-xs text-on-surface-variant">
                Picos de facturación por hora vs. promedio histórico sucursal (08:00 - 20:00 hrs)
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-on-surface-variant shrink-0">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-primary" />
                Período Activo
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-outline-variant rounded" />
                Promedio
              </span>
            </div>
          </div>

          <div className="w-full h-48 py-1">
            <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 700 160">
              <defs>
                <linearGradient id="salesGrad" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#047857" stopOpacity="0.24" />
                  <stop offset="100%" stopColor="#047857" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              <line stroke="#eff4ff" strokeWidth="1.5" x1="0" x2="700" y1="30" y2="30" />
              <line stroke="#eff4ff" strokeWidth="1.5" x1="0" x2="700" y1="75" y2="75" />
              <line stroke="#eff4ff" strokeWidth="1.5" x1="0" x2="700" y1="120" y2="120" />
              <path
                d="M 0,135 Q 120,110 240,95 T 480,75 T 700,55"
                fill="none"
                stroke="#bdc9c1"
                strokeDasharray="4 4"
                strokeWidth="2"
              />
              <path d={periodStats.areaPath} fill="url(#salesGrad)" />
              <path
                d={periodStats.curvePath}
                fill="none"
                stroke="#005d42"
                strokeLinecap="round"
                strokeWidth="3"
              />
              <circle cx="330" cy="60" fill="#ffffff" r="4.5" stroke="#005d42" strokeWidth="3" />
              <circle cx="510" cy="40" fill="#ffffff" r="4.5" stroke="#005d42" strokeWidth="3" />
            </svg>
          </div>

          <div className="grid grid-cols-7 text-center text-[11px] text-on-surface-variant pt-2">
            <span>08:00</span>
            <span>10:00</span>
            <span>12:00</span>
            <span className="text-primary font-semibold">14:00 (Peak 1)</span>
            <span>16:00</span>
            <span className="text-primary font-semibold">18:00 (Peak 2)</span>
            <span>20:00</span>
          </div>
        </div>

        {/* Distribución por Categoría */}
        <div className="bg-surface-container-lowest p-5 rounded-xl border border-outline-variant/25 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h2 className="font-display text-base font-semibold text-on-surface">
                Valorización por Categoría
              </h2>
              <p className="text-xs text-on-surface-variant">Stock en tiempo real por grupo</p>
            </div>
            <PieChart className="w-5 h-5 text-secondary" />
          </div>

          <div className="flex items-center justify-center my-3">
            <div className="relative w-36 h-36 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                <circle cx="18" cy="18" fill="none" r="14" stroke="#eff4ff" strokeWidth="4.5" />
                {categoryBreakdown.map((cat) => (
                  <circle
                    key={cat.name}
                    cx="18"
                    cy="18"
                    fill="none"
                    r="14"
                    stroke={cat.stroke}
                    strokeDasharray={cat.dashArray}
                    strokeDashoffset={cat.dashOffset}
                    strokeWidth="4.5"
                  />
                ))}
              </svg>
              <div className="absolute flex flex-col items-center">
                <span className="text-[10px] uppercase tracking-wider text-secondary font-semibold">
                  Top Grupo
                </span>
                <span className="font-display text-xs font-bold text-primary text-center px-1">
                  {[...categoryBreakdown].sort((a, b) => b.valClp - a.valClp)[0]?.name.split(' ')[0]}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-1.5 text-xs">
            {categoryBreakdown.map((cat) => (
              <div
                key={cat.name}
                className="flex items-center justify-between py-1 px-1.5 rounded hover:bg-surface-container-low transition-colors"
              >
                <div className="flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${cat.colorClass}`} />
                  <span className="text-on-surface">{cat.name}</span>
                </div>
                <span className="font-mono font-semibold text-on-surface tabular-nums-mono">
                  {cat.pctNum}%{' '}
                  <span className="text-secondary font-normal">({formatClp(cat.valClp)})</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Fila Dual: Transacciones en Tiempo Real + Alertas de Bodega */}
      <section className="grid grid-cols-1 xl:grid-cols-3 gap-4 items-start">
        {/* Tabla: Últimas Transacciones */}
        <div className="xl:col-span-2 bg-surface-container-lowest p-5 rounded-xl border border-outline-variant/25 flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-on-surface">
                Últimas Transacciones en Tienda
              </h2>
              <p className="text-xs text-on-surface-variant">
                Monitoreo fiscal directo con SII y buffer de resguardo local
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-surface-container-low text-xs">
                <Filter className="w-3.5 h-3.5 text-secondary" />
                <select
                  value={txFilter}
                  onChange={(e) =>
                    setTxFilter(e.target.value as 'all' | 'Sincronizada (SII)' | 'Pendiente Local')
                  }
                  className="bg-transparent text-on-surface text-xs font-medium focus:outline-none cursor-pointer"
                >
                  <option value="all">Todas</option>
                  <option value="Sincronizada (SII)">Sincronizada (SII)</option>
                  <option value="Pendiente Local">Pendiente Local</option>
                </select>
              </div>
              <button
                type="button"
                onClick={handleExportCsv}
                className="px-2.5 py-1.5 rounded-lg bg-surface-container-low text-secondary hover:text-on-surface hover:bg-surface-container text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV</span>
              </button>
            </div>
          </div>

          <div className="w-full overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-surface-container-low text-secondary text-[11px] font-semibold uppercase tracking-wider">
                  <th className="py-2.5 px-3 rounded-l-lg">Folio / Documento</th>
                  <th className="py-2.5 px-3">Hora</th>
                  <th className="py-2.5 px-3">Caja / Operador</th>
                  <th className="py-2.5 px-3">Medio Pago</th>
                  <th className="py-2.5 px-3 text-right">Total CLP</th>
                  <th className="py-2.5 px-3 text-center rounded-r-lg">Estado Sync</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-container-low text-xs">
                {filteredTx.map((tx) => {
                  const isPending = tx.syncStatus === 'Pendiente Local';
                  return (
                    <tr
                      key={tx.id}
                      className={`hover:bg-surface-container-low/80 transition-colors ${
                        isPending ? 'bg-secondary-container/20' : ''
                      }`}
                    >
                      <td className="py-3 px-3">
                        <div className="font-mono font-semibold text-on-surface">{tx.folio}</div>
                        <div
                          className={`text-[11px] ${
                            isPending ? 'text-tertiary font-semibold' : 'text-secondary'
                          }`}
                        >
                          {tx.docType}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-on-surface-variant font-mono">{tx.time}</td>
                      <td className="py-3 px-3">
                        <div className="text-on-surface font-medium">{tx.register}</div>
                        <div className="text-[11px] text-secondary">{tx.cashier}</div>
                      </td>
                      <td className="py-3 px-3">
                        <span className="inline-flex items-center gap-1.5 text-on-surface font-medium">
                          {tx.paymentMethod === 'Efectivo' ? (
                            <Banknote className="w-3.5 h-3.5 text-tertiary" />
                          ) : (
                            <CreditCard className="w-3.5 h-3.5 text-primary" />
                          )}
                          {tx.paymentMethod}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-semibold text-on-surface tabular-nums-mono">
                        {formatClp(tx.totalClp)}
                      </td>
                      <td className="py-3 px-3 text-center">
                        {isPending ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container text-[11px] font-semibold">
                            <Save className="w-3 h-3" />
                            Pendiente Local
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed text-[11px] font-semibold">
                            Sincronizada (SII)
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between pt-1 text-xs text-on-surface-variant">
            <span>
              Mostrando {filteredTx.length} de {dailyTxCount.toLocaleString('es-CL')} ventas hoy
            </span>
            <button
              type="button"
              onClick={() => setActiveScreen('sync')}
              className="text-primary hover:text-on-primary-fixed-variant font-semibold flex items-center gap-1 cursor-pointer"
            >
              <span>Ver registro completo de auditoría</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Widget: Alertas Inmediatas de Bodega */}
        <div className="bg-surface-container-lowest p-5 rounded-xl border border-outline-variant/25 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <PackageX className="w-5 h-5 text-error" />
              <h3 className="font-display text-base font-semibold text-on-surface">
                Alertas de Bodega
              </h3>
            </div>
            <span className="px-2 py-0.5 rounded bg-error text-on-error text-[11px] font-semibold">
              Crítico
            </span>
          </div>
          <p className="text-xs text-on-surface-variant">
            Productos con stock inferior al umbral de seguridad para el turno actual:
          </p>

          <div className="flex flex-col gap-2.5">
            {criticalProducts.slice(0, 3).map((item) => {
              const total = item.stockSala + item.stockBodega;
              const pct = Math.min(100, Math.round((total / item.minStock) * 100));
              return (
                <div
                  key={item.id}
                  className="p-3 rounded-lg bg-surface-container-low flex flex-col gap-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-on-surface truncate">
                      {item.name}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-error-container text-on-error-container font-mono text-[11px] font-bold shrink-0">
                      {total} {item.unitLabel}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-on-surface-variant text-[11px]">
                    <span className="font-mono">{item.sku}</span>
                    <span>
                      Mínimo bodega: <strong className="text-on-surface">{item.minStock}</strong>
                    </span>
                  </div>
                  <div className="w-full bg-surface-container h-1.5 rounded-full overflow-hidden">
                    <div className="bg-error h-full rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setActiveScreen('alerts')}
            className="w-full py-2.5 px-3 rounded-lg bg-surface-container text-on-surface hover:bg-surface-container-high text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Truck className="w-4 h-4 text-primary" />
            <span>Solicitar Transferencia de Bodega Central</span>
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-2 flex flex-col sm:flex-row items-center justify-between text-on-surface-variant text-xs gap-1">
        <span>AndinaConnect POS Enterprise · Supermercados Andina S.A. (Prototipo DUOC UC)</span>
        <span className="font-mono">Estación POS-SCL-104 · IndexedDB + SII Simulado</span>
      </footer>
    </div>
  );
};
