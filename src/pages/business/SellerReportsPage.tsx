import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  Store,
  DollarSign,
  TrendingUp,
  ShoppingBag,
  BarChart3,
  Search,
  Users,
  Award,
  ArrowUpRight,
  Calendar,
  Percent,
  Printer,
  Eye,
  X,
  Clock,
  Package,
  Receipt,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useBusiness } from '@/contexts/BusinessContext';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { formatDate, formatCurrency } from '@/utils/formatters';
import { useLanguage } from '@/contexts/LanguageContext';

type TimeRange = 'today' | 'week' | 'month' | 'all' | 'custom';

interface DetailedSaleItem {
  productId: string;
  name: string;
  imageUrl?: string | null;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  costPrice: number;
}

interface DetailedSale {
  id: string;
  invoice_number: string;
  payment_method: string | null;
  user_id: string | null;
  branch_id: string | null;
  total: number;
  cost: number;
  profit: number;
  created_at: string;
  items: DetailedSaleItem[];
}

interface SellerInfo {
  userId: string;
  fullName: string;
  email: string;
  role: string;
  branchId?: string | null;
}

export const SellerReportsPage: React.FC = () => {
  const { activeBusiness } = useBusiness();
  const { t } = useLanguage();

  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<TimeRange>('today');
  const [dateFrom, setDateFrom] = useState<string>(() => {
    const d = new Date();
    return d.toISOString().split('T')[0];
  });
  const [dateTo, setDateTo] = useState<string>(() => {
    const d = new Date();
    return d.toISOString().split('T')[0];
  });
  const [search, setSearch] = useState('');

  // Color de impresión del reporte — sincronizado con la configuración global
  const [printColor, setPrintColor] = useState<string>(() => {
    return localStorage.getItem('komi_print_color') || '#6d28d9';
  });
  const [showColorPicker, setShowColorPicker] = useState(false);

  const PRINT_COLORS = [
    { hex: '#6d28d9', label: 'Púrpura Real',      gradient: 'linear-gradient(135deg, #6d28d9 0%, #4c1d95 100%)' },
    { hex: '#be123c', label: 'Rojo Carmesí',      gradient: 'linear-gradient(135deg, #be123c 0%, #9f1239 100%)' },
    { hex: '#0369a1', label: 'Azul Oceánico',     gradient: 'linear-gradient(135deg, #0369a1 0%, #0c4a6e 100%)' },
    { hex: '#047857', label: 'Verde Esmeralda',   gradient: 'linear-gradient(135deg, #047857 0%, #064e3b 100%)' },
    { hex: '#c2410c', label: 'Naranja Volcánico', gradient: 'linear-gradient(135deg, #c2410c 0%, #9a3412 100%)' },
    { hex: '#db2777', label: 'Rosa Fucsia',       gradient: 'linear-gradient(135deg, #db2777 0%, #9d174d 100%)' },
    { hex: '#0f766e', label: 'Teal Profundo',     gradient: 'linear-gradient(135deg, #0f766e 0%, #134e4a 100%)' },
    { hex: '#7c2d12', label: 'Marrón Vino',       gradient: 'linear-gradient(135deg, #7c2d12 0%, #431407 100%)' },
    { hex: '#1d4ed8', label: 'Azul Zafiro',       gradient: 'linear-gradient(135deg, #1d4ed8 0%, #1e3a8a 100%)' },
    { hex: '#b45309', label: 'Ámbar Dorado',      gradient: 'linear-gradient(135deg, #b45309 0%, #78350f 100%)' },
    { hex: '#7e22ce', label: 'Violeta Neon',      gradient: 'linear-gradient(135deg, #7e22ce 0%, #581c87 100%)' },
    { hex: '#0f172a', label: 'Negro Elegante',    gradient: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)' },
  ];

  const activePrintColor = PRINT_COLORS.find((c) => c.hex === printColor) || PRINT_COLORS[0];

  const handleSelectPrintColor = (hex: string) => {
    setPrintColor(hex);
    localStorage.setItem('komi_print_color', hex);
    setShowColorPicker(false);
  };

  const [branches, setBranches] = useState<{ id: string; name: string; is_main: boolean }[]>([]);
  const [sellers, setSellers] = useState<SellerInfo[]>([]);
  const [detailedSales, setDetailedSales] = useState<DetailedSale[]>([]);
  const [detailTarget, setDetailTarget] = useState<{
    sellerName: string;
    sellerEmail: string;
    sellerRole: string;
    branchName: string;
    sales: DetailedSale[];
    totalSold: number;
    totalProfit: number;
  } | null>(null);

  /* ─────────────────────────── Carga de datos ─────────────────────────── */
  const fetchData = useCallback(async () => {
    if (!activeBusiness?.id) return;
    try {
      setLoading(true);

      // 1. Cargar sucursales, miembros, ventas y productos en paralelo
      const [branchesRes, membersRes, salesRes, productsRes] = await Promise.all([
        supabase
          .from('branches')
          .select('id, name, is_main')
          .eq('business_id', activeBusiness.id)
          .eq('is_active', true)
          .order('is_main', { ascending: false }),
        supabase
          .from('business_members')
          .select('id, user_id, role, is_active, created_at, branch_id')
          .eq('business_id', activeBusiness.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('sales')
          .select('id, invoice_number, payment_method, user_id, branch_id, total, status, created_at')
          .eq('business_id', activeBusiness.id)
          .eq('status', 'completed')
          .order('created_at', { ascending: false }),
        supabase
          .from('products')
          .select('id, name, image_url, cost_price, sale_price')
          .eq('business_id', activeBusiness.id),
      ]);

      const branchesData = branchesRes.data || [];
      setBranches(branchesData);

      const membersData = membersRes.data || [];
      const rawSales = salesRes.data || [];

      // 2. Obtener items de ventas para calcular costos reales, ganancias y detalle de productos
      const saleIds = rawSales.map((s) => s.id);
      let saleItemsBySale: Record<string, { product_id: string; quantity: number; unit_price: number; total_price: number }[]> = {};
      if (saleIds.length > 0) {
        const { data: itemsData } = await supabase
          .from('sale_items')
          .select('sale_id, product_id, quantity, unit_price, total_price')
          .in('sale_id', saleIds.slice(0, 500));
        (itemsData || []).forEach((it: any) => {
          if (!saleItemsBySale[it.sale_id]) saleItemsBySale[it.sale_id] = [];
          const qty = Number(it.quantity) || 1;
          const unitP = Number(it.unit_price) || 0;
          saleItemsBySale[it.sale_id].push({
            product_id: it.product_id,
            quantity: qty,
            unit_price: unitP,
            total_price: Number(it.total_price) || qty * unitP,
          });
        });
      }

      // Mapa de info y costo de productos
      const productInfoMap: Record<string, { name: string; imageUrl?: string | null; costPrice: number }> = {};
      (productsRes.data || []).forEach((p: any) => {
        productInfoMap[p.id] = {
          name: p.name || 'Producto',
          imageUrl: p.image_url || null,
          costPrice: Number(p.cost_price) || 0,
        };
      });

      // 3. Procesar ventas con ganancia y detalle de ítems
      const processedSales: DetailedSale[] = rawSales.map((s: any) => {
        const rawItems = saleItemsBySale[s.id] || [];
        let totalCost = 0;
        const detailedItems: DetailedSaleItem[] = rawItems.map((it) => {
          const pInfo = productInfoMap[it.product_id];
          const costPrice = pInfo?.costPrice || 0;
          totalCost += costPrice * it.quantity;
          return {
            productId: it.product_id,
            name: pInfo?.name || 'Producto',
            imageUrl: pInfo?.imageUrl || null,
            quantity: it.quantity,
            unitPrice: it.unit_price,
            totalPrice: it.total_price,
            costPrice,
          };
        });
        const total = Number(s.total) || 0;
        const profit = detailedItems.length > 0 && totalCost > 0 ? Math.max(0, total - totalCost) : Math.max(0, total * 0.4);
        return {
          id: s.id,
          invoice_number: s.invoice_number || s.id.slice(0, 8),
          payment_method: s.payment_method || null,
          user_id: s.user_id,
          branch_id: s.branch_id,
          total,
          cost: totalCost,
          profit,
          created_at: s.created_at,
          items: detailedItems,
        };
      });
      setDetailedSales(processedSales);

      // 4. Buscar nombres de los vendedores en profiles
      const userIds = membersData.map((m: any) => m.user_id).filter(Boolean);
      let profilesById: Record<string, { full_name: string; email: string }> = {};
      if (userIds.length > 0) {
        const { data: profilesData } = await supabase
          .from('profiles')
          .select('id, full_name, email')
          .in('id', userIds);
        (profilesData || []).forEach((p: any) => {
          profilesById[p.id] = { full_name: p.full_name, email: p.email };
        });
      }

      // 5. Mapear info de vendedores
      const mappedSellers: SellerInfo[] = membersData.map((m: any) => {
        const prof = profilesById[m.user_id] || { full_name: '', email: '' };
        return {
          userId: m.user_id,
          fullName: prof.full_name || 'Vendedor',
          email: prof.email || '—',
          role: m.role,
          branchId: m.branch_id || null,
        };
      });
      setSellers(mappedSellers);

    } catch (err) {
      console.error('Error cargando reporte de vendedores:', err);
    } finally {
      setLoading(false);
    }
  }, [activeBusiness?.id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  /* ─────────────────── Reporte Calculado por Sucursal ─────────────────── */
  const report = useMemo(() => {
    const now = new Date();
    const isToday = (dateStr: string) => {
      const d = new Date(dateStr);
      return d.toDateString() === now.toDateString();
    };
    const isThisWeek = (dateStr: string) => {
      const d = new Date(dateStr);
      const diffDays = (now.getTime() - d.getTime()) / (1000 * 3600 * 24);
      return diffDays <= 7;
    };
    const isThisMonth = (dateStr: string) => {
      const d = new Date(dateStr);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    };

    // 1. Filtrar ventas por rango de tiempo
    const filtered = detailedSales.filter((s) => {
      if (timeRange === 'today') return isToday(s.created_at);
      if (timeRange === 'week') return isThisWeek(s.created_at);
      if (timeRange === 'month') return isThisMonth(s.created_at);
      if (timeRange === 'custom') {
        if (!dateFrom && !dateTo) return true;
        const saleDate = new Date(s.created_at);
        if (dateFrom) {
          const from = new Date(dateFrom + 'T00:00:00');
          if (saleDate < from) return false;
        }
        if (dateTo) {
          const to = new Date(dateTo + 'T23:59:59.999');
          if (saleDate > to) return false;
        }
        return true;
      }
      return true;
    });

    const periodTotalSales = filtered.reduce((acc, s) => acc + s.total, 0);
    const periodTotalCost = filtered.reduce((acc, s) => acc + s.cost, 0);
    const periodTotalProfit = filtered.reduce((acc, s) => acc + s.profit, 0);
    const periodTotalTickets = filtered.length;
    const periodMargin = periodTotalSales > 0 ? (periodTotalProfit / periodTotalSales) * 100 : 0;

    type SellerRow = {
      userId: string;
      fullName: string;
      email: string;
      role: string;
      salesCount: number;
      totalSold: number;
      cost: number;
      profit: number;
      sales: DetailedSale[];
    };

    type BranchBlock = {
      branchId: string;
      branchName: string;
      isMain: boolean;
      totalSales: number;
      totalCost: number;
      totalProfit: number;
      salesCount: number;
      sellers: Record<string, SellerRow>;
    };

    const branchMap: Record<string, BranchBlock> = {};

    // Inicializar con sucursales del negocio
    branches.forEach((b) => {
      branchMap[b.id] = {
        branchId: b.id,
        branchName: b.name,
        isMain: b.is_main,
        totalSales: 0,
        totalCost: 0,
        totalProfit: 0,
        salesCount: 0,
        sellers: {},
      };
    });

    const defaultBranch = branches.find((b) => b.is_main) || branches[0];
    const defaultBranchId = defaultBranch ? defaultBranch.id : 'principal';
    if (!branchMap[defaultBranchId]) {
      branchMap[defaultBranchId] = {
        branchId: defaultBranchId,
        branchName: defaultBranch ? defaultBranch.name : 'Sucursal Principal',
        isMain: true,
        totalSales: 0,
        totalCost: 0,
        totalProfit: 0,
        salesCount: 0,
        sellers: {},
      };
    }

    // Procesar cada venta
    filtered.forEach((sale) => {
      let bId = sale.branch_id;
      if (!bId || !branchMap[bId]) {
        bId = defaultBranchId;
      }
      const bBlock = branchMap[bId];
      if (!bBlock) return;

      bBlock.totalSales += sale.total;
      bBlock.totalCost += sale.cost;
      bBlock.totalProfit += sale.profit;
      bBlock.salesCount += 1;

      const uid = sale.user_id || 'mostrador';
      const sellerFound = sellers.find((s) => s.userId === uid);
      const name = sellerFound ? sellerFound.fullName : (uid === 'mostrador' ? 'Venta Directa en Caja' : 'Colaborador');
      const email = sellerFound ? sellerFound.email : '';
      const role = sellerFound ? sellerFound.role : 'cajero';

      if (!bBlock.sellers[uid]) {
        bBlock.sellers[uid] = {
          userId: uid,
          fullName: name,
          email,
          role,
          salesCount: 0,
          totalSold: 0,
          cost: 0,
          profit: 0,
          sales: [],
        };
      }

      bBlock.sellers[uid].salesCount += 1;
      bBlock.sellers[uid].totalSold += sale.total;
      bBlock.sellers[uid].cost += sale.cost;
      bBlock.sellers[uid].profit += sale.profit;
      bBlock.sellers[uid].sales.push(sale);
    });

    const branchList = Object.values(branchMap).sort((a, b) => b.totalSales - a.totalSales);

    // Vendedor con mayor ganancia generada en el período
    const allSellersInPeriod: SellerRow[] = [];
    branchList.forEach((b) => {
      Object.values(b.sellers).forEach((s) => {
        allSellersInPeriod.push(s);
      });
    });
    allSellersInPeriod.sort((a, b) => b.profit - a.profit);
    const topSeller = allSellersInPeriod.length > 0 && allSellersInPeriod[0].profit > 0 ? allSellersInPeriod[0] : null;

    return {
      periodTotalSales,
      periodTotalCost,
      periodTotalProfit,
      periodTotalTickets,
      periodMargin,
      topSeller,
      branches: branchList,
    };
  }, [detailedSales, timeRange, dateFrom, dateTo, branches, sellers]);

  // Filtrado por buscador
  const filteredBranches = useMemo(() => {
    if (!search.trim()) return report.branches;
    const q = search.toLowerCase();
    return report.branches.filter((b) => {
      const matchBranch = b.branchName.toLowerCase().includes(q);
      const matchSeller = Object.values(b.sellers).some(
        (s) => s.fullName.toLowerCase().includes(q) || s.email.toLowerCase().includes(q)
      );
      return matchBranch || matchSeller;
    });
  }, [report.branches, search]);

  /* ─────────────────── Función de Impresión de Reporte ─────────────────── */
  const handlePrintReport = () => {
    const win = window.open('', '_blank', 'width=950,height=850');
    if (!win) return;

    const now = new Date();
    const emissionDate = now.toLocaleDateString('es-ES', { day: '2-digit', month: 'long', year: 'numeric' });
    const emissionTime = now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });

    let periodLabel = '';
    if (timeRange === 'today') {
      periodLabel = `Hoy (${emissionDate})`;
    } else if (timeRange === 'week') {
      periodLabel = 'Últimos 7 días';
    } else if (timeRange === 'month') {
      periodLabel = `Mes de ${now.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}`;
    } else if (timeRange === 'all') {
      periodLabel = 'Histórico completo';
    } else if (timeRange === 'custom') {
      periodLabel = `Rango personalizado: ${dateFrom || 'Inicio'} hasta ${dateTo || 'Hoy'}`;
    }

    const currency = activeBusiness?.currency || 'BOB';
    const businessName = activeBusiness?.name || 'Mi Negocio';

    const branchListHtml = filteredBranches.map(b => {
      const sellersArr = Object.values(b.sellers);
      const branchMargin = b.totalSales > 0 ? ((b.totalProfit / b.totalSales) * 100).toFixed(1) : '0.0';

      const sellersRowsHtml = sellersArr.map(s => {
        const margin = s.totalSold > 0 ? ((s.profit / s.totalSold) * 100).toFixed(1) : '0.0';
        const share = b.totalSales > 0 ? ((s.totalSold / b.totalSales) * 100).toFixed(0) : '0';
        const roleText = s.role === 'owner' ? 'Propietario' : s.role === 'admin' ? 'Administrador' : 'Vendedor / Cajero';

        return `
          <tr>
            <td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0;">
              <div style="font-weight: 800; color: #0f172a;">${s.fullName}</div>
              <div style="font-size: 9px; color: #64748b;">${s.email || roleText}</div>
            </td>
            <td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0; text-align: center; font-weight: 700;">
              ${s.salesCount}
            </td>
            <td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0; text-align: right; font-family: monospace; font-weight: 800; color: #0f172a;">
              ${currency} ${s.totalSold.toFixed(2)}
            </td>
            <td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0; text-align: right; font-family: monospace; color: #64748b;">
              ${currency} ${s.cost.toFixed(2)}
            </td>
            <td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0; text-align: right; font-family: monospace; font-weight: 900; color: #059669;">
              + ${currency} ${s.profit.toFixed(2)}
            </td>
            <td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0; text-align: center;">
              <span style="display: inline-block; padding: 2px 8px; border-radius: 9999px; font-size: 9px; font-weight: 800; background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0;">
                ${margin}%
              </span>
            </td>
            <td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0; text-align: right; font-weight: 800; color: #475569;">
              ${share}%
            </td>
          </tr>
        `;
      }).join('');

      return `
        <div style="margin-bottom: 20px; border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden; page-break-inside: avoid;">
          <div style="background: #f8fafc; padding: 9px 12px; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center;">
            <div>
              <span style="font-size: 12px; font-weight: 900; color: #0f172a;">🏢 ${b.branchName}</span>
              ${b.isMain ? '<span style="margin-left: 6px; padding: 2px 6px; font-size: 9px; font-weight: 900; background: #d1fae5; color: #065f46; border-radius: 4px;">PRINCIPAL</span>' : ''}
              <span style="font-size: 10px; color: #64748b; margin-left: 8px;">(${sellersArr.length} vendedor${sellersArr.length === 1 ? '' : 'es'})</span>
            </div>
            <div style="font-size: 10.5px; display: flex; gap: 12px;">
              <span>Facturado: <strong>${currency} ${b.totalSales.toFixed(2)}</strong></span>
              <span style="color: #059669;">Ganancia: <strong>${currency} ${b.totalProfit.toFixed(2)}</strong></span>
              <span style="color: #4f46e5;">Margen: <strong>${branchMargin}%</strong></span>
            </div>
          </div>

          <table style="width: 100%; border-collapse: collapse; font-size: 10px;">
            <thead>
              <tr style="background: #ffffff; text-transform: uppercase; font-size: 9px; font-weight: 900; color: #64748b; border-bottom: 1px solid #e2e8f0;">
                <th style="padding: 7px 10px; text-align: left;">Vendedor</th>
                <th style="padding: 7px 10px; text-align: center;">Tickets</th>
                <th style="padding: 7px 10px; text-align: right;">Total Vendido</th>
                <th style="padding: 7px 10px; text-align: right;">Costo</th>
                <th style="padding: 7px 10px; text-align: right;">Ganancia Neta</th>
                <th style="padding: 7px 10px; text-align: center;">Margen</th>
                <th style="padding: 7px 10px; text-align: right;">Aporte</th>
              </tr>
            </thead>
            <tbody>
              ${sellersArr.length > 0 ? sellersRowsHtml : '<tr><td colspan="7" style="padding: 14px; text-align: center; color: #94a3b8;">Sin actividad registrada en esta sucursal.</td></tr>'}
            </tbody>
          </table>
        </div>
      `;
    }).join('');

    win.document.write(`
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="utf-8" />
        <title>Reporte de Ventas y Vendedores - ${businessName}</title>
        <style>
          @page { size: letter portrait; margin: 12mm 15mm; }
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            color: #0f172a;
            background: #ffffff;
            font-size: 11px;
            line-height: 1.4;
            padding: 10px;
          }
          .brand-header {
            background: ${activePrintColor.gradient};
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
            color: #ffffff;
            border-radius: 12px;
            padding: 16px 20px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 16px;
          }
          .cards-row {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 10px;
            margin-bottom: 18px;
          }
          .kpi-card {
            border: 1px solid #cbd5e1;
            border-radius: 8px;
            padding: 10px 12px;
            background: #f8fafc;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .footer {
            margin-top: 25px;
            padding-top: 12px;
            border-top: 1px solid #e2e8f0;
            display: flex;
            justify-content: space-between;
            align-items: flex-end;
            font-size: 9.5px;
            color: #64748b;
          }
        </style>
      </head>
      <body>
        <div class="brand-header">
          <div style="display: flex; align-items: center; gap: 14px;">
            ${activeBusiness?.logo_url ? `
              <img src="${activeBusiness.logo_url}" alt="Logo" style="width: 52px; height: 52px; object-fit: contain; border-radius: 10px; background: #ffffff; padding: 3px; box-shadow: 0 2px 6px rgba(0,0,0,0.15);" />
            ` : ''}
            <div>
              <div style="font-size: 18px; font-weight: 900; letter-spacing: -0.5px;">${businessName}</div>
              <div style="font-size: 11px; font-weight: 700; opacity: 0.95; margin-top: 2px;">REPORTE DE VENTAS, GANANCIAS Y SUCURSALES</div>
              <div style="font-size: 10px; opacity: 0.85; margin-top: 3px;">Período analizado: <strong>${periodLabel}</strong></div>
            </div>
          </div>
          <div style="text-align: right;">
            <div style="font-size: 9px; opacity: 0.9; text-transform: uppercase;">Emisión</div>
            <div style="font-size: 11px; font-weight: 800;">${emissionDate}</div>
            <div style="font-size: 10px; opacity: 0.85;">${emissionTime}</div>
          </div>
        </div>

        <div class="cards-row">
          <div class="kpi-card">
            <div style="font-size: 9px; font-weight: 800; text-transform: uppercase; color: #64748b;">TOTAL VENDIDO</div>
            <div style="font-size: 14px; font-weight: 900; font-family: monospace; color: #0f172a; margin-top: 3px;">
              ${currency} ${report.periodTotalSales.toFixed(2)}
            </div>
            <div style="font-size: 9px; color: #64748b; margin-top: 2px;">${report.periodTotalTickets} tickets emitidos</div>
          </div>

          <div class="kpi-card">
            <div style="font-size: 9px; font-weight: 800; text-transform: uppercase; color: #64748b;">GANANCIA NETA</div>
            <div style="font-size: 14px; font-weight: 900; font-family: monospace; color: #059669; margin-top: 3px;">
              ${currency} ${report.periodTotalProfit.toFixed(2)}
            </div>
            <div style="font-size: 9px; font-weight: 800; color: #059669; margin-top: 2px;">${report.periodMargin.toFixed(1)}% Margen</div>
          </div>

          <div class="kpi-card">
            <div style="font-size: 9px; font-weight: 800; text-transform: uppercase; color: #64748b;">COSTO MERCADERÍA</div>
            <div style="font-size: 14px; font-weight: 900; font-family: monospace; color: #475569; margin-top: 3px;">
              ${currency} ${report.periodTotalCost.toFixed(2)}
            </div>
            <div style="font-size: 9px; color: #64748b; margin-top: 2px;">Costo de mercadería</div>
          </div>

          <div class="kpi-card">
            <div style="font-size: 9px; font-weight: 800; text-transform: uppercase; color: #64748b;">VENDEDOR ESTRELLA</div>
            <div style="font-size: 11px; font-weight: 900; color: #7c3aed; margin-top: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
              ${report.topSeller ? report.topSeller.fullName : 'Sin datos'}
            </div>
            <div style="font-size: 9px; color: #64748b; margin-top: 2px;">
              ${report.topSeller ? '+ ' + currency + ' ' + report.topSeller.profit.toFixed(2) + ' ganancia' : 'Esperando ventas'}
            </div>
          </div>
        </div>

        <div style="margin-bottom: 10px; font-size: 10.5px; font-weight: 900; text-transform: uppercase; color: #334155; letter-spacing: 0.5px;">
          Desglose por Sucursal y Rendimiento de Colaboradores
        </div>

        ${branchListHtml}

        <div class="footer">
          <div>
            <div><strong>KOMI POS Cloud</strong> · Plataforma Integral de Facturación e Inventario</div>
            <div style="font-size: 8.5px; color: #94a3b8; margin-top: 2px;">Documento de control interno no válido como factura tributaria</div>
          </div>
          <div style="text-align: center; width: 180px;">
            <div style="border-bottom: 1px solid #94a3b8; height: 30px; margin-bottom: 4px;"></div>
            <div style="font-weight: 700; font-size: 9.5px;">Firma / Aprobación</div>
          </div>
        </div>

        <script>
          window.addEventListener('load', () => {
            window.print();
          });
        </script>
      </body>
      </html>
    `);

    win.document.close();
  };

  return (
    <div className="space-y-6 pb-12">
      {/* ======================================================== */}
      {/* CABECERA PRINCIPAL CON BOTONES IMPRIMIR Y COLOR           */}
      {/* ======================================================== */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-600 via-teal-600 to-emerald-700 flex items-center justify-center text-white shadow-lg shadow-emerald-600/20">
            <Store className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-zinc-100 tracking-tight">
              {t('seller_report.title', 'Reporte de Ventas por Sucursal')}
            </h1>
            <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium">
              {t('seller_report.subtitle', 'Controla las ventas, ganancias netas y productividad de cada vendedor por sucursal')}
            </p>
          </div>
        </div>

        {/* Botones de Cabecera: Color Impresión e IMPRIMIR */}
        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          {/* Selector de Color de Impresión */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowColorPicker(!showColorPicker)}
              className="px-3.5 py-2.5 rounded-2xl border-2 border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 font-black text-xs uppercase tracking-wider flex items-center gap-2 shadow-xs transition-all cursor-pointer whitespace-nowrap active:scale-95"
              title="Elegir color de la cabecera del reporte a imprimir"
            >
              <span
                className="w-4 h-4 rounded-full border-2 border-white shadow-xs flex-shrink-0"
                style={{ background: activePrintColor.gradient }}
              />
              <span className="hidden sm:inline">Color Impresión</span>
            </button>

            {/* Paleta desplegable de colores */}
            {showColorPicker && (
              <div className="absolute right-0 top-full mt-2 z-50 bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border-2 border-slate-200 dark:border-zinc-700 p-4 w-72">
                <p className="text-xs font-black text-slate-700 dark:text-zinc-200 mb-3 uppercase tracking-wider">
                  🎨 Color de Encabezado para Impresión
                </p>
                <div className="grid grid-cols-6 gap-2">
                  {PRINT_COLORS.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => handleSelectPrintColor(c.hex)}
                      title={c.label}
                      className={`w-9 h-9 rounded-xl cursor-pointer transition-all active:scale-90 shadow-md ${
                        printColor === c.hex
                          ? 'ring-3 ring-offset-2 ring-slate-900 dark:ring-white scale-110'
                          : 'hover:scale-105'
                      }`}
                      style={{ background: c.gradient, border: 'none' }}
                    />
                  ))}
                </div>
                <p className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 mt-3">
                  Seleccionado: <span className="text-slate-700 dark:text-zinc-200 font-black">{activePrintColor.label}</span>
                </p>
              </div>
            )}
          </div>

          {/* Botón Imprimir */}
          <button
            type="button"
            onClick={handlePrintReport}
            className="px-4 py-2.5 rounded-2xl border-2 border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 font-black text-xs uppercase tracking-wider flex items-center gap-2 shadow-xs transition-all cursor-pointer whitespace-nowrap active:scale-95"
            title="Imprimir reporte oficial de ventas y productividad"
          >
            <Printer className="w-4 h-4 text-slate-600 dark:text-zinc-400" />
            <span>{t('common.print', 'IMPRIMIR')}</span>
          </button>
        </div>
      </div>

      {/* ======================================================== */}
      {/* 4 CARDS DE RESUMEN EJECUTIVO (DISEÑO COLOR GRADIENT)      */}
      {/* ======================================================== */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {/* 1. TOTAL VENDIDO */}
        <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-lg shadow-rose-500/20 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-rose-100">TOTAL VENDIDO</span>
            <div className="w-8 h-8 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center">
              <DollarSign className="w-4 h-4 text-white" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-black tracking-tight font-mono">
              {formatCurrency(report.periodTotalSales, activeBusiness?.currency || 'BOB')}
            </div>
            <p className="text-[10px] text-rose-100 font-bold mt-0.5">{report.periodTotalTickets} {t('seller_report.tickets_issued', 'tickets emitidos')}</p>
          </div>
        </div>

        {/* 2. GANANCIA NETA */}
        <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/20 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-emerald-100">GANANCIA NETA</span>
            <div className="w-8 h-8 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center">
              <TrendingUp className="w-4 h-4 text-white" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-black tracking-tight font-mono">
              {formatCurrency(report.periodTotalProfit, activeBusiness?.currency || 'BOB')}
            </div>
            <p className="text-[10px] text-emerald-100 font-bold mt-0.5">{report.periodMargin.toFixed(1)}% margen neto</p>
          </div>
        </div>

        {/* 3. COSTO MERCADERÍA */}
        <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg shadow-blue-500/20 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-blue-100">COSTO MERCADERÍA</span>
            <div className="w-8 h-8 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center">
              <ShoppingBag className="w-4 h-4 text-white" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-black tracking-tight font-mono">
              {formatCurrency(report.periodTotalCost, activeBusiness?.currency || 'BOB')}
            </div>
            <p className="text-[10px] text-blue-100 font-bold mt-0.5">{t('seller_report.cost_sub', 'Costo de productos vendidos')}</p>
          </div>
        </div>

        {/* 4. VENDEDOR ESTRELLA */}
        <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-purple-500 to-pink-600 text-white shadow-lg shadow-purple-500/20 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-purple-100">VENDEDOR ESTRELLA</span>
            <div className="w-8 h-8 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center">
              <Award className="w-4 h-4 text-white" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-xl sm:text-2xl font-black tracking-tight truncate">
              {report.topSeller ? report.topSeller.fullName : t('employees.waiting', 'Esperando ventas')}
            </div>
            <p className="text-[10px] text-purple-100 font-bold mt-0.5 font-mono truncate">
              {report.topSeller ? `+ ${formatCurrency(report.topSeller.profit, activeBusiness?.currency || 'BOB')} ganancia` : t('reports.no_data', 'Sin datos para el periodo')}
            </p>
          </div>
        </div>
      </div>
      {/* ======================================================== */}
      {/* BARRA DE BÚSQUEDA Y FILTROS DE PERÍODO / FECHA           */}
      {/* ======================================================== */}
      <Card className="rounded-2xl border border-slate-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 p-2 sm:p-2.5">
          {/* Input de Búsqueda */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrar por nombre de vendedor o sucursal..."
              className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-zinc-800/80 text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 text-xs font-bold rounded-xl border border-slate-200/80 dark:border-zinc-700 focus:outline-none focus:border-emerald-500 transition-all"
            />
          </div>

          {/* Selector de Período con botones: Hoy, Semana, Mes, Todos, Fecha */}
          <div className="flex items-center gap-1 bg-slate-100/80 dark:bg-zinc-800/80 p-1 rounded-xl self-start md:self-auto overflow-x-auto max-w-full">
            {([
              { key: 'today',  label: 'Hoy' },
              { key: 'week',   label: 'Semana' },
              { key: 'month',  label: 'Mes' },
              { key: 'all',    label: 'Todos' },
              { key: 'custom', label: '📅 Fecha' },
            ] as const).map(({ key, label }) => (
              <button
                key={key}
                type="button"
                onClick={() => setTimeRange(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer whitespace-nowrap ${
                  timeRange === key
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Fila desplegable: Rango personalizado Desde / Hasta */}
        {timeRange === 'custom' && (
          <div className="flex flex-wrap items-center gap-3 px-4 py-2.5 border-t border-slate-100 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/50">
            <Calendar className="w-4 h-4 text-emerald-500 flex-shrink-0" />
            <label className="text-[11px] font-black text-slate-500 dark:text-zinc-400 uppercase tracking-wider whitespace-nowrap">
              {t('sales.from', 'Desde')}
            </label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="text-xs font-bold bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-2.5 py-1 text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-emerald-500 cursor-pointer"
            />
            <span className="text-slate-300 dark:text-zinc-600 font-black">→</span>
            <label className="text-[11px] font-black text-slate-500 dark:text-zinc-400 uppercase tracking-wider whitespace-nowrap">
              {t('sales.to', 'Hasta')}
            </label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="text-xs font-bold bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-2.5 py-1 text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-emerald-500 cursor-pointer"
            />
          </div>
        )}
      </Card>

      {/* ======================================================== */}
      {/* DESGLOSE POR SUCURSAL Y TABLA DE VENDEDORES              */}
      {/* ======================================================== */}
      {loading ? (
        <div className="p-12 text-center">
          <div className="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs font-bold text-slate-500">Calculando ventas y ganancias por sucursal...</p>
        </div>
      ) : filteredBranches.length === 0 ? (
        <Card className="p-12 text-center rounded-2xl bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800">
          <Store className="w-10 h-10 text-slate-300 dark:text-zinc-700 mx-auto mb-3" />
          <h3 className="text-sm font-black text-slate-800 dark:text-zinc-200">
            No se encontraron resultados
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Prueba cambiando el período de tiempo o el texto del buscador.
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredBranches.map((b) => {
            const sellerEntries = Object.values(b.sellers);
            const branchMargin = b.totalSales > 0 ? (b.totalProfit / b.totalSales) * 100 : 0;

            return (
              <Card
                key={b.branchId}
                className="overflow-hidden rounded-2xl border border-slate-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs"
              >
                {/* Cabecera de Sucursal */}
                <div className="p-4 bg-slate-50/80 dark:bg-zinc-800/40 border-b border-slate-100 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-600 text-white flex items-center justify-center font-bold shadow-xs">
                      <Store className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-black text-slate-900 dark:text-zinc-100">
                          {b.branchName}
                        </h3>
                        {b.isMain && (
                          <span className="text-[9px] font-black uppercase px-2 py-0.5 bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 rounded-full">
                            Principal
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400">
                        {sellerEntries.length} vendedor{sellerEntries.length === 1 ? '' : 'es'} con actividad en este período
                      </p>
                    </div>
                  </div>

                  {/* Totales de la Sucursal */}
                  <div className="flex items-center gap-4 sm:gap-6 text-right">
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-black block">Facturado</span>
                      <span className="font-mono font-black text-slate-900 dark:text-zinc-100 text-sm">
                        Bs {b.totalSales.toFixed(2)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-emerald-600 dark:text-emerald-400 uppercase font-black block">Ganancia</span>
                      <span className="font-mono font-black text-emerald-600 dark:text-emerald-400 text-sm">
                        Bs {b.totalProfit.toFixed(2)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-black block">Margen</span>
                      <span className="font-mono font-black text-indigo-600 dark:text-indigo-400 text-sm">
                        {branchMargin.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                </div>

                {/* Tabla de Vendedores */}
                {sellerEntries.length === 0 ? (
                  <div className="p-8 text-center text-slate-400 text-xs">
                    Sin ventas registradas en esta sucursal para el período seleccionado.
                  </div>
                ) : (
                  <>
                    {/* Vista Móvil (Tarjetas ordenadas) */}
                    <div className="md:hidden divide-y divide-slate-100 dark:divide-zinc-800">
                      {sellerEntries.map((seller) => {
                        const sellerMargin = seller.totalSold > 0 ? (seller.profit / seller.totalSold) * 100 : 0;
                        const shareOfBranch = b.totalSales > 0 ? (seller.totalSold / b.totalSales) * 100 : 0;
                        const roleLabel =
                          seller.role === 'owner' ? 'Propietario' : seller.role === 'admin' ? 'Admin' : 'Vendedor';

                        return (
                          <div key={seller.userId} className="p-4 space-y-3">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center font-black text-xs shrink-0 shadow-xs">
                                  {seller.fullName.slice(0, 2).toUpperCase()}
                                </div>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-slate-900 dark:text-zinc-100 font-black text-xs truncate">
                                      {seller.fullName}
                                    </span>
                                    <span className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-zinc-800 text-[9px] font-bold text-slate-500">
                                      {roleLabel}
                                    </span>
                                  </div>
                                  {seller.email && (
                                    <p className="text-[10px] text-slate-400 font-mono truncate">{seller.email}</p>
                                  )}
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() =>
                                  setDetailTarget({
                                    sellerName: seller.fullName,
                                    sellerEmail: seller.email,
                                    sellerRole: roleLabel,
                                    branchName: b.branchName,
                                    sales: seller.sales,
                                    totalSold: seller.totalSold,
                                    totalProfit: seller.profit,
                                  })
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/50 dark:hover:bg-blue-900/60 text-blue-600 dark:text-blue-400 border border-blue-200/80 dark:border-blue-800/80 text-[11px] font-black cursor-pointer shrink-0 transition-colors"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>Detalle</span>
                              </button>
                            </div>

                            <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800/60 text-center">
                              <div>
                                <span className="text-[9px] uppercase font-black text-slate-400 block">Tickets</span>
                                <span className="font-mono font-black text-xs text-slate-800 dark:text-zinc-200">
                                  {seller.salesCount}
                                </span>
                              </div>
                              <div>
                                <span className="text-[9px] uppercase font-black text-slate-400 block">Ventas</span>
                                <span className="font-mono font-black text-xs text-slate-900 dark:text-white">
                                  {formatCurrency(seller.totalSold, activeBusiness?.currency || 'BOB')}
                                </span>
                              </div>
                              <div>
                                <span className="text-[9px] uppercase font-black text-emerald-600 dark:text-emerald-400 block">Ganancia</span>
                                <span className="font-mono font-black text-xs text-emerald-600 dark:text-emerald-400">
                                  +{formatCurrency(seller.profit, activeBusiness?.currency || 'BOB')}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center justify-between text-[10px] text-slate-500">
                              <span>
                                Margen:{' '}
                                <strong className="text-emerald-600 dark:text-emerald-400">
                                  {sellerMargin.toFixed(1)}%
                                </strong>
                              </span>
                              <span>
                                Aporte sucursal: <strong className="font-mono">{shareOfBranch.toFixed(0)}%</strong>
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Vista Escritorio (Tabla Mejorada) */}
                    <div className="hidden md:block overflow-x-auto">
                      <table className="w-full min-w-[780px] text-left text-xs">
                        <thead className="bg-slate-50/90 dark:bg-zinc-900/90 text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-zinc-400 border-b border-slate-200/80 dark:border-zinc-800">
                          <tr>
                            <th className="py-3 px-4">{t('seller_report.seller', 'Vendedor')}</th>
                            <th className="py-3 px-3 text-center">{t('common.tickets', 'Tickets')}</th>
                            <th className="py-3 px-3 text-right">{t('seller_report.sales', 'Ventas')}</th>
                            <th className="py-3 px-3 text-right">{t('seller_report.cost', 'Costo Mercadería')}</th>
                            <th className="py-3 px-3 text-right">{t('seller_report.profit', 'Ganancia')}</th>
                            <th className="py-3 px-3 text-center">{t('seller_report.margin_col', 'Margen')}</th>
                            <th className="py-3 px-3 text-right">Aporte</th>
                            <th className="py-3 px-4 text-center">Detalle</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80 font-bold">
                          {sellerEntries.map((seller, idx) => {
                            const sellerMargin = seller.totalSold > 0 ? (seller.profit / seller.totalSold) * 100 : 0;
                            const shareOfBranch = b.totalSales > 0 ? (seller.totalSold / b.totalSales) * 100 : 0;
                            const roleLabel =
                              seller.role === 'owner' ? 'Propietario' : seller.role === 'admin' ? 'Admin' : 'Vendedor';

                            return (
                              <tr
                                key={seller.userId}
                                className={`transition-colors hover:bg-emerald-50/40 dark:hover:bg-emerald-950/15 ${
                                  idx % 2 === 1 ? 'bg-slate-50/35 dark:bg-zinc-900/30' : ''
                                }`}
                              >
                                {/* Vendedor */}
                                <td className="py-3.5 px-4">
                                  <div className="flex items-center gap-3 min-w-0">
                                    <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center font-black text-xs shrink-0 shadow-xs">
                                      {seller.fullName.slice(0, 2).toUpperCase()}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center gap-1.5">
                                        <span className="text-slate-900 dark:text-zinc-100 font-black text-xs truncate" title={seller.fullName}>
                                          {seller.fullName}
                                        </span>
                                        <span className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-zinc-800 text-[9px] font-extrabold text-slate-500 dark:text-zinc-400">
                                          {roleLabel}
                                        </span>
                                      </div>
                                      {seller.email && (
                                        <div className="text-[10px] text-slate-400 font-mono truncate mt-0.5" title={seller.email}>
                                          {seller.email}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                </td>

                                {/* Tickets */}
                                <td className="py-3.5 px-3 text-center">
                                  <span className="inline-flex items-center justify-center min-w-[28px] px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-zinc-800 font-mono font-black text-slate-800 dark:text-zinc-200 text-xs">
                                    {seller.salesCount}
                                  </span>
                                </td>

                                {/* Ventas */}
                                <td className="py-3.5 px-3 text-right font-mono font-black text-slate-900 dark:text-zinc-100 text-xs whitespace-nowrap">
                                  {formatCurrency(seller.totalSold, activeBusiness?.currency || 'BOB')}
                                </td>

                                {/* Costo */}
                                <td className="py-3.5 px-3 text-right font-mono text-slate-500 dark:text-zinc-400 text-xs whitespace-nowrap">
                                  {formatCurrency(seller.cost, activeBusiness?.currency || 'BOB')}
                                </td>

                                {/* Ganancia */}
                                <td className="py-3.5 px-3 text-right font-mono font-black text-emerald-600 dark:text-emerald-400 text-xs whitespace-nowrap">
                                  + {formatCurrency(seller.profit, activeBusiness?.currency || 'BOB')}
                                </td>

                                {/* Margen */}
                                <td className="py-3.5 px-3 text-center">
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800">
                                    {sellerMargin.toFixed(1)}%
                                  </span>
                                </td>

                                {/* Aporte */}
                                <td className="py-3.5 px-3 text-right">
                                  <div className="flex items-center justify-end gap-2">
                                    <div className="w-16 bg-slate-100 dark:bg-zinc-800 rounded-full h-2 overflow-hidden">
                                      <div
                                        className="bg-gradient-to-r from-emerald-500 to-teal-500 h-full rounded-full transition-all"
                                        style={{ width: `${Math.min(100, Math.max(0, shareOfBranch))}%` }}
                                      />
                                    </div>
                                    <span className="font-mono text-[11px] text-slate-600 dark:text-zinc-300 font-black shrink-0 w-9 text-right">
                                      {shareOfBranch.toFixed(0)}%
                                    </span>
                                  </div>
                                </td>

                                {/* Detalle (Ojito) */}
                                <td className="py-3.5 px-4 text-center">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setDetailTarget({
                                        sellerName: seller.fullName,
                                        sellerEmail: seller.email,
                                        sellerRole: roleLabel,
                                        branchName: b.branchName,
                                        sales: seller.sales,
                                        totalSold: seller.totalSold,
                                        totalProfit: seller.profit,
                                      })
                                    }
                                    title="Ver productos vendidos, fecha y hora"
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-600 text-blue-600 hover:text-white dark:bg-blue-950/50 dark:hover:bg-blue-600 dark:text-blue-400 dark:hover:text-white border border-blue-200/80 dark:border-blue-800/80 text-[11px] font-black transition-all cursor-pointer active:scale-95"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                    <span>Ver</span>
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Modal: Detalle de Productos Vendidos por Vendedor */}
      {detailTarget &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs animate-fade-in"
            onClick={() => setDetailTarget(null)}
          >
            <div
              className="w-full max-w-2xl bg-white dark:bg-[#181615] rounded-3xl border border-slate-200 dark:border-zinc-800 shadow-2xl overflow-hidden flex flex-col max-h-[88vh] animate-scale-in"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center font-black text-sm shrink-0">
                    {detailTarget.sellerName.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-black truncate">{detailTarget.sellerName}</h3>
                      <span className="px-2 py-0.5 rounded-full bg-white/15 text-[10px] font-bold">
                        {detailTarget.sellerRole}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 truncate">
                      {detailTarget.branchName} · {detailTarget.sales.length} ticket{detailTarget.sales.length === 1 ? '' : 's'} en el período
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailTarget(null)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Resumen */}
              <div className="px-5 py-3 bg-slate-50 dark:bg-zinc-900 border-b border-slate-200 dark:border-zinc-800 grid grid-cols-3 gap-3 text-center shrink-0">
                <div>
                  <span className="text-[10px] font-black uppercase text-slate-400 block">Tickets</span>
                  <span className="font-mono font-black text-sm text-slate-900 dark:text-white">
                    {detailTarget.sales.length}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase text-slate-400 block">Total Vendido</span>
                  <span className="font-mono font-black text-sm text-slate-900 dark:text-white">
                    {formatCurrency(detailTarget.totalSold, activeBusiness?.currency || 'BOB')}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase text-emerald-600 dark:text-emerald-400 block">Ganancia Neta</span>
                  <span className="font-mono font-black text-sm text-emerald-600 dark:text-emerald-400">
                    + {formatCurrency(detailTarget.totalProfit, activeBusiness?.currency || 'BOB')}
                  </span>
                </div>
              </div>

              {/* Lista cronológica de ventas y productos */}
              <div className="p-5 overflow-y-auto space-y-3">
                {detailTarget.sales.length === 0 ? (
                  <p className="text-center text-xs text-slate-400 py-8">
                    No hay ventas registradas para este vendedor en el período seleccionado.
                  </p>
                ) : (
                  detailTarget.sales.map((sale) => {
                    const saleDate = new Date(sale.created_at);
                    const dateLabel = saleDate.toLocaleDateString('es-ES', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    });
                    const timeLabel = saleDate.toLocaleTimeString('es-ES', {
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    });
                    const payLabel =
                      sale.payment_method === 'cash'
                        ? 'Efectivo'
                        : sale.payment_method === 'transfer'
                        ? 'QR / Trans.'
                        : 'Tarjeta';

                    return (
                      <div
                        key={sale.id}
                        className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 overflow-hidden"
                      >
                        {/* Cabecera del ticket */}
                        <div className="px-4 py-2.5 bg-slate-50 dark:bg-zinc-800/70 border-b border-slate-200/70 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-900 dark:bg-zinc-700 text-white font-mono font-black text-[11px]">
                              <Receipt className="w-3 h-3 text-emerald-400" />
                              #{sale.invoice_number}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 dark:text-zinc-300">
                              <Calendar className="w-3 h-3 text-slate-400" />
                              {dateLabel}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-blue-600 dark:text-blue-400">
                              <Clock className="w-3 h-3" />
                              {timeLabel}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-slate-200/70 dark:bg-zinc-700 text-[10px] font-bold text-slate-700 dark:text-zinc-300">
                              {payLabel}
                            </span>
                          </div>

                          <div className="text-right">
                            <span className="font-mono font-black text-emerald-600 dark:text-emerald-400 text-xs">
                              {formatCurrency(sale.total, activeBusiness?.currency || 'BOB')}
                            </span>
                          </div>
                        </div>

                        {/* Productos vendidos en ese ticket */}
                        <div className="divide-y divide-slate-100 dark:divide-zinc-800/80">
                          {sale.items.length === 0 ? (
                            <div className="px-4 py-2.5 text-[11px] text-slate-400 italic">
                              Sin detalle de productos registrado
                            </div>
                          ) : (
                            sale.items.map((item, idx) => (
                              <div
                                key={`${sale.id}-${item.productId}-${idx}`}
                                className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-zinc-800 border border-slate-200/70 dark:border-zinc-700 flex items-center justify-center overflow-hidden shrink-0">
                                    {item.imageUrl ? (
                                      <img
                                        src={item.imageUrl}
                                        alt={item.name}
                                        className="w-full h-full object-cover"
                                      />
                                    ) : (
                                      <Package className="w-4 h-4 text-slate-400" />
                                    )}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="font-bold text-slate-900 dark:text-zinc-100 truncate">
                                      {item.name}
                                    </p>
                                    <p className="text-[10px] text-slate-400 font-mono">
                                      Vendedor: {detailTarget.sellerName} · {item.quantity} x{' '}
                                      {formatCurrency(item.unitPrice, activeBusiness?.currency || 'BOB')}
                                    </p>
                                  </div>
                                </div>

                                <span className="font-mono font-black text-slate-800 dark:text-zinc-200 whitespace-nowrap">
                                  {formatCurrency(item.totalPrice, activeBusiness?.currency || 'BOB')}
                                </span>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Footer */}
              <div className="px-5 py-3 border-t border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 flex justify-end shrink-0">
                <button
                  type="button"
                  onClick={() => setDetailTarget(null)}
                  className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-white text-xs font-black cursor-pointer transition-colors"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
