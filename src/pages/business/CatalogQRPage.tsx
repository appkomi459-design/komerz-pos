import React, { useState, useRef, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  QrCode,
  Link2,
  Copy,
  CheckCheck,
  Download,
  Share2,
  ExternalLink,
  Store,
  Eye,
  Smartphone,
  Globe,
  MessageCircle,
  Save,
  ChevronDown,
  Search,
  Check,
  Palette,
  Upload,
  X,
  Clock,
  ChevronLeft,
  ChevronRight,
  Images,
} from 'lucide-react';
import { useBusiness } from '@/contexts/BusinessContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { uploadBusinessAsset } from '@/services/storage';
import { CATALOG_THEMES, getCatalogTheme, type CatalogThemeId } from '@/utils/catalogThemes';
import { COUNTRIES } from '@/utils/formatters';

const DIAL_CODES: Record<string, string> = {
  BO: '+591',
  BR: '+55',
  PY: '+595',
  UY: '+598',
  PE: '+51',
  EC: '+593',
  PA: '+507',
  SV: '+503',
  CO: '+57',
  MX: '+52',
  CL: '+56',
  AR: '+54',
  DO: '+1',
  GT: '+502',
  CR: '+506',
  HN: '+504',
  NI: '+505',
  US: '+1',
  ES: '+34',
  PT: '+351',
  FR: '+33',
  IT: '+39',
  DE: '+49',
  GB: '+44',
  CH: '+41',
  NL: '+31',
  BE: '+32',
  IE: '+353',
  AT: '+43',
  SE: '+46',
};

const PHONE_COUNTRIES = COUNTRIES.filter((c) => DIAL_CODES[c.code]).map((c) => ({
  code: c.code,
  name: c.name,
  dial: DIAL_CODES[c.code],
}));

export const CatalogQRPage: React.FC = () => {
  const { activeBusiness, updateActiveBusiness, currentRole, activeMembership } = useBusiness();
  const { user } = useAuth();
  const isCashier = currentRole === 'cashier';
  const [sellerWhatsapp, setSellerWhatsapp] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [selectedCountryCode, setSelectedCountryCode] = useState('BO');
  const [localPhone, setLocalPhone] = useState('');
  const [isCountryOpen, setIsCountryOpen] = useState(false);
  const [countrySearch, setCountrySearch] = useState('');
  const [savingPhone, setSavingPhone] = useState(false);
  const [phoneStatus, setPhoneStatus] = useState<'idle' | 'saved' | 'error'>('idle');

  // Diseño y portada del catálogo (múltiples fotos animadas)
  interface CoverSlideDraft {
    id: string;
    preview: string;
    file?: File;
    url?: string;
  }
  const MAX_COVER_SLIDES = 6;
  const [catalogTheme, setCatalogTheme] = useState<CatalogThemeId>('minimarket');
  const [catalogHeadline, setCatalogHeadline] = useState('');
  const [coverSlides, setCoverSlides] = useState<CoverSlideDraft[]>([]);
  const [coverIntervalSec, setCoverIntervalSec] = useState<number>(7);
  const [previewSlideIdx, setPreviewSlideIdx] = useState(0);
  const [savingDesign, setSavingDesign] = useState(false);
  const [designStatus, setDesignStatus] = useState<'idle' | 'saved' | 'error'>('idle');
  const [designErrorMsg, setDesignErrorMsg] = useState('');

  const qrRef = useRef<SVGSVGElement>(null);
  const countryDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (countryDropdownRef.current && !countryDropdownRef.current.contains(e.target as Node)) {
        setIsCountryOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!isCashier || !activeMembership?.id) {
      setSellerWhatsapp('');
      return;
    }
    supabase
      .from('business_members')
      .select('whatsapp_phone')
      .eq('id', activeMembership.id)
      .maybeSingle()
      .then(({ data }) => {
        setSellerWhatsapp((data as { whatsapp_phone?: string | null } | null)?.whatsapp_phone || '');
      });
  }, [isCashier, activeMembership?.id]);

  useEffect(() => {
    const raw = (isCashier ? sellerWhatsapp : activeBusiness?.phone || '').trim();
    const defaultCode =
      activeBusiness?.country && DIAL_CODES[activeBusiness.country]
        ? activeBusiness.country
        : 'BO';

    if (!raw) {
      setSelectedCountryCode(defaultCode);
      setLocalPhone('');
      setPhoneStatus('idle');
      return;
    }

    const normalized = raw.startsWith('+') ? raw : `+${raw}`;
    // Buscar el prefijo más largo que coincida
    const sortedByDialLen = [...PHONE_COUNTRIES].sort((a, b) => b.dial.length - a.dial.length);
    const matched =
      sortedByDialLen.find(
        (c) => c.code === defaultCode && normalized.startsWith(c.dial)
      ) || sortedByDialLen.find((c) => normalized.startsWith(c.dial));

    if (matched) {
      setSelectedCountryCode(matched.code);
      setLocalPhone(normalized.slice(matched.dial.length).trim());
    } else {
      setSelectedCountryCode(defaultCode);
      setLocalPhone(raw.replace(/^\+/, ''));
    }
    setPhoneStatus('idle');
  }, [activeBusiness?.id, activeBusiness?.phone, activeBusiness?.country, isCashier, sellerWhatsapp]);

  useEffect(() => {
    if (!activeBusiness) return;
    setCatalogTheme(getCatalogTheme(activeBusiness.catalog_theme).id);
    setCatalogHeadline(activeBusiness.catalog_headline || '');

    const storedImgs = Array.isArray(activeBusiness.cover_images)
      ? activeBusiness.cover_images.filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
      : [];
    const initialUrls =
      storedImgs.length > 0
        ? storedImgs
        : activeBusiness.cover_url
        ? [activeBusiness.cover_url]
        : [];

    setCoverSlides(
      initialUrls.slice(0, MAX_COVER_SLIDES).map((u, idx) => ({
        id: `existing_${idx}_${u.slice(-12)}`,
        preview: u,
        url: u,
      }))
    );
    setCoverIntervalSec(
      Math.max(2, Math.min(60, Number(activeBusiness.cover_interval_seconds || 7)))
    );
    setPreviewSlideIdx(0);
    setDesignStatus('idle');
    setDesignErrorMsg('');
  }, [
    activeBusiness?.id,
    activeBusiness?.catalog_theme,
    activeBusiness?.catalog_headline,
    activeBusiness?.cover_url,
    activeBusiness?.cover_images,
    activeBusiness?.cover_interval_seconds,
  ]);

  // Auto-avance animado de la vista previa cuando hay más de 1 foto
  useEffect(() => {
    if (coverSlides.length <= 1) {
      setPreviewSlideIdx(0);
      return;
    }
    const sec = Math.max(2, Math.min(60, Number(coverIntervalSec) || 7));
    const timer = window.setInterval(() => {
      setPreviewSlideIdx((prev) => (prev + 1) % coverSlides.length);
    }, sec * 1000);
    return () => window.clearInterval(timer);
  }, [coverSlides.length, coverIntervalSec]);

  const handleCoverChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (files.length === 0) return;

    setCoverSlides((prev) => {
      const available = MAX_COVER_SLIDES - prev.length;
      if (available <= 0) return prev;
      const toAdd = files.slice(0, available).map((file, idx) => ({
        id: `new_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 7)}`,
        preview: URL.createObjectURL(file),
        file,
      }));
      return [...prev, ...toAdd];
    });
    setDesignStatus('idle');
    e.target.value = '';
  };

  const handleRemoveCoverSlide = (id: string) => {
    setCoverSlides((prev) => {
      const next = prev.filter((s) => s.id !== id);
      if (previewSlideIdx >= next.length) setPreviewSlideIdx(0);
      return next;
    });
    setDesignStatus('idle');
  };

  const handleMoveCoverSlide = (index: number, direction: -1 | 1) => {
    setCoverSlides((prev) => {
      const targetIdx = index + direction;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(targetIdx, 0, item);
      return copy;
    });
    setDesignStatus('idle');
  };

  const handleSaveDesign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBusiness) return;
    setSavingDesign(true);
    setDesignStatus('idle');
    setDesignErrorMsg('');

    try {
      const uploadedUrls: string[] = [];
      for (const slide of coverSlides) {
        if (slide.file) {
          const { url, error: uploadErr } = await uploadBusinessAsset(slide.file, 'covers', 'cover');
          if (uploadErr) throw uploadErr;
          if (url) uploadedUrls.push(url);
        } else if (slide.url) {
          uploadedUrls.push(slide.url);
        }
      }

      const safeInterval = Math.max(2, Math.min(60, Math.round(Number(coverIntervalSec) || 7)));
      const nextCoverUrl = uploadedUrls[0] || null;

      const { error } = await updateActiveBusiness({
        cover_url: nextCoverUrl,
        cover_images: uploadedUrls,
        cover_interval_seconds: safeInterval,
        catalog_theme: catalogTheme,
        catalog_headline: catalogHeadline.trim() || null,
      });

      if (error) {
        if (/column|schema cache/i.test(error.message || '')) {
          const fallback = await updateActiveBusiness({
            cover_url: nextCoverUrl,
            catalog_theme: catalogTheme,
            catalog_headline: catalogHeadline.trim() || null,
          });
          if (fallback.error) throw fallback.error;
          throw new Error(
            'Se guardó la portada principal, pero falta ejecutar la migración SQL de múltiples portadas en Supabase.'
          );
        }
        throw error;
      }

      setCoverSlides(
        uploadedUrls.map((u, idx) => ({
          id: `saved_${idx}_${u.slice(-12)}`,
          preview: u,
          url: u,
        }))
      );
      setCoverIntervalSec(safeInterval);
      setDesignStatus('saved');
      setTimeout(() => setDesignStatus('idle'), 3500);
    } catch (err: any) {
      setDesignStatus('error');
      setDesignErrorMsg(err?.message || 'Error al guardar el diseño');
    } finally {
      setSavingDesign(false);
    }
  };

  const selectedPhoneCountry =
    PHONE_COUNTRIES.find((c) => c.code === selectedCountryCode) || PHONE_COUNTRIES[0];

  const filteredPhoneCountries = PHONE_COUNTRIES.filter(
    (c) =>
      c.name.toLowerCase().includes(countrySearch.toLowerCase()) ||
      c.dial.includes(countrySearch) ||
      c.code.toLowerCase().includes(countrySearch.toLowerCase())
  );

  const handleSavePhone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBusiness) return;
    setSavingPhone(true);
    setPhoneStatus('idle');
    const digits = localPhone.replace(/\D/g, '');
    const fullPhone = digits ? `${selectedPhoneCountry.dial}${digits}` : '';

    if (isCashier && activeMembership?.id) {
      const { error } = await supabase
        .from('business_members')
        .update({ whatsapp_phone: fullPhone || null })
        .eq('id', activeMembership.id);
      setSavingPhone(false);
      if (error) {
        setPhoneStatus('error');
      } else {
        setSellerWhatsapp(fullPhone);
        setPhoneStatus('saved');
        setTimeout(() => setPhoneStatus('idle'), 3000);
      }
      return;
    }

    const { error } = await updateActiveBusiness({
      phone: fullPhone || (null as unknown as string),
    });
    setSavingPhone(false);
    if (error) {
      setPhoneStatus('error');
    } else {
      setPhoneStatus('saved');
      setTimeout(() => setPhoneStatus('idle'), 3000);
    }
  };

  const catalogUrl = activeBusiness
    ? isCashier && user?.id
      ? `${window.location.origin}/c/${activeBusiness.id}/${user.id}`
      : `${window.location.origin}/c/${activeBusiness.id}`
    : '';

  const inStoreOrderUrl = activeBusiness
    ? isCashier && user?.id
      ? `${window.location.origin}/visor/${activeBusiness.id}/${user.id}`
      : `${window.location.origin}/visor/${activeBusiness.id}`
    : '';
  const [copiedInStore, setCopiedInStore] = useState(false);
  const inStoreQrRef = useRef<SVGSVGElement>(null);

  const handleCopyInStore = async () => {
    if (!inStoreOrderUrl) return;
    try {
      await navigator.clipboard.writeText(inStoreOrderUrl);
      setCopiedInStore(true);
      setTimeout(() => setCopiedInStore(false), 2500);
    } catch {}
  };

  const handleDownloadInStoreQR = () => {
    if (!inStoreQrRef.current) return;
    const svg = inStoreQrRef.current;
    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const img = new Image();
    img.onload = () => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 512, 512);
      ctx.drawImage(img, 32, 32, 448, 448);
      const link = document.createElement('a');
      link.download = `qr-mesa-tienda-${activeBusiness?.name || 'komerz'}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    };
    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)));
  };

  const handleCopy = async () => {
    if (!catalogUrl) return;
    try {
      await navigator.clipboard.writeText(catalogUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // fallback
      const ta = document.createElement('textarea');
      ta.value = catalogUrl;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleDownloadQR = () => {
    if (!qrRef.current) return;
    const svg = qrRef.current;
    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const size = 512;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const img = new Image();
    const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    img.onload = () => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, size, size);
      ctx.drawImage(img, 0, 0, size, size);
      URL.revokeObjectURL(url);
      const pngUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = pngUrl;
      a.download = `qr-catalogo-${activeBusiness?.name ?? 'negocio'}.png`;
      a.click();
    };
    img.src = url;
  };

  const handleShare = async () => {
    if (!catalogUrl) return;
    if (navigator.share) {
      await navigator.share({
        title: `Catálogo de ${activeBusiness?.name ?? 'mi negocio'}`,
        text: `¡Visita nuestro catálogo de productos!`,
        url: catalogUrl,
      });
    } else {
      handleCopy();
    }
  };

  const handleOpenCatalog = () => {
    if (catalogUrl) window.open(catalogUrl, '_blank');
  };

  if (!activeBusiness) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-slate-500 dark:text-zinc-400 text-sm font-bold">
          Selecciona un negocio para ver tu catálogo QR.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-600 to-purple-600 flex items-center justify-center text-white shadow-lg shadow-indigo-600/20">
            <QrCode className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-zinc-100 tracking-tight">
              QR Catálogo
            </h1>
            <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium">
              Comparte tu tienda en línea con clientes
            </p>
          </div>
        </div>
        <button
          onClick={handleOpenCatalog}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-xs font-black uppercase tracking-wider shadow-lg shadow-indigo-500/30 hover:shadow-xl hover:scale-[1.02] transition-all active:scale-95 cursor-pointer"
        >
          <Eye className="w-4 h-4" />
          Ver Catálogo
        </button>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">

        {/* COLUMNA IZQUIERDA: QR PEDIDOS EN TIENDA / MESA (Primero, con mismo estilo + tiendita al medio) + Info y Guía */}
        <div className="flex flex-col gap-4">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-sky-200 dark:border-sky-800/60 shadow-sm p-6 flex flex-col items-center gap-5">
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center gap-2">
                <QrCode className="w-4 h-4 text-sky-600" />
                <span className="text-xs font-black uppercase tracking-wider text-sky-700 dark:text-sky-400">
                  QR Pedidos en Tienda / Mesa (Sin WhatsApp)
                </span>
              </div>
              <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
                Directo a Órdenes
              </span>
            </div>

            {/* QR Display con tiendita al medio */}
            <div className="relative">
              <div className="p-5 bg-white rounded-3xl shadow-xl ring-1 ring-sky-200">
                <QRCodeSVG
                  ref={inStoreQrRef}
                  value={inStoreOrderUrl || 'https://komerz.app'}
                  size={200}
                  level="H"
                  includeMargin={false}
                  fgColor="#0c4a6e"
                  bgColor="#ffffff"
                />
              </div>
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-10 h-10 rounded-xl bg-white shadow-md flex items-center justify-center ring-1 ring-sky-100">
                  <Store className="w-5 h-5 text-sky-600" />
                </div>
              </div>
            </div>

            <p className="text-[11px] text-slate-500 dark:text-zinc-400 font-bold text-center">
              El cliente escanea desde su mesa o mostrador, genera su Ticket de Orden y llega directo a <strong>Órdenes</strong> y <strong>Caja</strong>.
            </p>

            <div className="w-full flex items-center gap-2 bg-sky-50/70 dark:bg-zinc-800 rounded-2xl p-2.5 border border-sky-100 dark:border-zinc-700">
              <Globe className="w-4 h-4 text-sky-500 shrink-0" />
              <p className="text-xs font-mono text-slate-600 dark:text-zinc-300 flex-1 truncate font-bold">
                {inStoreOrderUrl}
              </p>
            </div>

            <div className="w-full grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={handleCopyInStore}
                className="px-3 py-3 rounded-2xl bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 text-slate-700 dark:text-zinc-200 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {copiedInStore ? <CheckCheck className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                {copiedInStore ? 'Copiado' : 'Copiar'}
              </button>
              <button
                type="button"
                onClick={handleDownloadInStoreQR}
                className="px-3 py-3 rounded-2xl bg-gradient-to-r from-sky-500 to-blue-600 text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-md shadow-sky-500/25 hover:shadow-lg transition-all cursor-pointer"
              >
                <Download className="w-4 h-4" /> Descargar
              </button>
              <button
                type="button"
                onClick={() => inStoreOrderUrl && window.open(inStoreOrderUrl, '_blank')}
                className="px-3 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ExternalLink className="w-4 h-4" /> Abrir
              </button>
            </div>
          </div>

          {/* Info Cards (movidos aquí debajo del QR principal para eliminar espacio en blanco) */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-lg shadow-indigo-500/20 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black uppercase tracking-wider text-indigo-100">CATÁLOGO</span>
                <div className="w-8 h-8 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center">
                  <Smartphone className="w-4 h-4 text-white" />
                </div>
              </div>
              <div className="mt-3">
                <div className="text-lg font-black tracking-tight">En línea</div>
                <p className="text-[10px] text-indigo-100 font-bold mt-0.5">Acceso 24/7</p>
              </div>
            </div>

            <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/20 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black uppercase tracking-wider text-emerald-100">PRODUCTOS</span>
                <div className="w-8 h-8 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center">
                  <Store className="w-4 h-4 text-white" />
                </div>
              </div>
              <div className="mt-3">
                <div className="text-lg font-black tracking-tight">Público</div>
                <p className="text-[10px] text-emerald-100 font-bold mt-0.5">Sin login</p>
              </div>
            </div>
          </div>

          {/* How to use card */}
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-100 dark:border-zinc-800 shadow-sm p-5 space-y-3">
            <div className="flex items-center gap-2">
              <ExternalLink className="w-4 h-4 text-amber-500" />
              <span className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-zinc-400">
                ¿Cómo usarlo?
              </span>
            </div>
            <ul className="space-y-2">
              {[
                { step: '1', text: 'Descarga el QR e imprímelo en tus mesas o mostrador' },
                { step: '2', text: 'Comparte el enlace del Catálogo por WhatsApp o redes' },
                { step: '3', text: 'Los clientes ven tus productos con la moneda de tu negocio' },
                { step: '4', text: 'El catálogo se actualiza automáticamente al editar productos' },
              ].map(({ step, text }) => (
                <li key={step} className="flex items-start gap-3">
                  <span className="w-5 h-5 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5">
                    {step}
                  </span>
                  <span className="text-xs text-slate-600 dark:text-zinc-400 font-medium leading-relaxed">
                    {text}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* COLUMNA DERECHA: QR CATÁLOGO WHATSAPP + ENLACE + CONFIG WHATSAPP */}
        <div className="flex flex-col gap-4">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-100 dark:border-zinc-800 shadow-sm p-6 flex flex-col items-center gap-5">
            <div className="flex items-center gap-2 self-start">
              <QrCode className="w-4 h-4 text-indigo-600" />
              <span className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-zinc-400">
                Código QR de tu Catálogo (WhatsApp)
              </span>
            </div>

            <div className="relative">
              <div className="p-5 bg-white rounded-3xl shadow-xl ring-1 ring-slate-200">
                <QRCodeSVG
                  ref={qrRef}
                  value={catalogUrl}
                  size={180}
                  level="H"
                  includeMargin={false}
                  fgColor="#1e1b4b"
                  bgColor="#ffffff"
                />
              </div>
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-10 h-10 rounded-xl bg-white shadow-md flex items-center justify-center ring-1 ring-slate-100">
                  <Store className="w-5 h-5 text-indigo-600" />
                </div>
              </div>
            </div>

            <p className="text-[11px] text-slate-400 dark:text-zinc-500 font-bold text-center">
              Escanea con la cámara del celular para ver tu catálogo y pedir por WhatsApp
            </p>

            <button
              onClick={handleDownloadQR}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-gradient-to-r from-indigo-500 to-purple-600 text-white text-sm font-black uppercase tracking-wider shadow-lg shadow-indigo-500/25 hover:shadow-xl hover:-translate-y-0.5 transition-all active:scale-95 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Descargar QR Catálogo (PNG)
            </button>
          </div>

          {/* Link Card */}
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-100 dark:border-zinc-800 shadow-sm p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Link2 className="w-4 h-4 text-emerald-600" />
              <span className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-zinc-400">
                Enlace de tu Catálogo
              </span>
            </div>

            <div className="flex items-center gap-2 bg-slate-50 dark:bg-zinc-800 rounded-2xl p-3 border border-slate-200 dark:border-zinc-700">
              <Globe className="w-4 h-4 text-slate-400 shrink-0" />
              <p className="text-xs font-mono text-slate-600 dark:text-zinc-300 flex-1 truncate font-bold">
                {catalogUrl}
              </p>
            </div>

            <button
              onClick={handleCopy}
              className={`w-full flex items-center justify-center gap-2 px-4 py-3 rounded-2xl text-sm font-black uppercase tracking-wider transition-all active:scale-95 cursor-pointer ${
                copied
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/25'
                  : 'bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 hover:bg-slate-200 dark:hover:bg-zinc-700'
              }`}
            >
              {copied ? (
                <>
                  <CheckCheck className="w-4 h-4" />
                  ¡Enlace Copiado!
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  Copiar Enlace
                </>
              )}
            </button>

            <button
              onClick={handleShare}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-sm font-black uppercase tracking-wider shadow-lg shadow-emerald-500/25 hover:shadow-xl hover:-translate-y-0.5 transition-all active:scale-95 cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
              Compartir Catálogo
            </button>
          </div>

          {/* WhatsApp Phone Config Card */}
          <form
            onSubmit={handleSavePhone}
            className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-100 dark:border-zinc-800 shadow-sm p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-emerald-600" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-zinc-400">
                  WhatsApp para Pedidos
                </span>
              </div>
              {(isCashier ? sellerWhatsapp : activeBusiness.phone) ? (
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  Activo
                </span>
              ) : (
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400">
                  Sin configurar
                </span>
              )}
            </div>

            <p className="text-[11px] text-slate-500 dark:text-zinc-400 font-medium">
              Elige tu país e ingresa tu número de WhatsApp para recibir los pedidos del carrito.
            </p>

            <div className="flex flex-col sm:flex-row gap-2">
              <div className="flex flex-1 gap-2 relative" ref={countryDropdownRef}>
                {/* Selector de País con Bandera */}
                <button
                  type="button"
                  onClick={() => setIsCountryOpen((o) => !o)}
                  className="px-3 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 hover:border-emerald-500 rounded-xl flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-zinc-100 transition-colors cursor-pointer shrink-0"
                  title={selectedPhoneCountry.name}
                >
                  <img
                    src={`https://flagcdn.com/w40/${selectedPhoneCountry.code.toLowerCase()}.png`}
                    alt={selectedPhoneCountry.name}
                    className="w-5 h-3.5 object-cover rounded shadow-xs border border-black/10 shrink-0"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                  <span className="font-mono text-xs font-black">{selectedPhoneCountry.dial}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                </button>

                {/* Dropdown de Países */}
                {isCountryOpen && (
                  <div className="absolute left-0 top-full mt-1.5 w-72 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-2xl shadow-2xl z-50 overflow-hidden">
                    <div className="p-2 border-b border-slate-100 dark:border-zinc-800">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          value={countrySearch}
                          onChange={(e) => setCountrySearch(e.target.value)}
                          placeholder="Buscar país o código (+591)..."
                          autoFocus
                          className="w-full pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg text-xs font-semibold text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>
                    <div className="max-h-56 overflow-y-auto p-1">
                      {filteredPhoneCountries.length === 0 ? (
                        <p className="text-xs text-slate-400 text-center py-4 font-medium">
                          No se encontró el país
                        </p>
                      ) : (
                        filteredPhoneCountries.map((c) => {
                          const isSelected = c.code === selectedPhoneCountry.code;
                          return (
                            <button
                              key={c.code}
                              type="button"
                              onClick={() => {
                                setSelectedCountryCode(c.code);
                                setIsCountryOpen(false);
                                setCountrySearch('');
                              }}
                              className={`w-full px-2.5 py-2 rounded-xl flex items-center justify-between gap-2 text-left text-xs transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-black'
                                  : 'hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-200 font-semibold'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <img
                                  src={`https://flagcdn.com/w40/${c.code.toLowerCase()}.png`}
                                  alt={c.name}
                                  className="w-5 h-3.5 object-cover rounded shadow-xs border border-black/10 shrink-0"
                                  onError={(e) => {
                                    (e.target as HTMLElement).style.display = 'none';
                                  }}
                                />
                                <span className="truncate">{c.name}</span>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span className="font-mono text-[11px] text-slate-500 dark:text-zinc-400">
                                  {c.dial}
                                </span>
                                {isSelected && <Check className="w-3.5 h-3.5 text-emerald-600" />}
                              </div>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}

                {/* Input Número Local */}
                <input
                  type="tel"
                  value={localPhone}
                  onChange={(e) => setLocalPhone(e.target.value)}
                  placeholder="Ej: 71234567"
                  className="flex-1 min-w-0 px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl text-sm font-bold text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <button
                type="submit"
                disabled={savingPhone}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-500 hover:to-green-500 text-white text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/20 transition-all active:scale-95 disabled:opacity-60 cursor-pointer whitespace-nowrap"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingPhone ? 'Guardando...' : 'Guardar WhatsApp'}</span>
              </button>
            </div>

            {phoneStatus === 'saved' && (
              <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                ¡Número guardado! El botón de WhatsApp ya está activo en tu catálogo.
              </p>
            )}
            {phoneStatus === 'error' && (
              <p className="text-xs font-bold text-rose-500">
                No se pudo guardar el número. Verifica tus permisos o intenta de nuevo.
              </p>
            )}
          </form>
        </div>
      </div>

      {/* Personalización de Portada y Tema del Catálogo */}
      <form
        onSubmit={handleSaveDesign}
        className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-100 dark:border-zinc-800 shadow-sm p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white shadow-md">
              <Palette className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-black uppercase tracking-wider text-slate-800 dark:text-zinc-100">
                Portada y Estilo de tu Tienda Online
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                Sube una foto de portada y elige el diseño que verán tus clientes al escanear el QR
              </p>
            </div>
          </div>

          <button
            type="submit"
            disabled={savingDesign}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/20 transition-all active:scale-95 disabled:opacity-60 cursor-pointer self-start sm:self-auto"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{savingDesign ? 'Guardando...' : 'Guardar Diseño'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Izquierda: Selector de Tema + Frase + Subida de Portada */}
          <div className="space-y-4">
            {/* Selector de los 4 temas */}
            <div>
              <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-2">
                1. Elige el estilo de tu catálogo
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {Object.values(CATALOG_THEMES).map((th) => {
                  const selected = catalogTheme === th.id;
                  return (
                    <button
                      key={th.id}
                      type="button"
                      onClick={() => setCatalogTheme(th.id)}
                      className={`p-3 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                        selected
                          ? 'border-emerald-500 bg-emerald-500/10 shadow-sm'
                          : 'border-slate-200 dark:border-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700'
                      }`}
                    >
                      <span
                        className="w-9 h-9 rounded-xl flex items-center justify-center text-lg shrink-0 text-white shadow-xs"
                        style={{ background: th.previewGradient }}
                      >
                        {th.emoji}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-black text-slate-900 dark:text-white truncate">
                          {th.name}
                        </p>
                        <p className="text-[10px] text-slate-500 dark:text-zinc-400 truncate">
                          {th.subtitle}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Frase / Título del banner */}
            <div>
              <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1.5">
                2. Título principal del banner (opcional)
              </label>
              <input
                type="text"
                value={catalogHeadline}
                onChange={(e) => setCatalogHeadline(e.target.value)}
                placeholder={CATALOG_THEMES[catalogTheme].defaultHeadline}
                maxLength={70}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs font-bold text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
              />
            </div>

            {/* Subir Múltiples Imágenes de Portada (Carrusel Animado) */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                  3. Portadas Animadas (hasta {MAX_COVER_SLIDES} fotos)
                </label>
                <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                  {coverSlides.length}/{MAX_COVER_SLIDES} fotos
                </span>
              </div>

              {coverSlides.length > 0 && (
                <div className="grid grid-cols-3 gap-2">
                  {coverSlides.map((slide, idx) => (
                    <div
                      key={slide.id}
                      className="relative group rounded-xl overflow-hidden border border-slate-200 dark:border-zinc-700 aspect-[16/10] bg-slate-100 dark:bg-zinc-800"
                    >
                      <img
                        src={slide.preview}
                        alt={`Portada ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded-md bg-black/70 text-white text-[9px] font-black">
                        #{idx + 1}
                      </span>
                      <div className="absolute top-1 right-1 flex items-center gap-0.5">
                        {idx > 0 && (
                          <button
                            type="button"
                            onClick={() => handleMoveCoverSlide(idx, -1)}
                            className="p-1 rounded-md bg-black/70 text-white hover:bg-black cursor-pointer"
                            title="Mover antes"
                          >
                            <ChevronLeft className="w-3 h-3" />
                          </button>
                        )}
                        {idx < coverSlides.length - 1 && (
                          <button
                            type="button"
                            onClick={() => handleMoveCoverSlide(idx, 1)}
                            className="p-1 rounded-md bg-black/70 text-white hover:bg-black cursor-pointer"
                            title="Mover después"
                          >
                            <ChevronRight className="w-3 h-3" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveCoverSlide(slide.id)}
                          className="p-1 rounded-md bg-rose-600 text-white hover:bg-rose-700 cursor-pointer"
                          title="Quitar imagen"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {coverSlides.length < MAX_COVER_SLIDES && (
                <label className="block cursor-pointer">
                  <div className="px-4 py-3 rounded-xl border-2 border-dashed border-slate-300 dark:border-zinc-700 hover:border-emerald-500 transition-colors flex items-center justify-center gap-2 text-xs font-bold text-slate-600 dark:text-zinc-300 bg-slate-50 dark:bg-zinc-800/50">
                    <Upload className="w-4 h-4 text-emerald-500" />
                    <span>
                      {coverSlides.length === 0
                        ? 'Subir fotos de portada (puedes elegir varias)'
                        : `Agregar más fotos (${MAX_COVER_SLIDES - coverSlides.length} disponibles)`}
                    </span>
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={handleCoverChange}
                  />
                </label>
              )}

              {/* Selector de segundos entre cambios */}
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-black text-slate-700 dark:text-zinc-200 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-emerald-500" />
                    Cambio automático cada:
                  </span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={2}
                      max={60}
                      value={coverIntervalSec}
                      onChange={(e) => setCoverIntervalSec(Math.max(2, Math.min(60, Number(e.target.value) || 2)))}
                      className="w-14 px-2 py-1 rounded-lg border border-slate-300 dark:border-zinc-600 bg-white dark:bg-zinc-900 text-xs font-black text-center text-slate-900 dark:text-white"
                    />
                    <span className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">seg</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[3, 5, 7, 10, 15].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => setCoverIntervalSec(sec)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-black transition-all cursor-pointer ${
                        coverIntervalSec === sec
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300 hover:border-emerald-400'
                      }`}
                    >
                      {sec}s
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {designStatus === 'saved' && (
              <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                ¡Diseño y portada guardados! Ya se ven en tu Catálogo QR.
              </p>
            )}
            {designStatus === 'error' && (
              <p className="text-xs font-bold text-rose-500">
                {designErrorMsg || 'No se pudo guardar el diseño.'}
              </p>
            )}
          </div>

          {/* Derecha: Vista Previa en Vivo */}
          <div className="space-y-2">
            <span className="block text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              Vista previa de tu portada
            </span>
            <div className="rounded-3xl overflow-hidden border border-slate-200 dark:border-zinc-800 shadow-lg">
              {/* Mini Navbar */}
              <div className={`px-4 py-2.5 flex items-center justify-between ${CATALOG_THEMES[catalogTheme].navBg}`}>
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-slate-200 dark:bg-zinc-800 overflow-hidden flex items-center justify-center">
                    {activeBusiness.logo_url ? (
                      <img src={activeBusiness.logo_url} alt={activeBusiness.name} className="w-full h-full object-cover" />
                    ) : (
                      <Store className="w-4 h-4 text-slate-500" />
                    )}
                  </div>
                  <span className={`text-xs font-black truncate max-w-[160px] ${CATALOG_THEMES[catalogTheme].navText}`}>
                    {activeBusiness.name}
                  </span>
                </div>
                <span className={`px-2 py-1 rounded-lg text-[10px] font-black text-white ${CATALOG_THEMES[catalogTheme].accentBg}`}>
                  Carrito
                </span>
              </div>

              {/* Mini Hero Banner */}
              <div className="relative h-44 sm:h-48 overflow-hidden flex items-center p-5">
                {coverSlides.length > 0 ? (
                  coverSlides.map((slide, idx) => (
                    <img
                      key={slide.id}
                      src={slide.preview}
                      alt={`Vista previa portada ${idx + 1}`}
                      className={`absolute inset-0 w-full h-full object-cover transition-all duration-700 ease-in-out ${
                        idx === previewSlideIdx % coverSlides.length
                          ? 'opacity-100 scale-100'
                          : 'opacity-0 scale-105 pointer-events-none'
                      }`}
                    />
                  ))
                ) : (
                  <div
                    className="absolute inset-0"
                    style={{ background: CATALOG_THEMES[catalogTheme].previewGradient }}
                  />
                )}
                <div
                  className="absolute inset-0"
                  style={{ background: CATALOG_THEMES[catalogTheme].heroOverlay }}
                />
                {coverSlides.length > 1 && (
                  <div className="absolute bottom-2.5 right-3 z-20 flex items-center gap-1 bg-black/40 backdrop-blur-xs px-2 py-1 rounded-full">
                    {coverSlides.map((slide, idx) => (
                      <button
                        key={slide.id}
                        type="button"
                        onClick={() => setPreviewSlideIdx(idx)}
                        className={`h-1.5 rounded-full transition-all cursor-pointer ${
                          idx === previewSlideIdx % coverSlides.length
                            ? 'w-4 bg-white'
                            : 'w-1.5 bg-white/50 hover:bg-white/80'
                        }`}
                      />
                    ))}
                  </div>
                )}
                <div className="relative z-10 max-w-xs space-y-2">
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-xs text-white text-[9px] font-black uppercase tracking-wider">
                    {CATALOG_THEMES[catalogTheme].emoji} {CATALOG_THEMES[catalogTheme].name}
                  </span>
                  <h3 className="text-lg sm:text-xl font-black text-white leading-tight drop-shadow">
                    {catalogHeadline.trim() || CATALOG_THEMES[catalogTheme].defaultHeadline}
                  </h3>
                  <span className={`inline-flex items-center px-3 py-1.5 rounded-xl text-[11px] font-black shadow-md ${CATALOG_THEMES[catalogTheme].heroCta}`}>
                    Ver Productos
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};
