import React, { useState, useEffect, useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Factory,
  FlaskConical,
  ShoppingBag,
  Plus,
  Search,
  Package,
  Trash2,
  Edit3,
  Play,
  CheckCircle2,
  AlertTriangle,
  X,
  ArrowRight,
  Clock,
  Layers,
  Sparkles,
  Building2,
  Eye,
  User,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useBusiness } from '@/contexts/BusinessContext';
import { useAuth } from '@/contexts/AuthContext';
import { formatCurrency, formatDate } from '@/utils/formatters';
import { appNotify } from '@/utils/appNotify';
import {
  isSecondaryBranchSession,
  applyBranchStockOverlay,
  upsertBranchStock,
  type BranchStockRow,
} from '@/utils/branchStock';
import {
  parseProductFormula,
  composeDescriptionWithFormula,
  stripFormulaTag,
  isRawMaterialProduct,
  saveProductionRun,
  saveProductionRunCloud,
  loadAllProductionRuns,
  type FormulaIngredient,
  type ProductFormulaData,
  type ProductionRunRecord,
} from '@/utils/production';
import { isComboProduct } from '@/utils/promotions';
import { resolveMemberPermissions } from '@/utils/memberPermissions';
import type { Product, Branch } from '@/types';

interface ProductionPageProps {
  defaultTab?: 'formulas' | 'production';
}

export const ProductionPage: React.FC<ProductionPageProps> = ({ defaultTab = 'formulas' }) => {
  const { activeBusiness, mainBranch, activeMembership, currentRole } = useBusiness();
  const { profile, user } = useAuth();
  const location = useLocation();
  const currency = activeBusiness?.currency || 'BOB';
  const isCashier = currentRole === 'cashier';
  const memberPerms = resolveMemberPermissions(activeMembership, currentRole);
  const canOperateProduction = memberPerms.canAccessProduction;
  const isSecondary = isSecondaryBranchSession(currentRole, activeMembership?.branch_id, mainBranch?.id);
  const currentBranchId = activeMembership?.branch_id || mainBranch?.id || null;

  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchMembers, setBranchMembers] = useState<
    { userId: string; fullName: string; branchId: string | null; role: string }[]
  >([]);
  const currentBranchName =
    branches.find((b) => b.id === currentBranchId)?.name ||
    mainBranch?.name ||
    'Sucursal Principal';

  const [activeTab, setActiveTab] = useState<'formulas' | 'production'>(
    canOperateProduction ? defaultTab : 'production',
  );
  const [products, setProducts] = useState<Product[]>([]);
  const [runs, setRuns] = useState<ProductionRunRecord[]>([]);
  const [branchFilter, setBranchFilter] = useState<string>('all');
  const [sellerFilter, setSellerFilter] = useState<string>('all');
  const [detailRun, setDetailRun] = useState<ProductionRunRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Modal de Fórmula / Receta
  const [formulaModalOpen, setFormulaModalOpen] = useState(false);
  const [targetProductId, setTargetProductId] = useState('');
  const [createNewFinished, setCreateNewFinished] = useState(false);
  const [newFinishedName, setNewFinishedName] = useState('');
  const [newFinishedPrice, setNewFinishedPrice] = useState('');
  const [newFinishedUnit, setNewFinishedUnit] = useState('Unidad');
  const [formulaYield, setFormulaYield] = useState('1');
  const [formulaNotes, setFormulaNotes] = useState('');
  const [ingredients, setIngredients] = useState<FormulaIngredient[]>([]);
  const [ingSearch, setIngSearch] = useState('');
  const [savingFormula, setSavingFormula] = useState(false);

  // Modal de Ejecutar Producción
  const [runModalOpen, setRunModalOpen] = useState(false);
  const [runProductId, setRunProductId] = useState('');
  const [runBatches, setRunBatches] = useState('1');
  const [runNotes, setRunNotes] = useState('');
  const [executingRun, setExecutingRun] = useState(false);

  useEffect(() => {
    if (location.pathname.includes('/production')) {
      setActiveTab('production');
    } else if (location.pathname.includes('/formulas')) {
      setActiveTab('formulas');
    } else {
      setActiveTab(defaultTab);
    }
  }, [location.pathname, defaultTab]);

  const loadData = async () => {
    if (!activeBusiness?.id) return;
    setLoading(true);
    try {
      const [{ data, error }, { data: branchesData }, { data: membersData }] = await Promise.all([
        supabase
          .from('products')
          .select('*')
          .eq('business_id', activeBusiness.id)
          .eq('is_active', true)
          .order('name', { ascending: true }),
        supabase
          .from('branches')
          .select('*')
          .eq('business_id', activeBusiness.id)
          .order('is_main', { ascending: false }),
        supabase
          .from('business_members')
          .select('user_id, role, branch_id, is_active')
          .eq('business_id', activeBusiness.id)
          .eq('is_active', true),
      ]);
      if (error) throw error;
      setBranches((branchesData || []) as Branch[]);

      const mList = membersData || [];
      const userIds = mList.map((m: any) => m.user_id).filter(Boolean);
      const profilesById: Record<string, { full_name?: string | null; email?: string | null }> = {};
      if (userIds.length > 0) {
        const { data: profData } = await supabase
          .from('profiles')
          .select('id, full_name, email')
          .in('id', userIds);
        (profData || []).forEach((p: any) => {
          profilesById[p.id] = p;
        });
      }
      setBranchMembers(
        mList.map((m: any) => {
          const prof = profilesById[m.user_id];
          return {
            userId: m.user_id,
            fullName: prof?.full_name || prof?.email || 'Vendedor',
            branchId: m.branch_id || null,
            role: m.role,
          };
        }),
      );

      let loadedProducts = (data || []) as Product[];

      if (isSecondary && currentBranchId) {
        const { data: bsData } = await supabase
          .from('branch_stocks')
          .select('*')
          .eq('business_id', activeBusiness.id)
          .eq('branch_id', currentBranchId);
        loadedProducts = applyBranchStockOverlay(
          loadedProducts,
          (bsData || []) as BranchStockRow[],
          currentBranchId,
          mainBranch?.id,
          true,
        );
      }

      setProducts(loadedProducts);
      const allRuns = await loadAllProductionRuns(activeBusiness.id);
      setRuns(allRuns);
    } catch (err) {
      console.error('Error cargando datos de producción:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeBusiness?.id, currentBranchId, isSecondary]);

  // Productos que tienen fórmula configurada
  const formulaProducts = useMemo(() => {
    return products
      .map((p) => ({
        product: p,
        formula: parseProductFormula(p.description),
      }))
      .filter((x): x is { product: Product; formula: ProductFormulaData } => x.formula !== null);
  }, [products]);

  // Solo insumos registrados en Materia Prima
  const rawMaterialOptions = useMemo(() => {
    return products
      .filter((p) => !isComboProduct(p) && isRawMaterialProduct(p))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [products]);

  // Productos terminados (excluye materia prima para no vender insumos)
  const finishedProductOptions = useMemo(() => {
    return products.filter((p) => !isComboProduct(p) && !isRawMaterialProduct(p));
  }, [products]);

  const filteredFormulas = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return formulaProducts;
    return formulaProducts.filter(
      ({ product, formula }) =>
        product.name.toLowerCase().includes(q) ||
        formula.ingredients.some((i) => i.name.toLowerCase().includes(q)),
    );
  }, [formulaProducts, search]);

  // Vendedores pertenecientes a la sucursal seleccionada en el filtro
  const availableSellersForFilter = useMemo(() => {
    if (branchFilter === 'all') return branchMembers;
    return branchMembers.filter((m) => {
      const effectiveBranchId = m.branchId || mainBranch?.id || null;
      return effectiveBranchId === branchFilter;
    });
  }, [branchMembers, branchFilter, mainBranch?.id]);

  const filteredRuns = useMemo(() => {
    const q = search.trim().toLowerCase();
    return runs.filter((r) => {
      if (isSecondary && currentBranchId && r.branch_id && r.branch_id !== currentBranchId) {
        return false;
      }
      if (!isCashier && branchFilter !== 'all') {
        if ((r.branch_id || mainBranch?.id || '') !== branchFilter) return false;
      }
      if (!isCashier && sellerFilter !== 'all') {
        const selectedSeller = branchMembers.find((m) => m.userId === sellerFilter);
        const matchesId = r.created_by_id && r.created_by_id === sellerFilter;
        const matchesName =
          selectedSeller &&
          (r.created_by_name || '').toLowerCase() === selectedSeller.fullName.toLowerCase();
        if (!matchesId && !matchesName) return false;
      }
      if (!q) return true;
      return (
        r.product_name.toLowerCase().includes(q) ||
        r.batch_code.toLowerCase().includes(q) ||
        (r.branch_name || '').toLowerCase().includes(q) ||
        (r.created_by_name || '').toLowerCase().includes(q) ||
        r.ingredients_used.some((i) => i.name.toLowerCase().includes(q))
      );
    });
  }, [
    runs,
    search,
    isSecondary,
    currentBranchId,
    isCashier,
    branchFilter,
    sellerFilter,
    branchMembers,
    mainBranch?.id,
  ]);

  // KPIs
  const totalUnitsProduced = useMemo(
    () => runs.reduce((acc, r) => acc + (Number(r.units_produced) || 0), 0),
    [runs],
  );

  const lowStockIngredientsCount = useMemo(() => {
    const usedIds = new Set<string>();
    formulaProducts.forEach(({ formula }) => {
      formula.ingredients.forEach((i) => usedIds.add(i.id));
    });
    return products.filter((p) => usedIds.has(p.id) && p.stock <= (p.min_stock || 0)).length;
  }, [formulaProducts, products]);

  // Costo calculado de la fórmula en edición
  const draftFormulaCost = useMemo(() => {
    return ingredients.reduce((sum, ing) => {
      const prod = products.find((p) => p.id === ing.id);
      const unitCost = Number(prod?.cost_price || 0);
      return sum + unitCost * ing.qty;
    }, 0);
  }, [ingredients, products]);

  const openNewFormulaModal = () => {
    setCreateNewFinished(false);
    setTargetProductId('');
    setNewFinishedName('');
    setNewFinishedPrice('');
    setNewFinishedUnit('Unidad');
    setFormulaYield('1');
    setFormulaNotes('');
    setIngredients([]);
    setIngSearch('');
    setFormulaModalOpen(true);
  };

  const openEditFormulaModal = (product: Product, formula: ProductFormulaData) => {
    setCreateNewFinished(false);
    setTargetProductId(product.id);
    setNewFinishedName('');
    setNewFinishedPrice('');
    setNewFinishedUnit(product.unit || 'Unidad');
    setFormulaYield(String(formula.yieldQty));
    setFormulaNotes(formula.notes || '');
    setIngredients(formula.ingredients.map((i) => ({ ...i })));
    setIngSearch('');
    setFormulaModalOpen(true);
  };

  const addIngredientToDraft = (p: Product) => {
    if (!createNewFinished && p.id === targetProductId) {
      appNotify('No puedes agregar el mismo producto terminado como su propio insumo.', 'error');
      return;
    }
    setIngredients((prev) => {
      const existing = prev.find((x) => x.id === p.id);
      if (existing) {
        return prev.map((x) => (x.id === p.id ? { ...x, qty: Number((x.qty + 1).toFixed(4)) } : x));
      }
      return [...prev, { id: p.id, name: p.name, qty: 1, unit: p.unit || 'UND' }];
    });
  };

  const handleSaveFormula = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBusiness?.id) return;
    if (ingredients.length === 0) {
      appNotify('Agrega al menos 1 insumo o materia prima a la fórmula.', 'error');
      return;
    }
    const yieldNum = Math.max(0.01, Number(formulaYield) || 1);
    const formulaObj: ProductFormulaData = {
      yieldQty: yieldNum,
      ingredients,
      notes: formulaNotes.trim() || undefined,
    };

    setSavingFormula(true);
    try {
      const estimatedUnitCost = Number((draftFormulaCost / yieldNum).toFixed(2));

      if (createNewFinished) {
        if (!newFinishedName.trim()) {
          appNotify('Escribe el nombre del producto terminado.', 'error');
          setSavingFormula(false);
          return;
        }
        const salePrice = Math.max(0, Number(newFinishedPrice) || 0);
        const { error } = await supabase.from('products').insert({
          business_id: activeBusiness.id,
          name: newFinishedName.trim(),
          description: composeDescriptionWithFormula('', formulaObj),
          unit: newFinishedUnit.trim() || 'Unidad',
          sku: `PROD-${Math.floor(1000 + Math.random() * 9000)}`,
          cost_price: estimatedUnitCost,
          sale_price: salePrice,
          stock: 0,
          min_stock: 1,
          is_active: true,
        });
        if (error) throw error;
      } else {
        const target = products.find((p) => p.id === targetProductId);
        if (!target) {
          appNotify('Selecciona el producto terminado.', 'error');
          setSavingFormula(false);
          return;
        }
        const nextDesc = composeDescriptionWithFormula(target.description, formulaObj);
        const { error } = await supabase
          .from('products')
          .update({
            description: nextDesc,
            cost_price: estimatedUnitCost > 0 ? estimatedUnitCost : target.cost_price,
          })
          .eq('id', target.id);
        if (error) throw error;
      }

      appNotify('Fórmula guardada correctamente', 'success');
      setFormulaModalOpen(false);
      await loadData();
    } catch (err: any) {
      appNotify(err?.message || 'No se pudo guardar la fórmula', 'error');
    } finally {
      setSavingFormula(false);
    }
  };

  const handleDeleteFormula = async (product: Product) => {
    try {
      const nextDesc = stripFormulaTag(product.description);
      const { error } = await supabase
        .from('products')
        .update({ description: nextDesc || null })
        .eq('id', product.id);
      if (error) throw error;
      appNotify(`Fórmula eliminada de "${product.name}"`, 'success');
      await loadData();
    } catch (err: any) {
      appNotify(err?.message || 'No se pudo eliminar la fórmula', 'error');
    }
  };

  const openRunProductionModal = (productId?: string) => {
    setRunProductId(productId || formulaProducts[0]?.product.id || '');
    setRunBatches('1');
    setRunNotes('');
    setRunModalOpen(true);
  };

  const selectedRunEntry = useMemo(
    () => formulaProducts.find((f) => f.product.id === runProductId) || null,
    [formulaProducts, runProductId],
  );

  const runPreview = useMemo(() => {
    if (!selectedRunEntry) return null;
    const batches = Math.max(0.01, Number(runBatches) || 1);
    const unitsProduced = Number((selectedRunEntry.formula.yieldQty * batches).toFixed(2));
    const requiredIngredients = selectedRunEntry.formula.ingredients.map((ing) => {
      const prod = products.find((p) => p.id === ing.id);
      const needed = Number((ing.qty * batches).toFixed(4));
      const available = Number(prod?.stock ?? 0);
      const unitCost = Number(prod?.cost_price ?? 0);
      return {
        ...ing,
        needed,
        available,
        shortage: available < needed,
        lineCost: unitCost * needed,
      };
    });
    const totalCost = requiredIngredients.reduce((sum, x) => sum + x.lineCost, 0);
    return {
      batches,
      unitsProduced,
      requiredIngredients,
      totalCost: Number(totalCost.toFixed(2)),
      unitCost: unitsProduced > 0 ? Number((totalCost / unitsProduced).toFixed(2)) : 0,
      hasShortage: requiredIngredients.some((x) => x.shortage),
    };
  }, [selectedRunEntry, runBatches, products]);

  const handleExecuteProduction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBusiness?.id || !selectedRunEntry || !runPreview) return;

    setExecutingRun(true);
    try {
      // 1. Descontar stock de cada materia prima / insumo en la sucursal correspondiente
      for (const req of runPreview.requiredIngredients) {
        const currentProd = products.find((p) => p.id === req.id);
        if (!currentProd) continue;
        const nextStock = Math.max(0, Number((currentProd.stock - req.needed).toFixed(4)));
        if (isSecondary && currentBranchId) {
          await upsertBranchStock({
            businessId: activeBusiness.id,
            branchId: currentBranchId,
            productId: currentProd.id,
            stock: nextStock,
            minStock: currentProd.min_stock,
          });
        } else {
          const { error: decErr } = await supabase
            .from('products')
            .update({ stock: nextStock })
            .eq('id', currentProd.id);
          if (decErr) throw decErr;
        }
      }

      // 2. Sumar stock al producto terminado en la sucursal correspondiente
      const finished = selectedRunEntry.product;
      const nextFinishedStock = Number((finished.stock + runPreview.unitsProduced).toFixed(2));
      if (isSecondary && currentBranchId) {
        await upsertBranchStock({
          businessId: activeBusiness.id,
          branchId: currentBranchId,
          productId: finished.id,
          stock: nextFinishedStock,
          minStock: finished.min_stock,
        });
      } else {
        const { error: incErr } = await supabase
          .from('products')
          .update({
            stock: nextFinishedStock,
            ...(runPreview.unitCost > 0 ? { cost_price: runPreview.unitCost } : {}),
          })
          .eq('id', finished.id);
        if (incErr) throw incErr;
      }

      // 3. Registrar orden de producción en historial local y en la nube (audit_logs) por sucursal
      const batchCode = `PROD-${Math.floor(1000 + Math.random() * 9000)}`;
      const record: ProductionRunRecord = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        business_id: activeBusiness.id,
        batch_code: batchCode,
        branch_id: currentBranchId,
        branch_name: currentBranchName,
        product_id: finished.id,
        product_name: finished.name,
        batches_count: runPreview.batches,
        units_produced: runPreview.unitsProduced,
        total_cost: runPreview.totalCost,
        unit_cost: runPreview.unitCost,
        ingredients_used: runPreview.requiredIngredients.map((r) => ({
          id: r.id,
          name: r.name,
          qty: r.needed,
          unit: r.unit,
        })),
        notes: runNotes.trim() || undefined,
        created_by_id: user?.id || null,
        created_by_name: profile?.full_name || user?.email || 'Usuario',
        created_at: new Date().toISOString(),
      };
      const updatedRuns = saveProductionRun(activeBusiness.id, record);
      setRuns(updatedRuns);
      await saveProductionRunCloud(record, user?.id);

      appNotify(
        `Producción ${batchCode} completada: +${runPreview.unitsProduced} ${finished.name}`,
        'success',
      );
      setRunModalOpen(false);
      await loadData();
    } catch (err: any) {
      appNotify(err?.message || 'Error al registrar la producción', 'error');
    } finally {
      setExecutingRun(false);
    }
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-[#181615] p-5 rounded-3xl border border-slate-200 dark:border-zinc-800 shadow-2xs">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center shadow-lg shadow-amber-500/25 shrink-0">
            <Factory className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
                Producción y Fórmulas
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                Compras → Fórmulas → Producción
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                <Building2 className="w-3 h-3" />
                {currentBranchName}{isSecondary ? ' (Stock propio)' : ''}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
              Crea recetas con tus insumos y transforma materia prima en productos terminados descontando stock automáticamente.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isCashier && (
            <Link
              to="/app/purchases"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 text-xs font-black transition-all"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-emerald-600" />
              Ir a Compras (Insumos)
            </Link>
          )}
          {canOperateProduction && (
            <button
              type="button"
              onClick={openNewFormulaModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-xs font-black shadow-md transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Nueva Fórmula
            </button>
          )}
          <button
            type="button"
            onClick={() => openRunProductionModal()}
            disabled={formulaProducts.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 disabled:opacity-40 text-white text-xs font-black shadow-md transition-all cursor-pointer"
          >
            <Play className="w-4 h-4" />
            Producir Lote
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-700 text-white shadow-md">
          <p className="text-[11px] font-black uppercase opacity-80">Fórmulas Activas</p>
          <p className="text-2xl font-black mt-1">{formulaProducts.length}</p>
          <p className="text-[11px] opacity-80 mt-0.5">Recetas listas para producir</p>
        </div>
        <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-md">
          <p className="text-[11px] font-black uppercase opacity-80">Lotes Producidos</p>
          <p className="text-2xl font-black mt-1">{runs.length}</p>
          <p className="text-[11px] opacity-80 mt-0.5">Órdenes registradas</p>
        </div>
        <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md">
          <p className="text-[11px] font-black uppercase opacity-80">Unidades Fabricadas</p>
          <p className="text-2xl font-black mt-1">{totalUnitsProduced}</p>
          <p className="text-[11px] opacity-80 mt-0.5">Total sumado al stock</p>
        </div>
        <div className="p-4 rounded-2xl bg-gradient-to-br from-rose-500 to-pink-600 text-white shadow-md">
          <p className="text-[11px] font-black uppercase opacity-80">Insumos Stock Bajo</p>
          <p className="text-2xl font-black mt-1">{lowStockIngredientsCount}</p>
          <p className="text-[11px] opacity-80 mt-0.5">Ingredientes por reponer</p>
        </div>
      </div>

      {/* Tabs y Buscador */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-[#181615] p-3.5 rounded-2xl border border-slate-200 dark:border-zinc-800">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('formulas')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
              activeTab === 'formulas'
                ? 'bg-violet-600 text-white shadow-sm'
                : 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300'
            }`}
          >
            <FlaskConical className="w-3.5 h-3.5" />
            Fórmulas / Recetas ({formulaProducts.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('production')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
              activeTab === 'production'
                ? 'bg-amber-500 text-white shadow-sm'
                : 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300'
            }`}
          >
            <Factory className="w-3.5 h-3.5" />
            Historial de Producción ({runs.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isCashier && activeTab === 'production' && (
            <>
              <select
                value={branchFilter}
                onChange={(e) => {
                  setBranchFilter(e.target.value);
                  setSellerFilter('all');
                }}
                className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
              >
                <option value="all">Todas las sucursales</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>

              <select
                value={sellerFilter}
                onChange={(e) => setSellerFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
              >
                <option value="all">Todos los vendedores</option>
                {availableSellersForFilter.map((s) => (
                  <option key={s.userId} value={s.userId}>
                    {s.fullName}
                  </option>
                ))}
              </select>
            </>
          )}
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                activeTab === 'formulas'
                  ? 'Buscar fórmula o ingrediente...'
                  : 'Buscar lote, producto o sucursal...'
              }
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-violet-500"
            />
          </div>
        </div>
      </div>

      {/* Contenido de Pestañas */}
      {loading ? (
        <div className="p-12 text-center text-xs font-bold text-slate-400">
          Cargando inventario y fórmulas...
        </div>
      ) : activeTab === 'formulas' ? (
        filteredFormulas.length === 0 ? (
          <div className="bg-white dark:bg-[#181615] border border-dashed border-slate-300 dark:border-zinc-700 rounded-3xl p-10 text-center">
            <FlaskConical className="w-10 h-10 text-violet-500 mx-auto mb-3 opacity-80" />
            <h3 className="text-sm font-black text-slate-900 dark:text-white">
              Aún no tienes fórmulas registradas
            </h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400 max-w-md mx-auto mt-1">
              Crea una fórmula indicando qué insumos lleva cada producto terminado (por ejemplo: 1 Pan + 1 Jamón + 1 Queso = 1 Sándwich) para descontar materia prima al producir.
            </p>
            <button
              type="button"
              onClick={openNewFormulaModal}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-black cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Crear primera fórmula
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredFormulas.map(({ product, formula }) => {
              const batchCost = formula.ingredients.reduce((sum, ing) => {
                const p = products.find((x) => x.id === ing.id);
                return sum + Number(p?.cost_price || 0) * ing.qty;
              }, 0);
              const unitCost = formula.yieldQty > 0 ? batchCost / formula.yieldQty : batchCost;

              return (
                <div
                  key={product.id}
                  className="bg-white dark:bg-[#181615] rounded-2xl border border-slate-200 dark:border-zinc-800 p-4 flex flex-col justify-between gap-3 shadow-2xs"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300">
                          <Layers className="w-3 h-3" />
                          Rinde {formula.yieldQty} {product.unit || 'unid.'}
                        </span>
                        <h3 className="text-sm font-black text-slate-900 dark:text-white mt-1 truncate">
                          {product.name}
                        </h3>
                        <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">
                          Stock actual: <span className="text-emerald-600">{product.stock}</span> · Venta: {formatCurrency(product.sale_price, currency)}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-[10px] font-bold text-slate-400 uppercase">Costo/u est.</p>
                        <p className="text-xs font-black text-slate-900 dark:text-white">
                          {formatCurrency(unitCost, currency)}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-1.5 bg-slate-50 dark:bg-zinc-900/60 p-2.5 rounded-xl border border-slate-100 dark:border-zinc-800">
                      <p className="text-[10px] font-black uppercase text-slate-400">
                        Insumos requeridos ({formula.ingredients.length})
                      </p>
                      {formula.ingredients.map((ing) => {
                        const p = products.find((x) => x.id === ing.id);
                        const stockOk = (p?.stock ?? 0) >= ing.qty;
                        return (
                          <div
                            key={ing.id}
                            className="flex items-center justify-between text-xs font-bold gap-2"
                          >
                            <span className="text-slate-700 dark:text-zinc-200 truncate">
                              • {ing.qty} {ing.unit || p?.unit || ''} {ing.name}
                            </span>
                            <span
                              className={`text-[10px] font-black shrink-0 ${
                                stockOk ? 'text-emerald-600' : 'text-rose-500'
                              }`}
                            >
                              Disp: {p?.stock ?? 0}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-zinc-800">
                    <button
                      type="button"
                      onClick={() => openRunProductionModal(product.id)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-white text-xs font-black transition-all cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      Producir
                    </button>
                    {!isCashier && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditFormulaModal(product, formula)}
                          className="p-2 rounded-xl bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 cursor-pointer"
                          title="Editar fórmula"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteFormula(product)}
                          className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 text-rose-600 cursor-pointer"
                          title="Eliminar fórmula"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : filteredRuns.length === 0 ? (
        <div className="bg-white dark:bg-[#181615] border border-dashed border-slate-300 dark:border-zinc-700 rounded-3xl p-10 text-center">
          <Factory className="w-10 h-10 text-amber-500 mx-auto mb-3 opacity-80" />
          <h3 className="text-sm font-black text-slate-900 dark:text-white">
            Sin órdenes de producción todavía
          </h3>
          <p className="text-xs text-slate-500 dark:text-zinc-400 max-w-md mx-auto mt-1">
            Cuando ejecutes una producción desde una fórmula, aquí verás el lote producido, el costo y los insumos descontados.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredRuns.map((run) => (
            <div
              key={run.id}
              className="bg-white dark:bg-[#181615] rounded-2xl border border-slate-200 dark:border-zinc-800 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-lg bg-slate-900 dark:bg-zinc-800 text-white text-[11px] font-black">
                    {run.batch_code}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-[11px] font-black">
                    <Building2 className="w-3 h-3" />
                    {run.branch_name || 'Sucursal Principal'}
                  </span>
                  <span className="text-sm font-black text-slate-900 dark:text-white">
                    +{run.units_produced} {run.product_name}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {run.batches_count} {run.batches_count === 1 ? 'lote' : 'lotes'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  Insumos descontados:{' '}
                  {run.ingredients_used
                    .map((i) => `${i.qty} ${i.unit || ''} ${i.name}`)
                    .join(' · ')}
                </p>
                <p className="text-[11px] text-slate-400 flex items-center gap-2">
                  <Clock className="w-3 h-3" />
                  {formatDate(run.created_at)} · Por: {run.created_by_name || 'Usuario'}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <div className="text-left md:text-right">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Costo del lote</p>
                  <p className="text-sm font-black text-slate-900 dark:text-white">
                    {formatCurrency(run.total_cost, currency)}
                  </p>
                  <p className="text-[11px] font-bold text-slate-500">
                    {formatCurrency(run.unit_cost, currency)} / unid.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailRun(run)}
                  className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-zinc-800 hover:bg-amber-50 dark:hover:bg-amber-950/40 text-slate-600 hover:text-amber-600 dark:text-zinc-300 flex items-center justify-center transition-all cursor-pointer"
                  title="Ver detalles de producción"
                >
                  <Eye className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal: Detalles de Orden de Producción (Ojito) */}
      {detailRun && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#181615] w-full max-w-lg rounded-3xl border border-slate-200 dark:border-zinc-800 shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950/40 text-amber-600 flex items-center justify-center">
                  <Eye className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase text-amber-600">
                    Detalle de Producción · {detailRun.batch_code}
                  </p>
                  <h2 className="text-base font-black text-slate-900 dark:text-white">
                    +{detailRun.units_produced} {detailRun.product_name}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDetailRun(null)}
                className="p-2 rounded-xl bg-slate-100 dark:bg-zinc-800 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-900/60 border border-slate-100 dark:border-zinc-800">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Sucursal</p>
                  <p className="font-black text-slate-900 dark:text-white mt-0.5 flex items-center gap-1">
                    <Building2 className="w-3.5 h-3.5 text-indigo-500" />
                    {detailRun.branch_name || 'Sucursal Principal'}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-900/60 border border-slate-100 dark:border-zinc-800">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Vendedor / Responsable</p>
                  <p className="font-black text-slate-900 dark:text-white mt-0.5 flex items-center gap-1">
                    <User className="w-3.5 h-3.5 text-emerald-500" />
                    {detailRun.created_by_name || 'Usuario'}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-900/60 border border-slate-100 dark:border-zinc-800">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Fecha y Hora</p>
                  <p className="font-black text-slate-900 dark:text-white mt-0.5">
                    {formatDate(detailRun.created_at)}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-900/60 border border-slate-100 dark:border-zinc-800">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Costo Total / Unit.</p>
                  <p className="font-black text-slate-900 dark:text-white mt-0.5">
                    {formatCurrency(detailRun.total_cost, currency)} ({formatCurrency(detailRun.unit_cost, currency)}/u)
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-[10px] font-black uppercase text-slate-400">
                  Insumos descontados ({detailRun.ingredients_used.length})
                </p>
                <div className="space-y-1.5 max-h-52 overflow-y-auto">
                  {detailRun.ingredients_used.map((ing, idx) => {
                    const matched = products.find((p) => p.id === ing.id);
                    return (
                      <div
                        key={`${ing.id}-${idx}`}
                        className="flex items-center justify-between gap-2.5 p-2.5 rounded-xl bg-slate-50 dark:bg-zinc-900/60 border border-slate-100 dark:border-zinc-800"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 overflow-hidden flex items-center justify-center shrink-0">
                            {matched?.image_url ? (
                              <img
                                src={matched.image_url}
                                alt={ing.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <Package className="w-4 h-4 text-slate-400" />
                            )}
                          </div>
                          <span className="text-xs font-black text-slate-900 dark:text-white truncate">
                            {ing.name}
                          </span>
                        </div>
                        <span className="text-xs font-black text-rose-600 shrink-0">
                          -{ing.qty} {ing.unit || matched?.unit || 'u'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {detailRun.notes && (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200">
                  <span className="font-black">Nota:</span> {detailRun.notes}
                </div>
              )}

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => setDetailRun(null)}
                  className="px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-black cursor-pointer"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Crear / Editar Fórmula */}
      {formulaModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#181615] w-full max-w-2xl rounded-3xl border border-slate-200 dark:border-zinc-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-5 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-black uppercase text-violet-600 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  Fórmula / Receta de Producción
                </p>
                <h2 className="text-lg font-black text-slate-900 dark:text-white">
                  Configurar Producto Terminado e Insumos
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setFormulaModalOpen(false)}
                className="p-2 rounded-xl bg-slate-100 dark:bg-zinc-800 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveFormula} className="p-5 overflow-y-auto space-y-4">
              {/* Producto terminado */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-black text-slate-700 dark:text-zinc-200">
                    1. Producto Terminado (lo que se produce y vende)
                  </label>
                  <button
                    type="button"
                    onClick={() => setCreateNewFinished((v) => !v)}
                    className="text-[11px] font-black text-violet-600 hover:underline cursor-pointer"
                  >
                    {createNewFinished ? 'Elegir producto existente' : '+ Crear producto nuevo'}
                  </button>
                </div>

                {createNewFinished ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={newFinishedName}
                      onChange={(e) => setNewFinishedName(e.target.value)}
                      placeholder="Nombre (ej. Sándwich Jamón y Queso)"
                      className="sm:col-span-2 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-bold text-slate-900 dark:text-white"
                      required
                    />
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={newFinishedPrice}
                      onChange={(e) => setNewFinishedPrice(e.target.value)}
                      placeholder={`Precio venta (${currency})`}
                      className="px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-bold text-slate-900 dark:text-white"
                    />
                  </div>
                ) : (
                  <select
                    value={targetProductId}
                    onChange={(e) => setTargetProductId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-bold text-slate-900 dark:text-white"
                    required
                  >
                    <option value="">Seleccionar producto del inventario...</option>
                    {finishedProductOptions.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} (Stock: {p.stock} · {formatCurrency(p.sale_price, currency)})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Rendimiento por lote */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-black text-slate-700 dark:text-zinc-200 mb-1">
                    2. Rendimiento de la fórmula (unidades por lote)
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0.01"
                    value={formulaYield}
                    onChange={(e) => setFormulaYield(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-bold text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-black text-slate-700 dark:text-zinc-200 mb-1">
                    Costo estimado de insumos
                  </label>
                  <div className="px-3 py-2.5 rounded-xl bg-violet-50 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-800 text-xs font-black text-violet-800 dark:text-violet-200">
                    {formatCurrency(draftFormulaCost, currency)} por lote ({formatCurrency(draftFormulaCost / Math.max(0.01, Number(formulaYield) || 1), currency)} / u)
                  </div>
                </div>
              </div>

              {/* Buscador de insumos */}
              <div className="space-y-2">
                <label className="block text-xs font-black text-slate-700 dark:text-zinc-200">
                  3. Agregar Materias Primas / Insumos ({ingredients.length})
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={ingSearch}
                    onChange={(e) => setIngSearch(e.target.value)}
                    placeholder="Buscar insumo en tu inventario (ej. pan, jamón, harina)..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-bold text-slate-900 dark:text-white"
                  />
                </div>

                <div className="max-h-40 overflow-y-auto rounded-xl border border-slate-200 dark:border-zinc-700 divide-y divide-slate-100 dark:divide-zinc-800">
                  {rawMaterialOptions.length === 0 ? (
                    <div className="p-4 text-center space-y-2">
                      <p className="text-xs font-bold text-slate-500 dark:text-zinc-400">
                        Aún no tienes insumos registrados en <strong>Materia Prima</strong>.
                      </p>
                      <Link
                        to="/app/raw-materials"
                        onClick={() => setFormulaModalOpen(false)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-black"
                      >
                        Ir a Materia Prima para registrar insumos
                      </Link>
                    </div>
                  ) : (
                    rawMaterialOptions
                      .filter(
                        (p) =>
                          p.id !== targetProductId &&
                          p.name.toLowerCase().includes(ingSearch.trim().toLowerCase()),
                      )
                      .slice(0, 20)
                      .map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => addIngredientToDraft(p)}
                          className="w-full px-3 py-2 flex items-center justify-between text-left hover:bg-violet-50 dark:hover:bg-violet-950/30 transition-colors cursor-pointer"
                        >
                          <span className="text-xs font-bold text-slate-800 dark:text-zinc-200 truncate flex items-center gap-1.5">
                            <span className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 text-[9px] font-black uppercase shrink-0">
                              Materia Prima
                            </span>
                            <span className="truncate">{p.name}</span>
                          </span>
                          <span className="text-[11px] font-black text-violet-600 shrink-0">
                            + Agregar (Stock: {p.stock} {p.unit || ''})
                          </span>
                        </button>
                      ))
                  )}
                </div>

                {ingredients.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {ingredients.map((ing) => (
                      <div
                        key={ing.id}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800/80 border border-slate-200 dark:border-zinc-700"
                      >
                        <span className="text-xs font-black text-slate-800 dark:text-white truncate flex-1">
                          {ing.name}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <input
                            type="number"
                            step="any"
                            min="0.001"
                            value={ing.qty}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setIngredients((prev) =>
                                prev.map((x) =>
                                  x.id === ing.id ? { ...x, qty: val > 0 ? val : 0.01 } : x,
                                ),
                              );
                            }}
                            className="w-20 px-2 py-1 rounded-lg bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 text-xs font-black text-center text-slate-900 dark:text-white"
                          />
                          <span className="text-[11px] font-bold text-slate-400">
                            {ing.unit || 'u'}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setIngredients((prev) => prev.filter((x) => x.id !== ing.id))
                            }
                            className="p-1 text-rose-500 hover:bg-rose-100 dark:hover:bg-rose-900/30 rounded-lg cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setFormulaModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 text-xs font-black text-slate-700 dark:text-zinc-300 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingFormula}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-xs font-black shadow-md disabled:opacity-50 cursor-pointer"
                >
                  {savingFormula ? 'Guardando...' : 'Guardar Fórmula'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Ejecutar Producción */}
      {runModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#181615] w-full max-w-lg rounded-3xl border border-slate-200 dark:border-zinc-800 shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-black uppercase text-amber-600">
                  Orden de Producción
                </p>
                <h2 className="text-lg font-black text-slate-900 dark:text-white">
                  Transformar Insumos en Producto
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setRunModalOpen(false)}
                className="p-2 rounded-xl bg-slate-100 dark:bg-zinc-800 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleExecuteProduction} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-black text-slate-700 dark:text-zinc-200 mb-1">
                  Fórmula a producir
                </label>
                <select
                  value={runProductId}
                  onChange={(e) => setRunProductId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-bold text-slate-900 dark:text-white"
                  required
                >
                  {formulaProducts.map(({ product, formula }) => (
                    <option key={product.id} value={product.id}>
                      {product.name} (Rinde {formula.yieldQty} {product.unit || 'u'} / lote)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-black text-slate-700 dark:text-zinc-200 mb-1">
                  Cantidad de lotes a producir
                </label>
                <input
                  type="number"
                  step="any"
                  min="0.01"
                  value={runBatches}
                  onChange={(e) => setRunBatches(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-bold text-slate-900 dark:text-white"
                  required
                />
              </div>

              {runPreview && selectedRunEntry && (
                <div className="space-y-2.5 p-3.5 rounded-2xl bg-slate-50 dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800">
                  <div className="flex items-center justify-between text-xs font-black">
                    <span className="text-emerald-600 flex items-center gap-1">
                      <Package className="w-4 h-4" />
                      Sumará +{runPreview.unitsProduced} {selectedRunEntry.product.name}
                    </span>
                    <span className="text-slate-900 dark:text-white">
                      Costo: {formatCurrency(runPreview.totalCost, currency)}
                    </span>
                  </div>

                  <div className="space-y-1 pt-1 border-t border-slate-200 dark:border-zinc-800">
                    <p className="text-[10px] font-black uppercase text-slate-400">
                      Se descontará del inventario:
                    </p>
                    {runPreview.requiredIngredients.map((req) => (
                      <div
                        key={req.id}
                        className="flex items-center justify-between text-xs font-bold"
                      >
                        <span className="text-slate-700 dark:text-zinc-200">
                          -{req.needed} {req.unit || ''} {req.name}
                        </span>
                        <span
                          className={
                            req.shortage ? 'text-rose-500 font-black' : 'text-emerald-600'
                          }
                        >
                          Stock: {req.available}
                        </span>
                      </div>
                    ))}
                  </div>

                  {runPreview.hasShortage && (
                    <div className="flex items-center gap-2 p-2 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-[11px] font-bold text-amber-800 dark:text-amber-300">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      Algunos insumos tienen stock menor al requerido (se ajustarán a 0 al confirmar).
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block text-xs font-black text-slate-700 dark:text-zinc-200 mb-1">
                  Nota opcional
                </label>
                <input
                  type="text"
                  value={runNotes}
                  onChange={(e) => setRunNotes(e.target.value)}
                  placeholder="Ej. Lote de la mañana, turno 1..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-bold text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRunModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 text-xs font-black text-slate-700 dark:text-zinc-300 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={executingRun || !runPreview}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 text-white text-xs font-black shadow-md disabled:opacity-50 cursor-pointer"
                >
                  {executingRun ? 'Procesando...' : 'Confirmar Producción'}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
