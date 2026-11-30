import React, { useState } from 'react';
import { Package, Truck, Coffee, Sparkles, ShoppingBag, Wheat, ShieldCheck } from 'lucide-react';
import type { Product } from '../types/store';

export const BrandLogo: React.FC<{ variant?: 'dark' | 'light'; size?: 'sm' | 'md' }> = ({
  variant = 'dark',
  size = 'md',
}) => {
  const textColor = variant === 'light' ? 'text-on-primary' : 'text-on-surface';
  const dimColor = variant === 'light' ? 'text-primary-fixed' : 'text-primary';
  const iconH = size === 'sm' ? 'h-8 w-8' : 'h-9 w-9';

  return (
    <div className="flex items-center gap-2.5 shrink-0 select-none">
      <div
        className={`${iconH} rounded-lg bg-primary-container text-on-primary flex items-center justify-center shadow-sm`}
      >
        <svg viewBox="0 0 32 32" className="w-5 h-5" fill="none" aria-hidden="true">
          <path
            d="M6 22L13.5 9.5L17.5 16L21 11L26 22H6Z"
            fill="currentColor"
            fillOpacity="0.92"
          />
          <circle cx="22.5" cy="7.5" r="2.5" fill="#97f5cc" />
        </svg>
      </div>
      <div className="flex flex-col">
        <span className={`font-display font-bold tracking-tight leading-tight whitespace-nowrap ${size === 'sm' ? 'text-base' : 'text-lg'} ${textColor}`}>
          Andina<span className={dimColor}>Connect</span>
        </span>
      </div>
    </div>
  );
};

interface SafeImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackTitle?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = '',
  fallbackTitle,
  ...rest
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-surface-container text-on-surface-variant p-2 text-center ${className}`}
        role="img"
        aria-label={alt || fallbackTitle || 'Imagen de producto'}
      >
        <Package className="w-6 h-6 text-primary/70 mb-1" />
        {fallbackTitle && (
          <span className="text-[11px] font-medium leading-tight line-clamp-2">{fallbackTitle}</span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      {...rest}
    />
  );
};

export const ProductVisual: React.FC<{ product: Product; className?: string }> = ({
  product,
  className = 'w-full h-28',
}) => {
  if (product.image) {
    return (
      <SafeImage
        src={product.image}
        alt={product.name}
        fallbackTitle={product.name}
        className={`${className} object-cover`}
      />
    );
  }

  const paletteMap: Record<NonNullable<Product['visualKind']>, { bg: string; accent: string; label: string }> = {
    detergent: {
      bg: 'from-[#dce9ff] via-[#eff4ff] to-[#c9e6ff]',
      accent: 'text-tertiary',
      label: product.brand,
    },
    cola: {
      bg: 'from-[#213145] via-[#3f465c] to-[#0b1c30]',
      accent: 'text-error-container',
      label: 'Sin Azúcar 1.5L',
    },
    rice: {
      bg: 'from-[#eff4ff] to-[#dae2fd]',
      accent: 'text-primary',
      label: 'Grano Largo G2',
    },
    coffee: {
      bg: 'from-[#ffdad6]/60 to-[#eff4ff]',
      accent: 'text-error',
      label: 'Tradición 170g',
    },
    cheese: {
      bg: 'from-[#c9e6ff]/50 to-[#eff4ff]',
      accent: 'text-tertiary',
      label: 'Laminado 250g',
    },
    paper: {
      bg: 'from-[#eff4ff] to-[#97f5cc]/30',
      accent: 'text-primary',
      label: 'Pack 8 Rollos',
    },
    banana: {
      bg: 'from-[#97f5cc]/30 to-[#eff4ff]',
      accent: 'text-primary',
      label: 'PLU 4011',
    },
    flour: {
      bg: 'from-[#eff4ff] to-[#e5eeff]',
      accent: 'text-secondary',
      label: '1 kg',
    },
    avocado: { bg: 'from-[#eff4ff] to-[#dce9ff]', accent: 'text-primary', label: 'Hass' },
    milk: { bg: 'from-[#eff4ff] to-[#dce9ff]', accent: 'text-primary', label: '1L' },
    oil: { bg: 'from-[#eff4ff] to-[#dce9ff]', accent: 'text-primary', label: '1L' },
    bread: { bg: 'from-[#eff4ff] to-[#dce9ff]', accent: 'text-primary', label: '1kg' },
  };

  const style = paletteMap[product.visualKind ?? 'rice'];
  const isDark = product.visualKind === 'cola';

  return (
    <div
      className={`${className} bg-gradient-to-br ${style.bg} flex flex-col items-center justify-center relative overflow-hidden p-3`}
    >
      <div className={`rounded-xl p-2.5 ${isDark ? 'bg-white/10' : 'bg-surface-container-lowest/90'} shadow-sm`}>
        {product.visualKind === 'detergent' && <Sparkles className={`w-7 h-7 ${style.accent}`} />}
        {product.visualKind === 'cola' && <ShoppingBag className={`w-7 h-7 ${style.accent}`} />}
        {product.visualKind === 'coffee' && <Coffee className={`w-7 h-7 ${style.accent}`} />}
        {(product.visualKind === 'rice' || product.visualKind === 'flour') && (
          <Wheat className={`w-7 h-7 ${style.accent}`} />
        )}
        {(product.visualKind === 'cheese' || product.visualKind === 'paper' || product.visualKind === 'banana') && (
          <Package className={`w-7 h-7 ${style.accent}`} />
        )}
      </div>
      <span
        className={`mt-1.5 text-[11px] font-semibold tracking-tight ${
          isDark ? 'text-white/90' : 'text-on-surface-variant'
        }`}
      >
        {style.label}
      </span>
    </div>
  );
};

export const DispatchVisual: React.FC = () => (
  <div className="w-16 h-16 rounded-lg bg-gradient-to-br from-primary-fixed/40 to-tertiary-fixed/60 flex flex-col items-center justify-center shrink-0 text-primary shadow-sm">
    <Truck className="w-7 h-7" />
    <span className="text-[9px] font-mono font-bold mt-0.5 text-on-primary-fixed">CD-01</span>
  </div>
);

export const FiscalQrCode: React.FC = () => (
  <svg className="w-full h-full text-on-surface" fill="currentColor" viewBox="0 0 48 48" aria-label="Timbre Electrónico SII">
    <rect fill="none" height="16" rx="2" stroke="currentColor" strokeWidth="4" width="16" x="4" y="4" />
    <rect fill="currentColor" height="8" width="8" x="8" y="8" />
    <rect fill="none" height="16" rx="2" stroke="currentColor" strokeWidth="4" width="16" x="28" y="4" />
    <rect fill="currentColor" height="8" width="8" x="32" y="8" />
    <rect fill="none" height="16" rx="2" stroke="currentColor" strokeWidth="4" width="16" x="4" y="28" />
    <rect fill="currentColor" height="8" width="8" x="8" y="32" />
    <rect fill="currentColor" height="6" width="6" x="28" y="28" />
    <rect fill="currentColor" height="6" width="6" x="38" y="28" />
    <rect fill="currentColor" height="6" width="10" x="34" y="38" />
    <rect fill="currentColor" height="4" width="4" x="26" y="38" />
  </svg>
);

export const CertShieldIcon = ShieldCheck;
