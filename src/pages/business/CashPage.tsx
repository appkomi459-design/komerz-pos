import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Wallet,
  PlayCircle,
  StopCircle,
  Plus,
  Minus,
  DollarSign,
  TrendingUp,
  ArrowUpCircle,
  ArrowDownCircle,
  AlertTriangle,
  Printer,
  X,
  RefreshCw,
  History,
  Calculator,
  ShoppingCart,
  Check,
  Banknote,
  Smartphone,
  Building2,
  User,
  Lock,
  Calendar,
  FileText,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useBusiness } from '@/contexts/BusinessContext';
import { useAuth } from '@/contexts/AuthContext';
import { Card } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { formatDate } from '@/utils/formatters';
import { appNotify } from '@/utils/appNotify';
import type { CashSession, CashMovement, Sale } from '@/types';
import { useLanguage } from '@/contexts/LanguageContext';

interface CashSellerOption {
  memberId: string;
  userId: string;
  fullName: string;
  role: string;
  branchId: string | null;
  canAccessCash: boolean;
}

const getLocalDateStr = (d: Date = new Date()): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const getRelativeDateStr = (daysAgo: number): string => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return getLocalDateStr(d);
};

const parseDateRangeFromStr = (dateStr: string) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  const start = new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
  const end = new Date(y, (m || 1) - 1, d || 1, 23, 59, 59, 999);
  return { start, end };
};

export const CashPage: React.FC = () => {
  const { activeBusiness, activeMembership, currentRole } = useBusiness();
  const { user, profile } = useAuth();
  const { t } = useLanguage();

  const isManager = currentRole === 'owner' || currentRole === 'admin';
  const canUseCash = isManager || activeMembership?.can_access_cash !== false;

  const [loading, setLoading] = useState(true);
  const [branches, setBranches] = useState<{ id: string; name: string; is_main: boolean }[]>([]);
  const [sellers, setSellers] = useState<CashSellerOption[]>([]);
  const [openSessions, setOpenSessions] = useState<CashSession[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [pastSessions, setPastSessions] = useState<CashSession[]>([]);
  const [todaySales, setTodaySales] = useState<Sale[]>([]);
  const [movements, setMovements] = useState<CashMovement[]>([]);

  // Filtros (para dueño/admin) y fecha seleccionada — persistidos por negocio
  const [filterBranchId, setFilterBranchId] = useState<string>('all');
  const [filterUserId, setFilterUserId] = useState<string>('all');
  const [selectedDateStr, setSelectedDateStr] = useState<string>(() => getLocalDateStr());
  const [allSessionsList, setAllSessionsList] = useState<CashSession[]>([]);

  const todayStr = getLocalDateStr();
  const isViewingToday = selectedDateStr === todayStr;

  // Restaurar filtros, fecha y caja seleccionada al cargar o cambiar de negocio
  useEffect(() => {
    if (!activeBusiness?.id) return;
    try {
      const savedBranch = localStorage.getItem(`komerz_cash_branch_${activeBusiness.id}`);
      const savedUser = localStorage.getItem(`komerz_cash_user_${activeBusiness.id}`);
      const savedSession = localStorage.getItem(`komerz_cash_session_${activeBusiness.id}`);
      const savedDateRaw = localStorage.getItem(`komerz_cash_date_${activeBusiness.id}`);
      setFilterBranchId(savedBranch || 'all');
      setFilterUserId(savedUser || 'all');
      setSelectedSessionId(savedSession || null);
      if (savedDateRaw) {
        const parsed = JSON.parse(savedDateRaw);
        if (parsed?.day === getLocalDateStr() && parsed?.date) {
          setSelectedDateStr(parsed.date);
        } else {
          setSelectedDateStr(getLocalDateStr());
        }
      } else {
        setSelectedDateStr(getLocalDateStr());
      }
    } catch {
      // ignore storage errors
    }
  }, [activeBusiness?.id]);

  const updateSelectedDate = (dateStr: string) => {
    if (!dateStr) return;
    setSelectedDateStr(dateStr);
    if (activeBusiness?.id) {
      try {
        localStorage.setItem(
          `komerz_cash_date_${activeBusiness.id}`,
          JSON.stringify({ date: dateStr, day: getLocalDateStr() })
        );
      } catch {}
    }
  };

  const updateFilterBranch = (val: string) => {
    setFilterBranchId(val);
    if (activeBusiness?.id) {
      try { localStorage.setItem(`komerz_cash_branch_${activeBusiness.id}`, val); } catch {}
    }
  };

  const updateFilterUser = (val: string) => {
    setFilterUserId(val);
    if (activeBusiness?.id) {
      try { localStorage.setItem(`komerz_cash_user_${activeBusiness.id}`, val); } catch {}
    }
  };

  const selectSession = useCallback((id: string | null) => {
    setSelectedSessionId(id);
    if (activeBusiness?.id) {
      try {
        if (id) localStorage.setItem(`komerz_cash_session_${activeBusiness.id}`, id);
        else localStorage.removeItem(`komerz_cash_session_${activeBusiness.id}`);
      } catch {}
    }
  }, [activeBusiness?.id]);

  // Modal: Abrir Turno
  const [isOpenSessionModal, setIsOpenSessionModal] = useState(false);
  const [openingBalance, setOpeningBalance] = useState('');
  const [openingNotes, setOpeningNotes] = useState('');
  const [modalBranchId, setModalBranchId] = useState<string>('');
  const [modalUserId, setModalUserId] = useState<string>('');
  const [savingOpen, setSavingOpen] = useState(false);

  // Modal: Cerrar Turno
  const [isCloseSessionModal, setIsCloseSessionModal] = useState(false);
  const [closingBalance, setClosingBalance] = useState('');
  const [closingNotes, setClosingNotes] = useState('');
  const [savingClose, setSavingClose] = useState(false);
  const [showDenomCalc, setShowDenomCalc] = useState(false);
  const [denomCounts, setDenomCounts] = useState<Record<string, string>>({});

  // Modal: Movimiento Manual
  const [isMovementModal, setIsMovementModal] = useState(false);
  const [movementType, setMovementType] = useState<'income' | 'expense'>('income');
  const [movementAmount, setMovementAmount] = useState('');
  const [movementDesc, setMovementDesc] = useState('');
  const [savingMovement, setSavingMovement] = useState(false);

  const cashierName = profile?.full_name || profile?.email || 'Cajero';

  /* ─── Carga ─── */
  const fetchData = useCallback(async () => {
    if (!activeBusiness?.id) return;
    try {
      setLoading(true);
      const { start: rangeStart, end: rangeEnd } = parseDateRangeFromStr(selectedDateStr);

      const [sessionsRes, salesRes, branchesRes, membersRes] = await Promise.all([
        supabase.from('cash_sessions').select('*').eq('business_id', activeBusiness.id).order('opened_at', { ascending: false }).limit(100),
        supabase.from('sales').select('*').eq('business_id', activeBusiness.id).eq('status', 'completed')
          .gte('created_at', rangeStart.toISOString()).lte('created_at', rangeEnd.toISOString()).order('created_at', { ascending: false }),
        supabase.from('branches').select('id, name, is_main').eq('business_id', activeBusiness.id).eq('is_active', true).order('is_main', { ascending: false }),
        supabase.from('business_members').select('id, user_id, role, branch_id, is_active, can_access_cash').eq('business_id', activeBusiness.id).eq('is_active', true),
      ]);

      const branchList = (branchesRes.data || []) as { id: string; name: string; is_main: boolean }[];
      setBranches(branchList);

      const membersData = (membersRes.data || []) as any[];
      const userIds = membersData.map((m) => m.user_id).filter(Boolean);
      const profileNames: Record<string, string> = {};
      if (userIds.length > 0) {
        const { data: profData } = await supabase.from('profiles').select('id, full_name, email').in('id', userIds);
        (profData || []).forEach((p: any) => {
          profileNames[p.id] = p.full_name || p.email || 'Vendedor';
        });
      }

      const sellerOpts: CashSellerOption[] = membersData.map((m) => ({
        memberId: m.id,
        userId: m.user_id,
        fullName: profileNames[m.user_id] || 'Vendedor',
        role: m.role,
        branchId: m.branch_id || null,
        canAccessCash: m.can_access_cash !== false,
      }));
      setSellers(sellerOpts);

      let allSessions = (sessionsRes.data || []) as CashSession[];
      if (!isManager && user?.id) {
        allSessions = allSessions.filter((s) => s.user_id === user.id);
      }
      const openList = allSessions.filter((s) => s.status === 'open');
      const closedList = allSessions.filter((s) => s.status === 'closed');

      setAllSessionsList(allSessions);
      setOpenSessions(openList);
      setPastSessions(closedList);
      setTodaySales((salesRes.data || []) as Sale[]);

      let savedId: string | null = null;
      try {
        savedId = localStorage.getItem(`komerz_cash_session_${activeBusiness.id}`);
      } catch {}

      setSelectedSessionId((prev) => {
        const preferred = prev || savedId;
        if (preferred && openList.some((s) => s.id === preferred)) {
          return preferred;
        }
        const fallbackId = openList[0]?.id || null;
        try {
          if (fallbackId) localStorage.setItem(`komerz_cash_session_${activeBusiness.id}`, fallbackId);
          else localStorage.removeItem(`komerz_cash_session_${activeBusiness.id}`);
        } catch {}
        return fallbackId;
      });

      const mainB = branchList.find((b) => b.is_main) || branchList[0];
      setModalBranchId((prev) => prev || mainB?.id || '');
      setModalUserId((prev) => prev || user?.id || sellerOpts[0]?.userId || '');
    } catch (err) {
      console.error('Error cargando caja:', err);
    } finally {
      setLoading(false);
    }
  }, [activeBusiness?.id, isManager, user?.id, selectedDateStr]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const loadMovementsForSession = useCallback(async (sessionId: string | null) => {
    if (!sessionId) {
      setMovements([]);
      return;
    }
    const { data: movData, error } = await supabase
      .from('cash_movements')
      .select('*')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: false });
    if (!error) {
      setMovements((movData || []) as CashMovement[]);
    }
  }, []);

  const sessionsForSelectedDate = useMemo(() => {
    if (isViewingToday) return openSessions;
    const { start, end } = parseDateRangeFromStr(selectedDateStr);
    const startMs = start.getTime();
    const endMs = end.getTime();
    return allSessionsList.filter((s) => {
      const openedMs = new Date(s.opened_at).getTime();
      const closedMs = s.closed_at ? new Date(s.closed_at).getTime() : null;
      return openedMs <= endMs && (!closedMs || closedMs >= startMs);
    });
  }, [isViewingToday, openSessions, allSessionsList, selectedDateStr]);

  const filteredOpenSessions = useMemo(() => {
    return sessionsForSelectedDate.filter((s) => {
      if (filterBranchId !== 'all' && s.branch_id && s.branch_id !== filterBranchId) return false;
      if (filterUserId !== 'all' && s.user_id && s.user_id !== filterUserId) return false;
      return true;
    });
  }, [sessionsForSelectedDate, filterBranchId, filterUserId]);

  const activeSession = useMemo(() => {
    return (
      filteredOpenSessions.find((s) => s.id === selectedSessionId) ||
      filteredOpenSessions[0] ||
      null
    );
  }, [filteredOpenSessions, selectedSessionId]);

  // Cargar movimientos exclusivamente de la caja y fecha seleccionadas
  useEffect(() => {
    let cancelled = false;
    setMovements([]);
    if (!activeBusiness?.id) return;

    (async () => {
      if (isViewingToday) {
        if (!activeSession?.id) return;
        const { data: movData, error } = await supabase
          .from('cash_movements')
          .select('*')
          .eq('session_id', activeSession.id)
          .order('created_at', { ascending: false });
        if (!cancelled && !error) {
          setMovements((movData || []) as CashMovement[]);
        }
      } else {
        const { start, end } = parseDateRangeFromStr(selectedDateStr);
        let query = supabase
          .from('cash_movements')
          .select('*')
          .eq('business_id', activeBusiness.id)
          .gte('created_at', start.toISOString())
          .lte('created_at', end.toISOString())
          .order('created_at', { ascending: false });

        if (activeSession?.id) {
          query = query.eq('session_id', activeSession.id);
        } else if (!isManager) {
          return;
        }
        const { data: movData, error } = await query;
        if (!cancelled && !error) {
          setMovements((movData || []) as CashMovement[]);
        }
      }
    })();

    return () => { cancelled = true; };
  }, [activeBusiness?.id, activeSession?.id, isViewingToday, selectedDateStr]);

  const visibleSales = useMemo(() => {
    return todaySales.filter((s: any) => {
      // Vendedores/cajeros solo ven sus propias ventas
      if (!isManager && user?.id && s.user_id !== user.id) return false;
      if (activeSession?.branch_id && s.branch_id && s.branch_id !== activeSession.branch_id) return false;
      if (activeSession?.user_id && s.user_id !== activeSession.user_id) return false;
      if (!activeSession && filterBranchId !== 'all' && s.branch_id && s.branch_id !== filterBranchId) return false;
      if (!activeSession && filterUserId !== 'all' && s.user_id !== filterUserId) return false;
      return true;
    });
  }, [todaySales, isManager, user?.id, activeSession, filterBranchId, filterUserId]);

  /* ─── Métricas ─── */
  const metrics = useMemo(() => {
    const cashSales     = visibleSales.filter((s) => s.payment_method === 'cash');
    const transferSales = visibleSales.filter((s) => s.payment_method !== 'cash');
    const totalSales    = visibleSales.reduce((a, s) => a + Number(s.total), 0);
    const totalCash     = cashSales.reduce((a, s) => a + Number(s.total), 0);
    const totalTransfer = transferSales.reduce((a, s) => a + Number(s.total), 0);
    const totalChange   = visibleSales.reduce((a, s) => a + Number(s.change_given || 0), 0);
    const movIncome     = movements.filter((m) => m.type === 'income').reduce((a, m) => a + Number(m.amount), 0);
    const movExpense    = movements.filter((m) => m.type === 'expense').reduce((a, m) => a + Number(m.amount), 0);
    const openBal       = Number(activeSession?.opening_balance || 0);
    const expectedCash  = openBal + totalCash + movIncome - movExpense;
    return { totalSales, totalCash, totalTransfer, totalChange, movIncome, movExpense, expectedCash, salesCount: visibleSales.length, cashSalesCount: cashSales.length, transferSalesCount: transferSales.length };
  }, [visibleSales, movements, activeSession]);

  const getBranchName = (bId?: string | null) =>
    branches.find((b) => b.id === bId)?.name || 'Sucursal Principal';

  /* ─── Abrir turno ─── */
  const handleOpenSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBusiness?.id) return;
    if (!canUseCash) {
      appNotify('No tienes permiso para abrir caja.', 'error', 'Acceso restringido');
      return;
    }

    const targetUserId = isManager ? (modalUserId || user?.id || null) : (user?.id || null);
    const targetBranchId = isManager
      ? (modalBranchId || branches.find((b) => b.is_main)?.id || null)
      : (activeMembership?.branch_id || branches.find((b) => b.is_main)?.id || null);

    const assignedSeller = sellers.find((s) => s.userId === targetUserId);
    if (assignedSeller && !assignedSeller.canAccessCash) {
      appNotify(
        `${assignedSeller.fullName} tiene el acceso a Caja bloqueado. Habilítalo primero en Vendedores.`,
        'warning',
        'Vendedor sin permiso de Caja'
      );
      return;
    }

    const alreadyOpen = openSessions.find(
      (s) =>
        (s.user_id || null) === targetUserId &&
        (s.branch_id || null) === targetBranchId
    );
    if (alreadyOpen) {
      appNotify(
        'Ese vendedor ya tiene una caja abierta en esa sucursal.',
        'warning',
        'Caja ya abierta'
      );
      return;
    }

    const assignedName = assignedSeller?.fullName || cashierName;

    try {
      setSavingOpen(true);
      const { data: inserted, error } = await supabase.from('cash_sessions').insert({
        business_id: activeBusiness.id,
        branch_id: targetBranchId,
        user_id: targetUserId,
        opened_by: assignedName,
        opening_balance: parseFloat(openingBalance) || 0,
        status: 'open',
        total_sales: 0, total_cash_sales: 0, total_transfer_sales: 0,
        total_change_given: 0, total_expenses: 0, sales_count: 0,
        notes: openingNotes.trim() || null, opened_at: new Date().toISOString(),
      }).select('id').single();
      if (error) throw error;
      if (inserted?.id) {
        selectSession(inserted.id);
      }
      setIsOpenSessionModal(false); setOpeningBalance(''); setOpeningNotes('');
      appNotify(`Caja abierta para ${assignedName} (${getBranchName(targetBranchId)}).`, 'success', 'Turno iniciado');
      await fetchData();
    } catch (err: any) {
      appNotify(err?.message || 'Error al abrir turno', 'error', 'Error');
    } finally {
      setSavingOpen(false);
    }
  };

  /* ─── Cerrar turno ─── */
  const handleCloseSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSession || !activeBusiness?.id) return;
    try {
      setSavingClose(true);
      const closing  = parseFloat(closingBalance) || 0;
      const expected = metrics.expectedCash;
      const { error } = await supabase.from('cash_sessions').update({
        status: 'closed', closed_by: cashierName, closing_balance: closing,
        expected_balance: expected, difference: closing - expected,
        total_sales: metrics.totalSales, total_cash_sales: metrics.totalCash,
        total_transfer_sales: metrics.totalTransfer, total_change_given: metrics.totalChange,
        total_expenses: metrics.movExpense, sales_count: metrics.salesCount,
        closed_at: new Date().toISOString(), notes: closingNotes.trim() || null,
      }).eq('id', activeSession.id);
      if (error) throw error;
      setIsCloseSessionModal(false); setClosingBalance(''); setClosingNotes('');
      selectSession(null);
      appNotify('Turno cerrado correctamente.', 'success', 'Caja cerrada');
      await fetchData();
    } catch (err: any) {
      appNotify(err?.message || 'Error al cerrar turno', 'error', 'Error');
    } finally { setSavingClose(false); }
  };

  /* ─── Movimiento manual ─── */
  const openMovementModal = (type: 'income' | 'expense') => {
    if (!activeSession?.id) {
      appNotify(
        'Primero abre o selecciona una caja abierta para registrar entradas o salidas.',
        'warning',
        'Sin caja abierta'
      );
      return;
    }
    setMovementType(type);
    setIsMovementModal(true);
  };

  const handleSaveMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBusiness?.id) return;
    if (!activeSession?.id) {
      appNotify('No hay una caja abierta seleccionada.', 'warning', 'Sin caja abierta');
      return;
    }
    const amount = parseFloat(movementAmount);
    if (!amount || amount <= 0) return;
    try {
      setSavingMovement(true);
      const { error } = await supabase.from('cash_movements').insert({
        business_id: activeBusiness.id,
        session_id: activeSession.id,
        type: movementType,
        amount,
        description: movementDesc.trim() || null,
        created_by: cashierName,
      });
      if (error) throw error;
      setIsMovementModal(false); setMovementAmount(''); setMovementDesc('');
      appNotify(
        `${movementType === 'income' ? 'Entrada' : 'Salida'} de Bs ${amount.toFixed(2)} registrada en ${activeSession.opened_by || 'Caja'}.`,
        'success',
        movementType === 'income' ? 'Entrada registrada' : 'Salida registrada'
      );
      await loadMovementsForSession(activeSession.id);
    } catch (err: any) {
      appNotify(err?.message || 'Error al registrar movimiento', 'error', 'Error');
    } finally { setSavingMovement(false); }
  };

  /* ─── Imprimir / Exportar Reporte Z en PDF ─── */
  const handlePrintReport = () => {
    const { start: reportDate } = parseDateRangeFromStr(selectedDateStr);
    const formattedReportDate = reportDate.toLocaleDateString('es-BO', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    const branchLabel = activeSession?.branch_id
      ? getBranchName(activeSession.branch_id)
      : filterBranchId !== 'all'
      ? getBranchName(filterBranchId)
      : 'Todas las sucursales';
    const sessionOwner = activeSession?.opened_by || (filterUserId !== 'all' ? sellers.find((s) => s.userId === filterUserId)?.fullName : null) || cashierName;
    const isClosedSession = activeSession?.status === 'closed';

    const escapeHtml = (str: string) =>
      str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const movementsRowsHtml =
      movements.length === 0
        ? `<tr><td colspan="5" style="text-align:center;color:#64748b;padding:14px;">Sin movimientos manuales registrados en esta fecha/turno.</td></tr>`
        : movements
            .map((m, idx) => {
              const isInc = m.type === 'income';
              const timeStr = new Date(m.created_at).toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' });
              return `
                <tr>
                  <td style="color:#64748b;">${idx + 1}</td>
                  <td style="font-family:monospace;">${timeStr}</td>
                  <td>
                    <span class="badge ${isInc ? 'badge-in' : 'badge-out'}">
                      ${isInc ? 'ENTRADA' : 'SALIDA'}
                    </span>
                  </td>
                  <td>${escapeHtml(m.description || (isInc ? 'Entrada de efectivo' : 'Salida de efectivo'))}</td>
                  <td>${escapeHtml(m.created_by || '—')}</td>
                  <td class="num ${isInc ? 'text-blue' : 'text-rose'}">${isInc ? '+' : '−'} Bs ${Number(m.amount).toFixed(2)}</td>
                </tr>
              `;
            })
            .join('');

    const salesRowsHtml =
      visibleSales.length === 0
        ? `<tr><td colspan="6" style="text-align:center;color:#64748b;padding:12px;">No hay ventas registradas en esta fecha.</td></tr>`
        : visibleSales
            .map((s) => {
              const timeStr = new Date(s.created_at).toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' });
              return `
                <tr>
                  <td style="font-family:monospace;">${timeStr}</td>
                  <td style="font-family:monospace;">${escapeHtml(s.invoice_number || '—')}</td>
                  <td>${s.payment_method === 'cash' ? 'Efectivo' : 'Transf. / QR'}</td>
                  <td class="num">${s.amount_received ? `Bs ${Number(s.amount_received).toFixed(2)}` : '—'}</td>
                  <td class="num">${Number(s.change_given || 0) > 0 ? `Bs ${Number(s.change_given).toFixed(2)}` : '—'}</td>
                  <td class="num bold">Bs ${Number(s.total).toFixed(2)}</td>
                </tr>
              `;
            })
            .join('');

    const docTitle = `Reporte_Caja_${(activeBusiness?.name || 'Komerz').replace(/\s+/g, '_')}_${selectedDateStr}`;

    const content = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(docTitle)}</title>
  <style>
    @page { size: A4; margin: 14mm; }
    * { box-sizing: border-box; }
    body {
      font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, sans-serif;
      color: #0f172a;
      margin: 0;
      padding: 0;
      font-size: 11px;
      line-height: 1.45;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid #059669;
      padding-bottom: 12px;
      margin-bottom: 16px;
    }
    .brand h1 {
      margin: 0;
      font-size: 20px;
      font-weight: 800;
      color: #064e3b;
      letter-spacing: -0.3px;
    }
    .brand p {
      margin: 3px 0 0;
      color: #475569;
      font-size: 11px;
      font-weight: 600;
    }
    .report-meta {
      text-align: right;
      font-size: 10.5px;
      color: #334155;
    }
    .report-meta .pill {
      display: inline-block;
      background: #ecfdf5;
      color: #047857;
      border: 1px solid #a7f3d0;
      font-weight: 800;
      font-size: 10px;
      padding: 3px 8px;
      border-radius: 6px;
      margin-bottom: 4px;
      text-transform: uppercase;
      letter-spacing: 0.4px;
    }
    .info-bar {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 10px 12px;
      margin-bottom: 14px;
    }
    .info-item label {
      display: block;
      font-size: 9px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #64748b;
      font-weight: 700;
    }
    .info-item span {
      font-weight: 700;
      color: #0f172a;
      font-size: 11.5px;
    }
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 10px;
      margin-bottom: 16px;
    }
    .kpi {
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 10px 12px;
      background: #ffffff;
    }
    .kpi label {
      display: block;
      font-size: 9px;
      text-transform: uppercase;
      font-weight: 700;
      color: #64748b;
      margin-bottom: 4px;
    }
    .kpi .val {
      font-size: 15px;
      font-weight: 800;
      font-family: monospace;
      color: #0f172a;
    }
    .kpi.emerald { background: #ecfdf5; border-color: #a7f3d0; }
    .kpi.emerald .val { color: #047857; }
    .section {
      margin-bottom: 16px;
      break-inside: avoid;
    }
    .section-title {
      font-size: 11px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.6px;
      color: #1e293b;
      margin: 0 0 8px;
      padding-bottom: 4px;
      border-bottom: 1px solid #e2e8f0;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 10.5px;
    }
    th {
      background: #f1f5f9;
      color: #475569;
      font-size: 9.5px;
      text-transform: uppercase;
      letter-spacing: 0.4px;
      font-weight: 800;
      text-align: left;
      padding: 7px 8px;
      border-bottom: 1px solid #cbd5e1;
    }
    td {
      padding: 6px 8px;
      border-bottom: 1px solid #f1f5f9;
      vertical-align: middle;
    }
    .num { text-align: right; font-family: monospace; white-space: nowrap; }
    .bold { font-weight: 800; }
    .text-blue { color: #1d4ed8; font-weight: 800; }
    .text-rose { color: #be123c; font-weight: 800; }
    .text-emerald { color: #047857; font-weight: 800; }
    .badge {
      display: inline-block;
      padding: 2px 6px;
      border-radius: 4px;
      font-size: 9px;
      font-weight: 800;
    }
    .badge-in { background: #dbeafe; color: #1d4ed8; }
    .badge-out { background: #ffe4e6; color: #be123c; }
    .arqueo-box {
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      overflow: hidden;
    }
    .arqueo-row {
      display: flex;
      justify-content: space-between;
      padding: 7px 12px;
      border-bottom: 1px solid #f1f5f9;
      font-weight: 600;
    }
    .arqueo-row.total {
      background: #ecfdf5;
      color: #065f46;
      font-weight: 800;
      font-size: 12.5px;
      border-bottom: none;
    }
    .signatures {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 40px;
      margin-top: 34px;
      break-inside: avoid;
    }
    .sig-line {
      border-top: 1px solid #94a3b8;
      padding-top: 5px;
      text-align: center;
      font-size: 10px;
      color: #475569;
      font-weight: 600;
    }
    .footer-note {
      margin-top: 18px;
      text-align: center;
      font-size: 9.5px;
      color: #94a3b8;
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="brand">
      <h1>${escapeHtml(activeBusiness?.name || 'Mi Negocio')}</h1>
      <p>Sucursal: ${escapeHtml(branchLabel)}</p>
    </div>
    <div class="report-meta">
      <div class="pill">Reporte de Caja y Movimientos (Z)</div>
      <div><strong>Fecha consultada:</strong> ${escapeHtml(formattedReportDate)}</div>
      <div><strong>Impreso:</strong> ${new Date().toLocaleDateString('es-BO')} ${new Date().toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' })}</div>
    </div>
  </div>

  <div class="info-bar">
    <div class="info-item">
      <label>Caja / Cajero</label>
      <span>${escapeHtml(sessionOwner)}</span>
    </div>
    <div class="info-item">
      <label>Estado del Turno</label>
      <span>${activeSession ? (isClosedSession ? 'Cerrado' : 'Abierto') : 'Consulta por fecha'}</span>
    </div>
    <div class="info-item">
      <label>Generado por</label>
      <span>${escapeHtml(cashierName)}</span>
    </div>
  </div>

  <div class="kpi-grid">
    <div class="kpi">
      <label>Fondo Inicial</label>
      <div class="val">Bs ${Number(activeSession?.opening_balance || 0).toFixed(2)}</div>
    </div>
    <div class="kpi">
      <label>Total Vendido (${metrics.salesCount})</label>
      <div class="val">Bs ${metrics.totalSales.toFixed(2)}</div>
    </div>
    <div class="kpi">
      <label>Efectivo / Transf. QR</label>
      <div class="val" style="font-size:12px;">Ef: Bs ${metrics.totalCash.toFixed(2)}<br/>QR: Bs ${metrics.totalTransfer.toFixed(2)}</div>
    </div>
    <div class="kpi emerald">
      <label>Efectivo Esperado</label>
      <div class="val">Bs ${metrics.expectedCash.toFixed(2)}</div>
    </div>
  </div>

  <div class="section">
    <h2 class="section-title">Arqueo de Caja</h2>
    <div class="arqueo-box">
      <div class="arqueo-row"><span>Fondo Inicial</span><span class="num">+ Bs ${Number(activeSession?.opening_balance || 0).toFixed(2)}</span></div>
      <div class="arqueo-row"><span>Ventas en Efectivo</span><span class="num text-emerald">+ Bs ${metrics.totalCash.toFixed(2)}</span></div>
      <div class="arqueo-row"><span>Entradas Manuales</span><span class="num text-blue">+ Bs ${metrics.movIncome.toFixed(2)}</span></div>
      <div class="arqueo-row"><span>Salidas / Gastos</span><span class="num text-rose">− Bs ${metrics.movExpense.toFixed(2)}</span></div>
      <div class="arqueo-row"><span>Cambio / Vuelto entregado a clientes</span><span class="num">Bs ${metrics.totalChange.toFixed(2)}</span></div>
      <div class="arqueo-row total"><span>EFECTIVO ESPERADO EN CAJA</span><span class="num">Bs ${metrics.expectedCash.toFixed(2)}</span></div>
      ${isClosedSession && activeSession ? `
        <div class="arqueo-row"><span>Efectivo Físico Contado al Cierre</span><span class="num bold">Bs ${Number(activeSession.closing_balance || 0).toFixed(2)}</span></div>
        <div class="arqueo-row"><span>Diferencia de Cierre</span><span class="num bold">${Number(activeSession.difference || 0) >= 0 ? '+' : ''}Bs ${Number(activeSession.difference || 0).toFixed(2)}</span></div>
      ` : ''}
    </div>
  </div>

  <div class="section">
    <h2 class="section-title">Detalle de Movimientos Manuales (${movements.length})</h2>
    <table>
      <thead>
        <tr>
          <th style="width:28px;">#</th>
          <th style="width:65px;">Hora</th>
          <th style="width:78px;">Tipo</th>
          <th>Concepto / Descripción</th>
          <th style="width:110px;">Registrado por</th>
          <th style="width:95px;text-align:right;">Monto</th>
        </tr>
      </thead>
      <tbody>
        ${movementsRowsHtml}
      </tbody>
      ${movements.length > 0 ? `
      <tfoot>
        <tr style="background:#f8fafc;font-weight:800;">
          <td colspan="5" style="text-align:right;padding:7px 8px;">Total Entradas / Total Salidas:</td>
          <td class="num" style="padding:7px 8px;">
            <span class="text-blue">+Bs ${metrics.movIncome.toFixed(2)}</span><br/>
            <span class="text-rose">−Bs ${metrics.movExpense.toFixed(2)}</span>
          </td>
        </tr>
      </tfoot>` : ''}
    </table>
  </div>

  <div class="section">
    <h2 class="section-title">Detalle de Ventas (${visibleSales.length})</h2>
    <table>
      <thead>
        <tr>
          <th style="width:65px;">Hora</th>
          <th style="width:110px;">N° Factura</th>
          <th style="width:95px;">Método</th>
          <th style="text-align:right;">Recibido</th>
          <th style="text-align:right;">Vuelto</th>
          <th style="text-align:right;">Total</th>
        </tr>
      </thead>
      <tbody>
        ${salesRowsHtml}
      </tbody>
      ${visibleSales.length > 0 ? `
      <tfoot>
        <tr style="background:#f8fafc;font-weight:800;">
          <td colspan="5" style="text-align:right;padding:7px 8px;">TOTAL VENDIDO:</td>
          <td class="num text-emerald" style="padding:7px 8px;">Bs ${metrics.totalSales.toFixed(2)}</td>
        </tr>
      </tfoot>` : ''}
    </table>
  </div>

  <div class="signatures">
    <div class="sig-line">Firma del Cajero / Vendedor (${escapeHtml(sessionOwner)})</div>
    <div class="sig-line">Firma del Propietario / Supervisor</div>
  </div>

  <div class="footer-note">Documento generado por Komerz POS · Puedes guardarlo como PDF desde el diálogo de impresión</div>
</body>
</html>`;

    const win = window.open('', '_blank', 'width=900,height=750');
    if (win) {
      win.document.open();
      win.document.write(content);
      win.document.close();
      win.focus();
      setTimeout(() => { win.print(); }, 250);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center min-h-[400px]">
      <div className="text-center">
        <div className="w-10 h-10 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-xs font-bold text-slate-500">Cargando Caja...</p>
      </div>
    </div>
  );

  if (!canUseCash) {
    return (
      <div className="max-w-md mx-auto my-12 p-6 rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-lg text-center space-y-3">
        <div className="w-14 h-14 rounded-2xl bg-amber-100 dark:bg-amber-950/50 text-amber-600 flex items-center justify-center mx-auto">
          <Lock className="w-7 h-7" />
        </div>
        <h2 className="text-lg font-black text-slate-900 dark:text-white">
          Caja restringida por el propietario
        </h2>
        <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
          Tu usuario tiene permiso para vender y usar el catálogo, pero el administrador cerró o deshabilitó el acceso al módulo de Caja para tu cuenta.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-12">

      {/* CABECERA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-lg shadow-emerald-600/20">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-black text-slate-900 dark:text-zinc-100">{t('cash.title', 'Control de Caja')}</h1>
            <p className="text-xs text-slate-400 font-medium flex items-center gap-2 flex-wrap">
              <span>
                {parseDateRangeFromStr(selectedDateStr).start.toLocaleDateString('es-BO', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
              </span>
              {!isViewingToday && (
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 text-[10px] font-black">
                  Consulta histórica
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button type="button" onClick={fetchData} title="Actualizar" className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-600 dark:text-zinc-300 cursor-pointer transition-colors">
            <RefreshCw className="w-4 h-4" />
          </button>
          <button type="button" onClick={handlePrintReport} className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer">
            <Printer className="w-3.5 h-3.5" /><span>Reporte PDF</span>
          </button>
          {isViewingToday && activeSession && (
            <>
              <button type="button" onClick={() => openMovementModal('income')} className="px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 text-xs font-bold flex items-center gap-1 cursor-pointer border border-blue-200 dark:border-blue-800">
                <Plus className="w-3.5 h-3.5" /><span>Entrada</span>
              </button>
              <button type="button" onClick={() => openMovementModal('expense')} className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center gap-1 cursor-pointer border border-rose-200 dark:border-rose-800">
                <Minus className="w-3.5 h-3.5" /><span>Salida</span>
              </button>
              <button type="button" onClick={() => setIsCloseSessionModal(true)} className="px-4 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-700 hover:to-rose-800 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-xs">
                <StopCircle className="w-3.5 h-3.5" /><span>{t('cash.close', 'Cerrar Turno')}</span>
              </button>
            </>
          )}
          {isViewingToday && (!activeSession || isManager) && (
            <button type="button" onClick={() => setIsOpenSessionModal(true)} className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-xs">
              <PlayCircle className="w-3.5 h-3.5" /><span>{isManager ? 'Asignar / Abrir Caja' : t('cash.open', 'Abrir Turno')}</span>
            </button>
          )}
        </div>
      </div>

      {/* SELECTOR DE FECHA (HOY, AYER, HACE 1..7 DÍAS O FECHA EXACTA) */}
      <div className="p-3 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 shadow-xs flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1 mr-1">
            <Calendar className="w-3.5 h-3.5 text-emerald-600" /> Fecha:
          </span>
          <button
            type="button"
            onClick={() => updateSelectedDate(todayStr)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
              selectedDateStr === todayStr
                ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                : 'bg-slate-50 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 border-slate-200 dark:border-zinc-700 hover:border-emerald-400'
            }`}
          >
            Hoy
          </button>
          <button
            type="button"
            onClick={() => updateSelectedDate(getRelativeDateStr(1))}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
              selectedDateStr === getRelativeDateStr(1)
                ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                : 'bg-slate-50 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 border-slate-200 dark:border-zinc-700 hover:border-emerald-400'
            }`}
          >
            Ayer
          </button>

          <select
            aria-label="Seleccionar días anteriores"
            value={
              [1, 2, 3, 4, 5, 6, 7].find((d) => getRelativeDateStr(d) === selectedDateStr)?.toString() || ''
            }
            onChange={(e) => {
              const days = Number(e.target.value);
              if (days >= 1 && days <= 7) updateSelectedDate(getRelativeDateStr(days));
            }}
            className="px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-bold text-slate-700 dark:text-zinc-200 focus:outline-none focus:border-emerald-500 cursor-pointer"
          >
            <option value="">Últimos días...</option>
            <option value="1">Hace 1 día (Ayer)</option>
            <option value="2">Hace 2 días</option>
            <option value="3">Hace 3 días</option>
            <option value="4">Hace 4 días</option>
            <option value="5">Hace 5 días</option>
            <option value="6">Hace 6 días</option>
            <option value="7">Hace 7 días</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold text-slate-400 uppercase hidden sm:inline">Elegir fecha:</span>
          <input
            type="date"
            value={selectedDateStr}
            max={todayStr}
            onChange={(e) => updateSelectedDate(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-bold text-slate-800 dark:text-zinc-200 focus:outline-none focus:border-emerald-500 cursor-pointer"
          />
        </div>
      </div>

      {/* FILTROS Y CAJAS ABIERTAS POR SUCURSAL / VENDEDOR (SOLO DUEÑO/ADMIN) */}
      {isManager && (branches.length > 0 || sellers.length > 0) && (
        <div className="p-3.5 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 space-y-3 shadow-xs">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-zinc-300">
              <Building2 className="w-3.5 h-3.5 text-emerald-600" />
              <select
                value={filterBranchId}
                onChange={(e) => updateFilterBranch(e.target.value)}
                className="px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-bold text-slate-800 dark:text-zinc-200 focus:outline-none focus:border-emerald-500"
              >
                <option value="all">Todas las sucursales</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-zinc-300">
              <User className="w-3.5 h-3.5 text-blue-600" />
              <select
                value={filterUserId}
                onChange={(e) => updateFilterUser(e.target.value)}
                className="px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-bold text-slate-800 dark:text-zinc-200 focus:outline-none focus:border-emerald-500"
              >
                <option value="all">Todos los vendedores</option>
                {sellers.map((s) => (
                  <option key={s.userId} value={s.userId}>
                    {s.fullName} {!s.canAccessCash ? '(Caja bloqueada)' : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filteredOpenSessions.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100 dark:border-zinc-800">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 mr-1">
                {isViewingToday ? 'Cajas abiertas' : 'Cajas de esa fecha'} ({filteredOpenSessions.length}):
              </span>
              {filteredOpenSessions.map((sess) => {
                const isSelected = activeSession?.id === sess.id;
                return (
                  <button
                    key={sess.id}
                    type="button"
                    onClick={() => selectSession(sess.id)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-2 border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                        : 'bg-slate-50 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 border-slate-200 dark:border-zinc-700 hover:border-emerald-400'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${isSelected ? 'bg-white' : 'bg-emerald-500'}`} />
                    <span>{sess.opened_by || 'Cajero'}</span>
                    <span className={`text-[10px] ${isSelected ? 'text-emerald-100' : 'text-slate-400'}`}>
                      · {getBranchName(sess.branch_id)} · Bs {Number(sess.opening_balance).toFixed(0)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* BANNER ESTADO TURNO */}
      {activeSession ? (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950/30 dark:to-teal-950/20 border border-emerald-200 dark:border-emerald-800/60 flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse" />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-black text-emerald-800 dark:text-emerald-300">{t('cash.open_now', 'Turno Abierto')}</span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 text-[10px] font-black">
                  {getBranchName(activeSession.branch_id)}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                Asignado a <strong>{activeSession.opened_by}</strong> · Desde las {new Date(activeSession.opened_at).toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
          </div>
          <div className="text-right">
            <span className="text-[10px] text-slate-500 uppercase font-bold">Fondo Inicial</span>
            <div className="text-xl font-black text-emerald-700 dark:text-emerald-400 font-mono">
              Bs {Number(activeSession.opening_balance).toFixed(2)}
            </div>
          </div>
        </div>
      ) : (
        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0" />
          <div>
            <span className="text-sm font-black text-amber-800 dark:text-amber-300">No hay turno abierto</span>
            <p className="text-[11px] text-amber-700/70 dark:text-amber-400/70">Abre un turno para registrar el fondo inicial y controlar el efectivo del día.</p>
          </div>
        </div>
      )}

      {/* MÉTRICAS DEL DÍA (ESTILO SUCURSALES) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        {/* 1. TOTAL VENDIDO HOY (Rojo Carmesí) */}
        <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-lg shadow-rose-500/20 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-rose-100">
              Total Vendido Hoy
            </span>
            <div className="w-8 h-8 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center">
              <TrendingUp className="w-4 h-4 text-white" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-xl sm:text-2xl font-black tracking-tight font-mono truncate">
              Bs {metrics.totalSales.toFixed(2)}
            </div>
            <p className="text-[10px] text-rose-100 font-bold mt-0.5">
              {metrics.salesCount} {metrics.salesCount === 1 ? 'venta' : 'ventas'} completadas
            </p>
          </div>
        </div>

        {/* 2. COBRADO EN EFECTIVO (Verde Esmeralda) */}
        <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/20 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-emerald-100">
              Cobrado en Efectivo
            </span>
            <div className="w-8 h-8 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center">
              <Banknote className="w-4 h-4 text-white" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-xl sm:text-2xl font-black tracking-tight font-mono truncate">
              Bs {metrics.totalCash.toFixed(2)}
            </div>
            <p className="text-[10px] text-emerald-100 font-bold mt-0.5">
              {metrics.cashSalesCount} ventas en efectivo
            </p>
          </div>
        </div>

        {/* 3. TRANSFERENCIA / QR (Azul Cobalto) */}
        <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg shadow-blue-500/20 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-blue-100">
              Transferencia / QR
            </span>
            <div className="w-8 h-8 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center">
              <Smartphone className="w-4 h-4 text-white" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-xl sm:text-2xl font-black tracking-tight font-mono truncate">
              Bs {metrics.totalTransfer.toFixed(2)}
            </div>
            <p className="text-[10px] text-blue-100 font-bold mt-0.5">
              {metrics.transferSalesCount} ventas digitales
            </p>
          </div>
        </div>

        {/* 4. CAMBIO / VUELTO DADO (Ámbar / Naranja) */}
        <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-lg shadow-amber-500/20 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-amber-100">
              Cambio / Vuelto Dado
            </span>
            <div className="w-8 h-8 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center">
              <Calculator className="w-4 h-4 text-white" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-xl sm:text-2xl font-black tracking-tight font-mono truncate">
              Bs {metrics.totalChange.toFixed(2)}
            </div>
            <p className="text-[10px] text-amber-100 font-bold mt-0.5">
              Vuelto entregado a clientes
            </p>
          </div>
        </div>
      </div>

      {/* ARQUEO + MOVIMIENTOS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Arqueo */}
        <Card className="lg:col-span-1 p-5 rounded-2xl border border-slate-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs space-y-3">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-zinc-200 flex items-center gap-2">
            <Calculator className="w-4 h-4 text-emerald-600" />Arqueo de Caja
          </h3>
          <div className="space-y-2 text-xs font-bold">
            {[
              { label: 'Fondo Inicial', value: `+ Bs ${Number(activeSession?.opening_balance||0).toFixed(2)}`, color: 'text-slate-600 dark:text-zinc-400' },
              { label: 'Ventas en Efectivo', value: `+ Bs ${metrics.totalCash.toFixed(2)}`, color: 'text-emerald-600' },
              { label: 'Entradas Manuales', value: `+ Bs ${metrics.movIncome.toFixed(2)}`, color: 'text-blue-600' },
              { label: 'Salidas / Gastos', value: `− Bs ${metrics.movExpense.toFixed(2)}`, color: 'text-rose-500' },
            ].map(({ label, value, color }) => (
              <div key={label} className="flex justify-between py-1.5 border-b border-slate-100 dark:border-zinc-800">
                <span className="text-slate-500 dark:text-zinc-400">{label}</span>
                <span className={`font-mono ${color}`}>{value}</span>
              </div>
            ))}
            <div className="flex justify-between py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 px-3 mt-1">
              <span className="font-black text-emerald-800 dark:text-emerald-300">Efectivo Esperado</span>
              <span className="font-mono font-black text-emerald-700 dark:text-emerald-400 text-sm">Bs {metrics.expectedCash.toFixed(2)}</span>
            </div>
          </div>
        </Card>

        {/* Movimientos manuales */}
        <Card className="lg:col-span-2 p-5 rounded-2xl border border-slate-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-zinc-200 flex items-center gap-2">
              <ArrowUpCircle className="w-4 h-4 text-blue-600" />Movimientos Manuales
            </h3>
            <div className="flex gap-1.5">
              <button type="button" onClick={handlePrintReport} title="Imprimir o guardar en PDF" className="px-2 py-1 text-[10px] font-black bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 rounded-lg border border-slate-200 dark:border-zinc-700 cursor-pointer flex items-center gap-1">
                <FileText className="w-3 h-3" />PDF
              </button>
              {isViewingToday && (
                <>
                  <button type="button" onClick={() => openMovementModal('income')} className="px-2 py-1 text-[10px] font-black bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg border border-blue-200 cursor-pointer flex items-center gap-1">
                    <Plus className="w-3 h-3" />Entrada
                  </button>
                  <button type="button" onClick={() => openMovementModal('expense')} className="px-2 py-1 text-[10px] font-black bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg border border-rose-200 cursor-pointer flex items-center gap-1">
                    <Minus className="w-3 h-3" />Salida
                  </button>
                </>
              )}
            </div>
          </div>

          {movements.length === 0 ? (
            <div className="py-8 text-center border-2 border-dashed border-slate-200 dark:border-zinc-700 rounded-xl">
              <ArrowUpCircle className="w-6 h-6 text-slate-300 mx-auto mb-2" />
              <p className="text-xs font-bold text-slate-500 dark:text-zinc-400">Sin movimientos en este turno</p>
              <p className="text-[10px] text-slate-400 mt-0.5">Registra entradas (fondos extra) o salidas (gastos menores).</p>
            </div>
          ) : (
            <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
              {movements.map((m) => (
                <div key={m.id} className={`flex items-center justify-between p-2.5 rounded-xl border text-xs font-bold ${m.type === 'income' ? 'bg-blue-50/60 dark:bg-blue-950/30 border-blue-200/80 dark:border-blue-800/50' : 'bg-rose-50/60 dark:bg-rose-950/30 border-rose-200/80 dark:border-rose-800/50'}`}>
                  <div className="flex items-center gap-2">
                    {m.type === 'income' ? <ArrowUpCircle className="w-4 h-4 text-blue-600" /> : <ArrowDownCircle className="w-4 h-4 text-rose-500" />}
                    <div>
                      <p className={m.type === 'income' ? 'text-blue-800 dark:text-blue-300' : 'text-rose-800 dark:text-rose-300'}>{m.description || (m.type === 'income' ? 'Entrada de efectivo' : 'Salida de efectivo')}</p>
                      <p className="text-[10px] text-slate-400 font-medium">{new Date(m.created_at).toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' })}{m.created_by ? ` · ${m.created_by}` : ''}</p>
                    </div>
                  </div>
                  <span className={`font-mono font-black ${m.type === 'income' ? 'text-blue-700 dark:text-blue-300' : 'text-rose-600 dark:text-rose-400'}`}>
                    {m.type === 'income' ? '+' : '−'} Bs {Number(m.amount).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* HISTORIAL VENTAS DEL DÍA */}
      <Card className="overflow-hidden rounded-2xl border border-slate-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs">
        <div className="px-5 py-3.5 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-zinc-200 flex items-center gap-2">
            <ShoppingCart className="w-4 h-4 text-emerald-600" />{isViewingToday ? 'Ventas del Día' : `Ventas del ${selectedDateStr}`} ({visibleSales.length})
          </h3>
          <span className="text-xs font-black text-emerald-600 font-mono">Bs {metrics.totalSales.toFixed(2)} total</span>
        </div>
        {visibleSales.length === 0 ? (
          <div className="py-10 text-center">
            <ShoppingCart className="w-8 h-8 text-slate-200 mx-auto mb-2" />
            <p className="text-xs font-bold text-slate-400">
              {isViewingToday ? 'No hay ventas registradas hoy' : 'No hay ventas registradas en esta fecha'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 dark:bg-zinc-800/40 text-[10px] font-black uppercase tracking-wider text-slate-400 border-b border-slate-100 dark:border-zinc-800">
                <tr>
                  <th className="py-2.5 px-4">Hora</th>
                  <th className="py-2.5 px-4">N° Factura</th>
                  <th className="py-2.5 px-4">Método</th>
                  <th className="py-2.5 px-4 text-right">Total Venta</th>
                  <th className="py-2.5 px-4 text-right">Recibido</th>
                  <th className="py-2.5 px-4 text-right">Vuelto/Cambio</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800 font-bold">
                {visibleSales.map((sale) => (
                  <tr key={sale.id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/30 transition-colors">
                    <td className="py-2.5 px-4 text-slate-500 font-mono text-[11px]">{new Date(sale.created_at).toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' })}</td>
                    <td className="py-2.5 px-4 font-mono text-slate-700 dark:text-zinc-300 text-[11px]">{sale.invoice_number}</td>
                    <td className="py-2.5 px-4">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black ${sale.payment_method === 'cash' ? 'bg-green-100 text-green-800 dark:bg-green-950/60 dark:text-green-300' : 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300'}`}>
                        {sale.payment_method === 'cash' ? <><Banknote className="w-2.5 h-2.5" />Efectivo</> : <><Smartphone className="w-2.5 h-2.5" />Transf./QR</>}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-black text-slate-900 dark:text-zinc-100">Bs {Number(sale.total).toFixed(2)}</td>
                    <td className="py-2.5 px-4 text-right font-mono text-slate-500">{sale.amount_received ? `Bs ${Number(sale.amount_received).toFixed(2)}` : '—'}</td>
                    <td className="py-2.5 px-4 text-right font-mono text-amber-600 dark:text-amber-400 font-black">{Number(sale.change_given||0) > 0 ? `Bs ${Number(sale.change_given).toFixed(2)}` : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* HISTORIAL TURNOS CERRADOS */}
      {pastSessions.length > 0 && (
        <Card className="overflow-hidden rounded-2xl border border-slate-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs">
          <div className="px-5 py-3.5 border-b border-slate-100 dark:border-zinc-800">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-zinc-200 flex items-center gap-2">
              <History className="w-4 h-4 text-slate-500" />Historial de Turnos Cerrados
            </h3>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-zinc-800">
            {pastSessions.slice(0, 5).map((session) => {
              const diff = Number(session.difference || 0);
              return (
                <div key={session.id} className="p-4 flex items-center justify-between flex-wrap gap-3">
                  <div>
                    <div className="text-xs font-black text-slate-800 dark:text-zinc-200">{new Date(session.opened_at).toLocaleDateString('es-BO', { weekday: 'long', day: 'numeric', month: 'short' })}</div>
                    <div className="text-[10px] text-slate-400 font-medium mt-0.5">
                      {new Date(session.opened_at).toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' })} → {session.closed_at ? new Date(session.closed_at).toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' }) : '—'} · <strong>{session.opened_by}</strong>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-xs font-bold flex-wrap">
                    <div className="text-center">
                      <p className="text-[10px] text-slate-400 uppercase">Ventas</p>
                      <p className="font-mono font-black text-emerald-600">Bs {Number(session.total_sales).toFixed(2)}</p>
                    </div>
                    <div className="text-center">
                      <p className="text-[10px] text-slate-400 uppercase">Efectivo Contado</p>
                      <p className="font-mono font-black text-slate-800 dark:text-zinc-100">Bs {Number(session.closing_balance||0).toFixed(2)}</p>
                    </div>
                    <div className="text-center">
                      <p className="text-[10px] text-slate-400 uppercase">Diferencia</p>
                      <p className={`font-mono font-black ${diff === 0 ? 'text-emerald-600' : diff > 0 ? 'text-blue-600' : 'text-rose-600'}`}>
                        {diff >= 0 ? '+' : ''}Bs {diff.toFixed(2)}
                      </p>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${diff === 0 ? 'bg-emerald-100 text-emerald-800' : diff > 0 ? 'bg-blue-100 text-blue-800' : 'bg-rose-100 text-rose-800'}`}>
                      {diff === 0 ? '✓ Cuadrada' : diff > 0 ? '↑ Sobrante' : '↓ Faltante'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* MODAL: ABRIR TURNO */}
      {isOpenSessionModal && (
        <Modal isOpen={isOpenSessionModal} onClose={() => setIsOpenSessionModal(false)} className="max-w-sm p-0 overflow-hidden shadow-2xl">
          <div className="bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-4 text-white flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <PlayCircle className="w-5 h-5 text-emerald-200" />
              <div>
                <h3 className="text-sm font-black">Abrir Turno de Caja</h3>
                <p className="text-[10px] text-emerald-100/80">Ingresa el dinero físico disponible para iniciar</p>
              </div>
            </div>
            <button type="button" onClick={() => setIsOpenSessionModal(false)} className="text-white/70 hover:text-white cursor-pointer"><X className="w-4 h-4" /></button>
          </div>
          <form onSubmit={handleOpenSession} className="p-5 space-y-3 bg-white dark:bg-zinc-900">
            <div>
              <label className="block text-[10px] font-black uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1.5">
                Fondo Inicial (Bs) <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <DollarSign className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input type="number" min="0" step="0.01" required value={openingBalance} onChange={(e) => setOpeningBalance(e.target.value)} placeholder="Ej. 200.00" autoFocus
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 text-sm font-black rounded-xl border border-slate-300 dark:border-zinc-700 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 font-mono" />
              </div>
              <p className="text-[10px] text-slate-400 mt-1">Dinero en billetes y monedas para dar cambio a clientes.</p>
            </div>
            {isManager ? (
              <>
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1.5">
                    Sucursal <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={modalBranchId}
                    onChange={(e) => {
                      const bId = e.target.value;
                      setModalBranchId(bId);
                      const sellerInBranch = sellers.find((s) => s.branchId === bId && s.canAccessCash);
                      if (sellerInBranch) setModalUserId(sellerInBranch.userId);
                    }}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 text-xs font-bold rounded-xl border border-slate-300 dark:border-zinc-700 focus:outline-none focus:border-emerald-500"
                  >
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} {b.is_main ? '(Principal)' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1.5">
                    Asignar a Vendedor / Cajero <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={modalUserId}
                    onChange={(e) => setModalUserId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 text-xs font-bold rounded-xl border border-slate-300 dark:border-zinc-700 focus:outline-none focus:border-emerald-500"
                  >
                    {sellers.map((s) => (
                      <option key={s.userId} value={s.userId} disabled={!s.canAccessCash}>
                        {s.fullName} ({s.role === 'owner' ? 'Propietario' : s.role === 'admin' ? 'Admin' : 'Vendedor'})
                        {!s.canAccessCash ? ' — Caja Bloqueada' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            ) : (
              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1.5">Cajero</label>
                <input type="text" value={cashierName} readOnly className="w-full px-3 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 text-xs font-bold rounded-xl border border-slate-200 dark:border-zinc-700" />
              </div>
            )}
            <div>
              <label className="block text-[10px] font-black uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1.5">Observación (Opcional)</label>
              <input type="text" value={openingNotes} onChange={(e) => setOpeningNotes(e.target.value)} placeholder="Ej. Turno de mañana, fondo correcto"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 text-xs font-bold rounded-xl border border-slate-300 dark:border-zinc-700 focus:outline-none focus:border-emerald-500" />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-zinc-800">
              <button type="button" onClick={() => setIsOpenSessionModal(false)} className="px-3 py-1.5 text-xs font-bold border border-slate-300 dark:border-zinc-700 rounded-lg cursor-pointer">Cancelar</button>
              <button type="submit" disabled={savingOpen} className="px-4 py-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-black rounded-lg cursor-pointer disabled:opacity-50 flex items-center gap-1.5">
                <PlayCircle className="w-3.5 h-3.5" />{savingOpen ? 'Abriendo...' : 'Abrir Turno'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* MODAL: CERRAR TURNO */}
      {isCloseSessionModal && (
        <Modal isOpen={isCloseSessionModal} onClose={() => setIsCloseSessionModal(false)} className="max-w-sm p-0 overflow-hidden shadow-2xl">
          <div className="bg-gradient-to-r from-rose-600 to-rose-700 px-5 py-4 text-white flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <StopCircle className="w-5 h-5 text-rose-200" />
              <div>
                <h3 className="text-sm font-black">Cerrar Turno — Arqueo Ciego</h3>
                <p className="text-[10px] text-rose-100/80">Cuenta el efectivo físico y compara con lo esperado</p>
              </div>
            </div>
            <button type="button" onClick={() => setIsCloseSessionModal(false)} className="text-white/70 hover:text-white cursor-pointer"><X className="w-4 h-4" /></button>
          </div>
          <form onSubmit={handleCloseSession} className="p-5 space-y-3 bg-white dark:bg-zinc-900">
            {/* Resumen rápido */}
            <div className="p-3 bg-slate-50 dark:bg-zinc-800/60 rounded-xl border border-slate-200 dark:border-zinc-700 space-y-1.5 text-xs font-bold">
              {[
                ['Fondo Inicial', `Bs ${Number(activeSession?.opening_balance||0).toFixed(2)}`, 'text-slate-600'],
                ['Ventas Efectivo', `+ Bs ${metrics.totalCash.toFixed(2)}`, 'text-emerald-600'],
                ['Entradas Manuales', `+ Bs ${metrics.movIncome.toFixed(2)}`, 'text-blue-600'],
                ['Salidas / Gastos', `− Bs ${metrics.movExpense.toFixed(2)}`, 'text-rose-500'],
              ].map(([label, value, color]) => (
                <div key={label} className="flex justify-between text-slate-500 dark:text-zinc-400">
                  <span>{label}</span><span className={`font-mono ${color}`}>{value}</span>
                </div>
              ))}
              <div className="flex justify-between font-black text-slate-800 dark:text-zinc-100 pt-1 border-t border-slate-200 dark:border-zinc-700">
                <span>Efectivo Esperado</span>
                <span className="font-mono text-emerald-600">Bs {metrics.expectedCash.toFixed(2)}</span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-[10px] font-black uppercase tracking-wider text-slate-600 dark:text-zinc-400">
                  Efectivo Físico Contado (Bs) <span className="text-rose-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => setShowDenomCalc((v) => !v)}
                  className="text-[10px] font-black text-emerald-600 hover:underline cursor-pointer"
                >
                  {showDenomCalc ? 'Ocultar billetes' : '💵 Contar por billetes'}
                </button>
              </div>
              {showDenomCalc && (
                <div className="mb-2.5 p-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800/70 border border-slate-200 dark:border-zinc-700 grid grid-cols-3 gap-1.5 text-[10px]">
                  {[200, 100, 50, 20, 10, 5, 2, 1, 0.5].map((denom) => {
                    const key = String(denom);
                    return (
                      <div key={key} className="flex items-center gap-1 bg-white dark:bg-zinc-900 px-1.5 py-1 rounded-lg border border-slate-200 dark:border-zinc-700">
                        <span className="font-mono font-black text-slate-500 w-8">Bs {denom}</span>
                        <input
                          type="number"
                          min="0"
                          placeholder="0"
                          value={denomCounts[key] || ''}
                          onChange={(e) => {
                            const next = { ...denomCounts, [key]: e.target.value };
                            setDenomCounts(next);
                            const sum = [200, 100, 50, 20, 10, 5, 2, 1, 0.5].reduce(
                              (acc, d) => acc + d * (parseInt(next[String(d)] || '0', 10) || 0),
                              0
                            );
                            setClosingBalance(sum.toFixed(2));
                          }}
                          className="w-full text-right font-mono font-black bg-transparent focus:outline-none text-slate-900 dark:text-white"
                        />
                      </div>
                    );
                  })}
                </div>
              )}
              <div className="relative">
                <DollarSign className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input type="number" min="0" step="0.01" required value={closingBalance} onChange={(e) => setClosingBalance(e.target.value)} placeholder="Cuenta los billetes y monedas..." autoFocus
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 text-sm font-black rounded-xl border border-slate-300 dark:border-zinc-700 focus:outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 font-mono" />
              </div>
              {closingBalance && (() => {
                const counted = parseFloat(closingBalance);
                const diff = counted - metrics.expectedCash;
                const isExact = Math.abs(diff) < 0.01;
                return (
                  <div className={`mt-2 p-2 rounded-lg text-xs font-black flex items-center gap-2 ${isExact ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : diff > 0 ? 'bg-blue-50 text-blue-700 border border-blue-200' : 'bg-rose-50 text-rose-700 border border-rose-200'}`}>
                    {isExact ? <><Check className="w-3.5 h-3.5" />¡Caja cuadrada! Sin diferencias.</> : diff > 0 ? <><ArrowUpCircle className="w-3.5 h-3.5" />Sobrante de Bs {diff.toFixed(2)}</> : <><AlertTriangle className="w-3.5 h-3.5" />Faltante de Bs {Math.abs(diff).toFixed(2)}</>}
                  </div>
                );
              })()}
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1.5">Observación (Opcional)</label>
              <input type="text" value={closingNotes} onChange={(e) => setClosingNotes(e.target.value)} placeholder="Ej. Todo correcto, sin novedades"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 text-xs font-bold rounded-xl border border-slate-300 dark:border-zinc-700 focus:outline-none focus:border-rose-500" />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-zinc-800">
              <button type="button" onClick={() => setIsCloseSessionModal(false)} className="px-3 py-1.5 text-xs font-bold border border-slate-300 dark:border-zinc-700 rounded-lg cursor-pointer">Cancelar</button>
              <button type="submit" disabled={savingClose} className="px-4 py-1.5 bg-gradient-to-r from-rose-600 to-rose-700 text-white text-xs font-black rounded-lg cursor-pointer disabled:opacity-50 flex items-center gap-1.5">
                <StopCircle className="w-3.5 h-3.5" />{savingClose ? 'Cerrando...' : 'Confirmar Cierre'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* MODAL: MOVIMIENTO MANUAL */}
      {isMovementModal && (
        <Modal isOpen={isMovementModal} onClose={() => setIsMovementModal(false)} className="max-w-sm p-0 overflow-hidden shadow-2xl">
          <div className={`px-5 py-4 text-white flex items-center justify-between ${movementType === 'income' ? 'bg-gradient-to-r from-blue-600 to-blue-700' : 'bg-gradient-to-r from-rose-600 to-rose-700'}`}>
            <div className="flex items-center gap-2.5">
              {movementType === 'income' ? <ArrowUpCircle className="w-5 h-5 text-blue-200" /> : <ArrowDownCircle className="w-5 h-5 text-rose-200" />}
              <div>
                <h3 className="text-sm font-black">{movementType === 'income' ? 'Registrar Entrada de Efectivo' : 'Registrar Salida de Efectivo'}</h3>
                <p className="text-[10px] text-white/70">{movementType === 'income' ? 'Fondos extra, préstamos o depósitos' : 'Gastos menores, retiros o pagos'}</p>
              </div>
            </div>
            <button type="button" onClick={() => setIsMovementModal(false)} className="text-white/70 hover:text-white cursor-pointer"><X className="w-4 h-4" /></button>
          </div>
          <form onSubmit={handleSaveMovement} className="p-5 space-y-3 bg-white dark:bg-zinc-900">
            {activeSession && (
              <div className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800/70 border border-slate-200 dark:border-zinc-700 text-[11px] font-bold text-slate-600 dark:text-zinc-300 flex items-center justify-between">
                <span>Caja: <strong className="text-slate-900 dark:text-white">{activeSession.opened_by || 'Cajero'}</strong></span>
                <span className="text-[10px] text-slate-400">{getBranchName(activeSession.branch_id)}</span>
              </div>
            )}
            <div className="flex gap-2">
              {(['income', 'expense'] as const).map((t) => (
                <button key={t} type="button" onClick={() => setMovementType(t)}
                  className={`flex-1 py-2 text-xs font-black rounded-xl border-2 transition-all cursor-pointer flex items-center justify-center gap-1.5 ${movementType === t ? (t === 'income' ? 'bg-blue-600 text-white border-blue-600' : 'bg-rose-600 text-white border-rose-600') : 'border-slate-200 text-slate-500 hover:border-slate-300'}`}>
                  {t === 'income' ? <><Plus className="w-3.5 h-3.5" />Entrada</> : <><Minus className="w-3.5 h-3.5" />Salida</>}
                </button>
              ))}
            </div>
            <div>
              <label className="block text-[10px] font-black uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1.5">Monto (Bs) <span className="text-rose-500">*</span></label>
              <div className="relative">
                <DollarSign className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input type="number" min="0.01" step="0.01" required value={movementAmount} onChange={(e) => setMovementAmount(e.target.value)} placeholder="0.00" autoFocus
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 text-sm font-black rounded-xl border border-slate-300 dark:border-zinc-700 focus:outline-none font-mono" />
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-black uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1.5">Concepto / Descripción</label>
              <input type="text" value={movementDesc} onChange={(e) => setMovementDesc(e.target.value)}
                placeholder={movementType === 'income' ? 'Ej. Fondo adicional del propietario' : 'Ej. Pago de delivery, bolsas'}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 text-xs font-bold rounded-xl border border-slate-300 dark:border-zinc-700 focus:outline-none" />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-zinc-800">
              <button type="button" onClick={() => setIsMovementModal(false)} className="px-3 py-1.5 text-xs font-bold border border-slate-300 dark:border-zinc-700 rounded-lg cursor-pointer">Cancelar</button>
              <button type="submit" disabled={savingMovement} className={`px-4 py-1.5 text-white text-xs font-black rounded-lg cursor-pointer disabled:opacity-50 flex items-center gap-1.5 ${movementType === 'income' ? 'bg-blue-600 hover:bg-blue-700' : 'bg-rose-600 hover:bg-rose-700'}`}>
                <Check className="w-3.5 h-3.5" />{savingMovement ? 'Guardando...' : (movementType === 'income' ? 'Registrar Entrada' : 'Registrar Salida')}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
