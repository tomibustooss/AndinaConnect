import React, { useEffect, useRef, useState } from 'react';
import {
  Store,
  CloudCog,
  Building2,
  BadgeCheck,
  KeyRound,
  Eye,
  EyeOff,
  Lock,
  Headphones,
  ShieldCheck,
  ChevronDown,
  X,
  Phone,
} from 'lucide-react';
import { ASSETS, BRANCHES } from '../data/initialData';
import { useStore } from '../context/StoreContext';
import { BrandLogo, SafeImage } from '../components/BrandLogo';

export const LoginScreen: React.FC = () => {
  const { login, showToast } = useStore();

  const [branchId, setBranchId] = useState('104');
  const [email, setEmail] = useState('carolina.soto@supermercadosandina.cl');
  const [password, setPassword] = useState('Retail$2024Secure');
  const [showPwd, setShowPwd] = useState(false);
  const [rememberStation, setRememberStation] = useState(true);
  const [supportModalOpen, setSupportModalOpen] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        emailRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const passwordStrength = (() => {
    let score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    return score;
  })();

  const strengthLabel =
    passwordStrength >= 3 ? 'Seguridad Alta' : passwordStrength === 2 ? 'Seguridad Media' : 'Contraseña Débil';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      showToast('Credenciales requeridas', 'Ingresa tu correo corporativo y contraseña.', 'warning');
      return;
    }
    login(email.trim(), branchId);
  };

  return (
    <main className="min-h-screen w-full bg-surface flex items-center justify-center p-4 lg:p-8">
      <div className="w-full max-w-6xl mx-auto overflow-hidden rounded-xl shadow-xl bg-surface-container-lowest flex flex-col lg:flex-row border border-outline-variant/25">
        {/* Panel Izquierdo: Visual & Respaldo Operacional */}
        <div className="lg:w-5/12 bg-primary-container text-on-primary p-7 lg:p-8 flex flex-col justify-between relative overflow-hidden gap-6">
          <div className="relative z-10 flex flex-col gap-4">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center justify-center p-1.5 rounded-lg bg-surface-container-lowest/15">
                <Store className="w-5 h-5 text-inverse-primary" />
              </span>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-primary-fixed">
                Supermercados Andina S.A.
              </span>
            </div>

            <div className="pt-2">
              <span className="text-[11px] font-semibold uppercase tracking-widest text-primary-fixed-dim">
                Red Nacional de Distribución
              </span>
              <h2 className="font-display text-2xl font-bold text-on-primary mt-1 leading-tight">
                Gestión Integral de Cajas y Existencias
              </h2>
              <p className="text-sm text-primary-fixed-dim mt-2 leading-relaxed opacity-95">
                Plataforma centralizada de operaciones omnicanal, conciliación de punto de venta e inventario en tiempo real.
              </p>
            </div>
          </div>

          {/* Visual Contextual */}
          <div className="relative z-10 flex flex-col gap-3">
            <div className="relative rounded-lg overflow-hidden shadow-md">
              <SafeImage
                src={ASSETS.retailBanner}
                alt="Centro de distribución y sala de ventas Supermercados Andina"
                fallbackTitle="Supermercados Andina · Red Nacional"
                className="w-full h-44 object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-on-primary-fixed/90 via-on-primary-fixed/30 to-transparent" />
              <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between text-on-primary gap-2">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-primary-fixed-dim font-semibold">
                    Conexión SII Chile
                  </p>
                  <p className="font-display text-base font-semibold text-on-primary">
                    DTE 100% Sincronizado
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-primary/85 text-on-primary text-[11px] font-semibold whitespace-nowrap">
                  En Línea
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3 rounded-lg bg-surface-container-lowest/10">
                <span className="text-[11px] text-primary-fixed-dim block">Terminales Activos</span>
                <span className="font-display text-base font-bold text-on-primary tabular-nums-mono">
                  1.428 POS
                </span>
              </div>
              <div className="p-3 rounded-lg bg-surface-container-lowest/10">
                <span className="text-[11px] text-primary-fixed-dim block">Latencia Red</span>
                <span className="font-display text-base font-bold text-inverse-primary tabular-nums-mono">
                  14 ms (Chile)
                </span>
              </div>
            </div>
          </div>

          {/* Banner de Contingencia Offline */}
          <div className="relative z-10 rounded-lg bg-surface-container-lowest/15 p-3.5 flex items-start gap-3">
            <CloudCog className="w-5 h-5 text-inverse-primary shrink-0 mt-0.5" />
            <div>
              <h3 className="text-xs font-semibold text-on-primary">Contingencia SQLite Activa</h3>
              <p className="text-xs text-primary-fixed-dim mt-0.5 leading-snug">
                Sistema equipado con motor SQLite local para continuidad operacional ante cortes de fibra óptica o internet.
              </p>
            </div>
          </div>
        </div>

        {/* Panel Derecho: Formulario de Autenticación */}
        <div className="lg:w-7/12 p-7 lg:p-10 flex flex-col justify-between bg-surface-container-lowest">
          <div className="flex flex-col gap-5">
            <div className="flex items-center justify-between gap-4">
              <BrandLogo />
              <span className="text-xs font-medium text-primary">Portal Backoffice · POS #04</span>
            </div>

            <div>
              <h1 className="font-display text-2xl font-bold text-on-surface leading-tight">
                Portal Corporativo de Operaciones y Ventas
              </h1>
              <p className="text-sm text-on-surface-variant mt-1">
                Acceso seguro para administradores de sucursal, jefes de inventario y cajeros autorizados.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4 mt-1">
              {/* Sucursal */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="sucursal"
                  className="text-xs font-medium text-on-surface flex items-center justify-between"
                >
                  <span>Sucursal Operativa / Terminal</span>
                  <span className="text-[11px] text-on-surface-variant font-mono">
                    RUT 96.840.100-K
                  </span>
                </label>
                <div className="relative">
                  <Building2 className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none" />
                  <select
                    id="sucursal"
                    value={branchId}
                    onChange={(e) => setBranchId(e.target.value)}
                    className="w-full h-11 pl-10 pr-10 rounded-lg bg-surface-container-low text-on-surface text-sm appearance-none focus:outline-none focus:ring-2 focus:ring-primary focus:bg-surface-container-lowest transition-all cursor-pointer"
                  >
                    {BRANCHES.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none" />
                </div>
              </div>

              {/* Correo */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="email"
                  className="text-xs font-medium text-on-surface flex items-center justify-between"
                >
                  <span>Correo electrónico corporativo</span>
                  <span className="text-[11px] text-primary font-semibold font-mono">[F2] Usuario</span>
                </label>
                <div className="relative">
                  <BadgeCheck className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none" />
                  <input
                    ref={emailRef}
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full h-11 pl-10 pr-4 rounded-lg bg-surface-container-low text-on-surface text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:bg-surface-container-lowest transition-all"
                  />
                </div>
              </div>

              {/* Contraseña */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="password" className="text-xs font-medium text-on-surface">
                    Contraseña institucional
                  </label>
                  <span className="text-[11px] text-on-surface-variant">Mín. 8 caract. + Token</span>
                </div>
                <div className="relative">
                  <KeyRound className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none" />
                  <input
                    id="password"
                    type={showPwd ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full h-11 pl-10 pr-12 rounded-lg bg-surface-container-low text-on-surface text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:bg-surface-container-lowest transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    aria-label="Mostrar u ocultar contraseña"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface p-1 rounded cursor-pointer"
                  >
                    {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  {[0, 1, 2, 3].map((idx) => (
                    <div
                      key={idx}
                      className={`flex-1 h-1.5 rounded-full transition-colors ${
                        idx < passwordStrength ? 'bg-primary-container' : 'bg-surface-container'
                      }`}
                    />
                  ))}
                  <span className="text-[11px] text-primary font-semibold whitespace-nowrap">
                    {strengthLabel}
                  </span>
                </div>
              </div>

              {/* Recordar POS */}
              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberStation}
                    onChange={(e) => setRememberStation(e.target.checked)}
                    className="w-4 h-4 rounded accent-primary"
                  />
                  <span className="text-xs text-on-surface">
                    Recordar estación de trabajo POS #04
                  </span>
                </label>
                <span className="text-[11px] font-mono text-secondary">IP: 192.168.104.24</span>
              </div>

              {/* Submit */}
              <button
                type="submit"
                className="w-full h-12 mt-1 rounded-lg bg-primary-container hover:bg-primary active:scale-[0.99] text-on-primary font-display text-base font-semibold flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                <span>Iniciar Sesión en AndinaConnect</span>
              </button>
            </form>

            {/* Credenciales de Demostración DUOC UC */}
            <div className="rounded-xl bg-surface-container-low border border-outline-variant/30 p-3.5 flex flex-col gap-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-on-surface flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-primary" />
                  Credenciales de Demostración (DUOC UC · Sprint 1)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setBranchId('104');
                    setEmail('carolina.soto@supermercadosandina.cl');
                    setPassword('Retail$2024Secure');
                    showToast('Credenciales cargadas', 'Haz clic en Iniciar Sesión para ingresar.', 'info');
                  }}
                  className="px-2.5 py-1 rounded-md bg-primary-fixed text-on-primary-fixed font-semibold hover:bg-primary hover:text-on-primary transition-colors cursor-pointer"
                >
                  Cargar Demo
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono text-[11px] pt-1 border-t border-surface-container">
                <div>
                  <span className="text-secondary block font-sans">Correo Corporativo</span>
                  <span className="text-on-surface font-semibold break-all">
                    carolina.soto@supermercadosandina.cl
                  </span>
                </div>
                <div>
                  <span className="text-secondary block font-sans">Contraseña</span>
                  <span className="text-on-surface font-semibold">Retail$2024Secure</span>
                </div>
                <div>
                  <span className="text-secondary block font-sans">PIN Supervisor POS</span>
                  <span className="text-primary font-bold">1234</span>
                </div>
              </div>
            </div>

            <div className="text-center pt-1">
              <button
                type="button"
                onClick={() => setSupportModalOpen(true)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline cursor-pointer"
              >
                <Headphones className="w-4 h-4" />
                <span>¿Olvidó sus credenciales? Contacte a Mesa de Ayuda TI (+56 2 2890 4000)</span>
              </button>
            </div>
          </div>

          {/* Footer Certificaciones */}
          <div className="pt-5 mt-6 border-t border-surface-container flex flex-col sm:flex-row items-center justify-between gap-2 text-on-surface-variant text-[11px]">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-primary shrink-0" />
              <span>Conexión cifrada TLS 1.3 · Compatible con facturación electrónica SII Chile</span>
            </div>
            <span className="font-mono">SESIÓN FISCAL ID: #CL-8831</span>
          </div>
        </div>
      </div>

      {/* Modal Soporte TI */}
      {supportModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSupportModalOpen(false)}
        >
          <div
            className="bg-surface-container-lowest rounded-xl max-w-md w-full p-6 shadow-2xl border border-outline-variant/30 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-on-surface">
                Mesa de Ayuda TI · Recuperación de Acceso
              </h3>
              <button
                type="button"
                onClick={() => setSupportModalOpen(false)}
                className="p-1 rounded hover:bg-surface-container text-secondary"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-on-surface-variant">
              Para restablecer tu clave institucional o desbloquear un terminal POS, comunícate con Mesa Central TI:
            </p>
            <div className="p-3.5 rounded-xl bg-surface-container-low text-xs flex flex-col gap-1.5">
              <div className="flex justify-between">
                <span className="text-secondary">Teléfono Directo:</span>
                <span className="font-mono font-bold text-primary flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5" /> +56 2 2890 4000
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-secondary">Correo Soporte:</span>
                <span className="font-mono text-on-surface">mesati@supermercadosandina.cl</span>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setSupportModalOpen(false);
                  showToast('Solicitud enviada', 'Mesa de Ayuda TI responderá en menos de 5 minutos.', 'info');
                }}
                className="px-4 py-2 rounded-lg bg-primary-container text-on-primary text-xs font-semibold hover:bg-primary cursor-pointer"
              >
                Solicitar Desbloqueo Remoto
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
