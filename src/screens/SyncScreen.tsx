import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  X,
  Router,
  RefreshCw,
  Gauge,
  HardDrive,
  Send,
  Banknote,
  CloudOff,
  ClipboardList,
  Shield,
  ShieldCheck,
  XCircle,
  Clock,
  Timer,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatClp } from '../utils/formatters';

export const SyncScreen: React.FC = () => {
  const {
    browserOnline,
    simulatedOffline,
    isOffline,
    setIsOffline,
    autoSyncCountdown,
    pendingSyncs,
    syncedHistory,
    syncAllPending,
    syncSinglePending,
    showToast,
  } = useStore();

  const [bannerVisible, setBannerVisible] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncProgress, setSyncProgress] = useState(0);

  const pendingAmount = useMemo(
    () => pendingSyncs.reduce((sum, p) => sum + p.totalClp, 0),
    [pendingSyncs]
  );

  const handleManualSync = async () => {
    if (isSyncing) return;
    if (isOffline) {
      showToast(
        'No se puede sincronizar en Modo Offline',
        'Desactiva primero el interruptor de simulación de corte de red.',
        'error'
      );
      return;
    }
    if (pendingSyncs.length === 0) {
      showToast('Cola sincronizada', 'No existen boletas pendientes en el buffer SQLite.', 'info');
      return;
    }

    setIsSyncing(true);
    setSyncProgress(15);
    const steps = [35, 65, 90, 100];
    for (const pct of steps) {
      await new Promise((r) => setTimeout(r, 220));
      setSyncProgress(pct);
    }
    await syncAllPending();
    setIsSyncing(false);
    setSyncProgress(0);
    setBannerVisible(true);
  };

  return (
    <div className="flex flex-col w-full">
      {/* Top Notification Banner */}
      {bannerVisible && (
        <div className="w-full bg-primary-container text-on-primary px-5 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 rounded-full bg-surface-container-lowest/20 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5 text-on-primary" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-display text-sm font-bold">Sincronización operativa</span>
                <span className="text-xs text-primary-fixed font-semibold">
                  · {isOffline ? 'En espera de enlace WAN' : 'SII Conectado'}
                </span>
              </div>
              <p className="text-xs text-on-primary/90 truncate">
                {syncedHistory.length + 25} transacciones conciliadas con Casa Central y Servicio de Impuestos Internos (SII).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setBannerVisible(false)}
            className="p-1.5 rounded-lg hover:bg-surface-container-lowest/20 text-on-primary transition-colors cursor-pointer"
            aria-label="Cerrar aviso"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="p-5 flex flex-col gap-5 max-w-[1440px] mx-auto w-full">
        {/* Simulator & Telemetry Control Center */}
        <div className="rounded-xl bg-surface-container-lowest p-5 border border-outline-variant/25 flex flex-col gap-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Router className="w-7 h-7 text-primary shrink-0" />
              <div>
                <div className="text-[11px] uppercase tracking-wider text-secondary font-semibold">
                  Panel de Alta Disponibilidad · Resiliencia Local
                </div>
                <h1 className="font-display text-2xl font-bold text-on-surface">
                  Simulador de Contingencia de Red
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                  browserOnline
                    ? 'bg-primary-fixed text-on-primary-fixed'
                    : 'bg-error-container text-on-error-container'
                }`}
              >
                Navegador: {browserOnline ? 'Con Red Real' : 'Sin Red Real'}
              </span>
              <div
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold ${
                  isOffline
                    ? 'bg-error-container text-error'
                    : 'bg-surface-container-high text-primary'
                }`}
              >
                <span
                  className={`w-2.5 h-2.5 rounded-full ${isOffline ? 'bg-error' : 'bg-primary'}`}
                />
                <span>
                  {isOffline
                    ? 'MODO OFFLINE ACTIVO (IndexedDB Persistente)'
                    : 'CONECTADO A CENTRAL ANDINA'}
                </span>
              </div>
            </div>
          </div>

          {/* Toggle Card + Manual Sync + 10s Auto-Sync Countdown */}
          <div className="rounded-xl bg-surface-container-low p-5 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
            <div className="flex flex-col gap-2 max-w-2xl">
              <div className="flex items-center gap-3">
                <label className="relative inline-flex items-center cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={simulatedOffline}
                    onChange={(e) => setIsOffline(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-14 h-7 bg-surface-container-highest rounded-full peer peer-checked:bg-error after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-surface-container-lowest after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:after:translate-x-7" />
                </label>
                <div>
                  <span className="font-display text-sm font-semibold text-on-surface block">
                    Simular Pérdida de Conexión a Internet / Fallo Fibra Óptica
                  </span>
                  <span
                    className={`text-xs ${
                      isOffline ? 'text-error font-semibold' : 'text-on-surface-variant'
                    }`}
                  >
                    {!browserOnline
                      ? 'El navegador detectó pérdida real de conectividad (navigator.onLine = false). Guardando en IndexedDB.'
                      : simulatedOffline
                        ? 'Modo contingencia simulado activo: ventas se guardan en IndexedDB y sobreviven recargas (F5).'
                        : 'Activa el interruptor o desconecta tu red real para verificar persistencia IndexedDB y auto-sync a los 10s.'}
                  </span>
                </div>
              </div>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                Durante cortes de red, <strong className="text-on-surface">AndinaConnect</strong> guarda cada venta en <strong className="text-primary">IndexedDB</strong> con clave de idempotencia única para evitar duplicados o descuentos dobles. Al recuperar conexión estable por <strong>10 segundos</strong>, sincroniza automáticamente.
              </p>
            </div>

            <div className="flex flex-col gap-2 w-full lg:w-auto shrink-0">
              <button
                type="button"
                disabled={isSyncing}
                onClick={handleManualSync}
                className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-primary-container text-on-primary text-xs font-semibold hover:bg-primary shadow-sm transition-all cursor-pointer disabled:opacity-70"
              >
                <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>
                  {isSyncing
                    ? 'Sincronizando con Central...'
                    : 'Forzar Sincronización Manual Inmediata'}
                </span>
              </button>

              {!isOffline && autoSyncCountdown !== null && !isSyncing && (
                <div className="flex flex-col gap-1 w-full p-2 rounded-lg bg-tertiary-fixed/60">
                  <div className="flex justify-between items-center text-[11px] text-on-tertiary-fixed font-semibold">
                    <span className="flex items-center gap-1">
                      <Timer className="w-3.5 h-3.5" />
                      Estabilidad de red (auto-sync):
                    </span>
                    <span className="font-mono font-bold">{autoSyncCountdown}s / 10s</span>
                  </div>
                  <div className="w-full bg-surface-container-lowest h-1.5 rounded-full overflow-hidden">
                    <div
                      className="bg-tertiary h-full transition-all duration-500"
                      style={{ width: `${Math.min(100, (10 - autoSyncCountdown) * 10)}%` }}
                    />
                  </div>
                </div>
              )}

              {isSyncing && (
                <div className="flex flex-col gap-1 w-full">
                  <div className="flex justify-between text-[11px] text-on-surface-variant">
                    <span>Handshake SII / Reenviando IndexedDB...</span>
                    <span className="font-mono font-bold text-primary">{syncProgress}%</span>
                  </div>
                  <div className="w-full bg-surface-container-high h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-primary h-full transition-all duration-200"
                      style={{ width: `${syncProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 4 Diagnostic Health Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl bg-surface-container-lowest p-4 border border-outline-variant/25 flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between text-secondary">
                <span className="text-[11px] uppercase tracking-wider font-semibold">
                  Latencia Central
                </span>
                <Gauge className={`w-4 h-4 ${isOffline ? 'text-error' : 'text-primary'}`} />
              </div>
              <div>
                <div className="flex items-baseline gap-1">
                  <span className="font-display text-2xl font-bold text-on-surface tabular-nums-mono">
                    {isOffline ? '---' : '14'}
                  </span>
                  {!isOffline && <span className="text-xs text-on-surface-variant">ms</span>}
                </div>
                <p
                  className={`text-xs flex items-center gap-1 font-medium mt-1 ${
                    isOffline ? 'text-error' : 'text-primary'
                  }`}
                >
                  {isOffline ? (
                    <>
                      <XCircle className="w-3.5 h-3.5" /> Desconectado de Central
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" /> Servidor Santiago DC1 OK
                    </>
                  )}
                </p>
              </div>
              <div className="w-full bg-surface-container-high h-1 rounded-full overflow-hidden">
                <div
                  className={`h-full ${isOffline ? 'bg-error w-full' : 'bg-primary w-[15%]'}`}
                />
              </div>
            </div>

            <div className="rounded-xl bg-surface-container-lowest p-4 border border-outline-variant/25 flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between text-secondary">
                <span className="text-[11px] uppercase tracking-wider font-semibold">
                  Almacenamiento Local
                </span>
                <HardDrive className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-baseline gap-1">
                  <span className="font-display text-2xl font-bold text-on-surface tabular-nums-mono">
                    IndexedDB
                  </span>
                </div>
                <p className="text-xs text-on-surface-variant mt-1">
                  Persistencia local ante recarga F5
                </p>
              </div>
              <div className="flex items-center justify-between text-[11px] text-secondary">
                <span>Idempotencia Activa</span>
                <span className="text-primary font-semibold">Sin duplicados</span>
              </div>
            </div>

            <div className="rounded-xl bg-surface-container-lowest p-4 border border-outline-variant/25 flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between text-secondary">
                <span className="text-[11px] uppercase tracking-wider font-semibold">
                  Cola de Salida
                </span>
                <Send className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-baseline gap-1.5">
                  <span className="font-display text-2xl font-bold text-tertiary tabular-nums-mono">
                    {pendingSyncs.length}
                  </span>
                  <span className="text-xs text-on-surface-variant">boletas</span>
                </div>
                <p className="text-xs text-on-surface-variant mt-1">
                  En IndexedDB esperando sync
                </p>
              </div>
              <div className="flex items-center gap-1 text-[11px] text-tertiary font-semibold">
                <Clock className="w-3.5 h-3.5" />
                <span>
                  {autoSyncCountdown !== null
                    ? `Auto-sync en ${autoSyncCountdown}s`
                    : 'Auto-sync a 10s de red estable'}
                </span>
              </div>
            </div>

            <div className="rounded-xl bg-surface-container-lowest p-4 border border-outline-variant/25 flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between text-secondary">
                <span className="text-[11px] uppercase tracking-wider font-semibold">
                  Monto Acumulado Cola
                </span>
                <Banknote className="w-4 h-4" />
              </div>
              <div>
                <div className="font-mono text-2xl font-bold text-on-surface tabular-nums-mono">
                  {formatClp(pendingAmount)}
                </div>
                <p className="text-xs text-on-surface-variant mt-1">
                  Total asegurado en contingencia
                </p>
              </div>
              <div className="flex items-center justify-between text-[11px] text-secondary">
                <span>Moneda: CLP</span>
                <span className="font-semibold text-on-surface">Exento Riesgo</span>
              </div>
            </div>
          </div>
        </div>

        {/* Offline Warning Banner */}
        {isOffline && (
          <div className="rounded-xl bg-error-container text-on-error-container p-4 border border-error/30 flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <CloudOff className="w-7 h-7 text-error shrink-0" />
              <div>
                <h2 className="font-display text-sm font-bold text-error">
                  Canal WAN / Fibra Óptica Desconectado
                </h2>
                <p className="text-xs text-on-error-container mt-0.5">
                  El sistema opera en aislamiento controlado. Las ventas se almacenan de forma persistente en IndexedDB (sobreviven recargas) con llave idempotente.
                </p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full bg-error text-on-error text-[11px] font-semibold shrink-0">
              MODO OFFLINE SEGURO
            </span>
          </div>
        )}

        {/* Pending Offline Transactions Table */}
        <div className="rounded-xl bg-surface-container-lowest p-5 border border-outline-variant/25 flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-lg bg-surface-container-high flex items-center justify-center text-on-surface">
                <ClipboardList className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-base font-bold text-on-surface">
                    Ventas Pendientes de Sincronización
                  </h2>
                  <span className="px-2 py-0.5 rounded-full bg-secondary-container text-on-secondary-container text-[11px] font-semibold tabular-nums-mono">
                    {pendingSyncs.length} en cola
                  </span>
                </div>
                <p className="text-xs text-on-surface-variant">
                  Boletas almacenadas en IndexedDB a la espera de confirmación y timbraje SII [Simulado].
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                showToast(
                  'Cola verificada',
                  `${pendingSyncs.length} registros verificados en IndexedDB local.`,
                  'info'
                )
              }
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-low hover:bg-surface-container text-on-surface text-xs font-semibold cursor-pointer self-start sm:self-auto"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Actualizar Cola</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-surface-container-low text-secondary text-[11px] font-semibold uppercase tracking-wider">
                  <th className="py-2.5 px-3.5">Folio Local</th>
                  <th className="py-2.5 px-3.5">Hora de Venta</th>
                  <th className="py-2.5 px-3.5">Caja POS</th>
                  <th className="py-2.5 px-3.5">Cajero</th>
                  <th className="py-2.5 px-3.5 text-right">Total CLP</th>
                  <th className="py-2.5 px-3.5 text-center">Artículos</th>
                  <th className="py-2.5 px-3.5">Estado de Envío</th>
                  <th className="py-2.5 px-3.5 text-center">Intentos</th>
                  <th className="py-2.5 px-3.5 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-container-low text-xs text-on-surface">
                {pendingSyncs.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-on-surface-variant">
                      No hay transacciones pendientes. Todas las boletas han sido conciliadas con el SII.
                    </td>
                  </tr>
                ) : (
                  pendingSyncs.map((row) => (
                    <tr key={row.id} className="hover:bg-surface-container-low/70 transition-colors">
                      <td className="py-3 px-3.5">
                        <span className="font-mono font-bold text-on-surface block">
                          {row.localFolio}
                        </span>
                        <span className="text-[11px] text-on-surface-variant font-mono">
                          Hash: {row.hash}
                        </span>
                      </td>
                      <td className="py-3 px-3.5">
                        <span className="font-medium block">{row.time}</span>
                        <span className="text-[11px] text-on-surface-variant">{row.dayLabel}</span>
                      </td>
                      <td className="py-3 px-3.5 font-semibold">{row.register}</td>
                      <td className="py-3 px-3.5 font-medium">{row.cashier}</td>
                      <td className="py-3 px-3.5 text-right font-mono font-bold tabular-nums-mono">
                        {formatClp(row.totalClp)}
                      </td>
                      <td className="py-3 px-3.5 text-center">{row.itemsCount} ítems</td>
                      <td className="py-3 px-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                            row.status.includes('Sincronizando')
                              ? 'bg-surface-container-high text-tertiary font-semibold'
                              : 'bg-secondary-container text-on-secondary-container'
                          }`}
                        >
                          {row.status}
                        </span>
                      </td>
                      <td className="py-3 px-3.5 text-center font-mono">{row.attempts}</td>
                      <td className="py-3 px-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => syncSinglePending(row.id)}
                          className="px-3 py-1 rounded-lg bg-surface-container-high hover:bg-surface-container text-primary text-xs font-semibold transition-colors cursor-pointer"
                        >
                          Reintentar
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Dual Layout: History of Synced Sales & Protocol */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Synced History (8 cols) */}
          <div className="lg:col-span-8 rounded-xl bg-surface-container-lowest p-5 border border-outline-variant/25 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-lg bg-primary-fixed flex items-center justify-center text-on-primary-fixed">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-on-surface">
                    Ventas Sincronizadas Recientemente
                  </h2>
                  <p className="text-xs text-on-surface-variant">
                    Últimas transacciones conciliadas con Folio y Timbre SII autorizado.
                  </p>
                </div>
              </div>
              <span className="text-xs text-secondary font-mono">
                {syncedHistory.length} registros recientes
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-surface-container-low text-secondary text-[11px] font-semibold uppercase tracking-wider">
                    <th className="py-2.5 px-3">Folio SII Oficial</th>
                    <th className="py-2.5 px-3">Folio Local</th>
                    <th className="py-2.5 px-3">Hora Sync</th>
                    <th className="py-2.5 px-3 text-right">Total CLP</th>
                    <th className="py-2.5 px-3">Estado</th>
                    <th className="py-2.5 px-3">Cód. Autorización SII</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-container-low text-xs text-on-surface">
                  {syncedHistory.map((item) => (
                    <tr key={item.id} className="hover:bg-surface-container-low/60 transition-colors">
                      <td className="py-3 px-3">
                        <span className="font-mono font-bold text-primary block">
                          {item.siiFolio}
                        </span>
                        <span className="text-[11px] text-on-surface-variant">{item.docType}</span>
                      </td>
                      <td className="py-3 px-3 font-mono text-on-surface-variant">
                        {item.localFolio}
                      </td>
                      <td className="py-3 px-3">
                        <span className="font-medium block">{item.syncTime}</span>
                        <span className="text-[11px] text-secondary">{item.relativeTime}</span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold tabular-nums-mono">
                        {formatClp(item.totalClp)}
                      </td>
                      <td className="py-3 px-3">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed text-[11px] font-semibold">
                          Completado
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <span className="font-mono bg-surface-container-high px-2 py-0.5 rounded text-on-surface text-[11px]">
                          {item.authCode}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Supervisor Contingency Protocol (4 cols) */}
          <div className="lg:col-span-4 rounded-xl bg-surface-container-low p-5 border border-outline-variant/25 flex flex-col justify-between gap-4">
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-tertiary" />
                <h2 className="font-display text-sm font-bold text-on-surface">
                  Protocolo para Supervisores
                </h2>
              </div>
              <p className="text-xs text-on-surface-variant">
                Instructivo de actuación en caso de corte masivo de telecomunicaciones en sala de ventas.
              </p>

              <div className="flex flex-col gap-2.5 pt-1">
                {[
                  {
                    n: 1,
                    title: 'Persistencia IndexedDB local',
                    desc: 'Las ventas offline se almacenan en IndexedDB del navegador, manteniéndose intactas incluso tras recargar la página.',
                    bg: 'bg-primary text-on-primary',
                  },
                  {
                    n: 2,
                    title: 'Auto-sync tras 10s estables',
                    desc: 'Al recuperar conexión real o desactivar la simulación, espera 10 segundos de estabilidad y sincroniza automáticamente.',
                    bg: 'bg-tertiary text-on-tertiary',
                  },
                  {
                    n: 3,
                    title: 'Idempotencia anti-duplicados',
                    desc: 'Cada venta lleva un identificador único para impedir transacciones duplicadas y evitar descuentos dobles de inventario.',
                    bg: 'bg-secondary-container text-on-secondary-container',
                  },
                ].map((step) => (
                  <div
                    key={step.n}
                    className="flex items-start gap-2.5 p-3 rounded-lg bg-surface-container-lowest border border-outline-variant/20"
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${step.bg}`}
                    >
                      {step.n}
                    </span>
                    <div>
                      <span className="text-xs font-semibold text-on-surface block">
                        {step.title}
                      </span>
                      <p className="text-[11px] text-on-surface-variant mt-0.5 leading-snug">
                        {step.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-lg bg-surface-container-lowest p-3 border border-outline-variant/20 flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5 text-on-surface-variant">
                <ShieldCheck className="w-4 h-4 text-primary" />
                <span>
                  Cert SII [Simulado]: <strong>Válido</strong>
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  showToast('Mesa TI Anexo 4040', 'Soporte prioritario notificado.', 'info')
                }
                className="text-tertiary font-semibold hover:underline cursor-pointer"
              >
                Anexo 4040 Mesa TI
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
