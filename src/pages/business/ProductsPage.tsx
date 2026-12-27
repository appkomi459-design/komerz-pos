import React, { useState, useEffect, useRef } from 'react';
import { UnitSelector } from '@/components/products/UnitSelector';
import { createPortal } from 'react-dom';
import {
  Package,
  Plus,
  Search,
  Filter,
  AlertTriangle,
  CheckCircle2,
  Trash2,
  Tag,
  Barcode,
  DollarSign,
  Upload,
  Image as ImageIcon,
  Dices,
  Layers,
  ArrowRight,
  TrendingDown,
  Printer,
  Edit3,
  Boxes,
  TrendingUp,
  Camera,
  Clock,
  Calendar,
  X,
  Eye,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { recordTrashItem } from '@/utils/trash';
import { useBusiness } from '@/contexts/BusinessContext';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { formatCurrency } from '@/utils/formatters';
import type { Product, Category } from '@/types';
import { QRCodeSVG } from 'qrcode.react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useBarcodeScanner } from '@/hooks/useBarcodeScanner';
import { BarcodeCameraModal } from '@/components/common/BarcodeCameraModal';
import { ScanResultCard, type ScanResultData } from '@/components/common/ScanResultCard';
import { lookupBarcodeOnline } from '@/utils/barcodeLookup';
import { getPlanLimits } from '@/utils/planLimits';
import { PlanLimitModal } from '@/components/subscription/PlanLimitModal';
import { appNotify } from '@/utils/appNotify';
import { getBusinessUnitConfig, getSpecializedModulesForBusiness } from '@/utils/businessUnits';
import { isRawMaterialProduct, markAsRawMaterialDescription } from '@/utils/production';
import { ClothingVariantsSelector } from '@/components/products/ClothingVariantsSelector';
import { ComboDetailsList } from '@/components/products/ComboDetailsList';
import {
  composeProductVariantsDescription,
  parseProductVariants,
} from '@/utils/clothingVariants';
import {
  isSecondaryBranchSession,
  applyBranchStockOverlay,
  upsertBranchStock,
  type BranchStockRow,
} from '@/utils/branchStock';
import { seedDefaultProductsForBusiness } from '@/utils/defaultCatalogSeed';

export const ProductsPage: React.FC = () => {
  const { activeBusiness, settings, currentRole, subscription, mainBranch, activeMembership } = useBusiness();
  const planLimits = getPlanLimits(subscription);
  const [limitModalOpen, setLimitModalOpen] = useState(false);
  const { t } = useLanguage();
  const isCashier = currentRole === 'cashier';
  const activeBranchId = activeMembership?.branch_id || mainBranch?.id || null;
  const isSecondaryBranch = isSecondaryBranchSession(currentRole, activeMembership?.branch_id, mainBranch?.id);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const unitConfig = React.useMemo(
    () => getBusinessUnitConfig(activeBusiness?.business_type),
    [activeBusiness?.business_type]
  );

  // Modal create product state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [unit, setUnit] = useState(() => getBusinessUnitConfig(activeBusiness?.business_type).defaultUnit);
  const [productVariants, setProductVariants] = useState<Record<string, string[]>>({});
  const [clothingModel, setClothingModel] = useState('');
  const [m2PerBox, setM2PerBox] = useState('');
  const [activeIngredient, setActiveIngredient] = useState('');
  const [batchNumber, setBatchNumber] = useState('');
  const [wholesaleMinQty, setWholesaleMinQty] = useState('');
  const [wholesalePrice, setWholesalePrice] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [sku, setSku] = useState('PROD-3400');
  const [barcode, setBarcode] = useState('');
  const [costPrice, setCostPrice] = useState('');
  const [salePrice, setSalePrice] = useState('');
  const [stock, setStock] = useState('10');
  const [minStock, setMinStock] = useState('5');
  const [expirationDate, setExpirationDate] = useState('');
  const [productCurrency, setProductCurrency] = useState<'BOB' | 'USD'>('BOB');
  const [productImage, setProductImage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Modal edit product state
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editCategoryId, setEditCategoryId] = useState('');
  const [editSku, setEditSku] = useState('');
  const [editBarcode, setEditBarcode] = useState('');
  const [editCostPrice, setEditCostPrice] = useState('');
  const [editSalePrice, setEditSalePrice] = useState('');
  const [editStock, setEditStock] = useState('');
  const [editMinStock, setEditMinStock] = useState('');
  const [editExpirationDate, setEditExpirationDate] = useState('');
  const [editUnit, setEditUnit] = useState('UND');
  const [editM2PerBox, setEditM2PerBox] = useState('');
  const [editActiveIngredient, setEditActiveIngredient] = useState('');
  const [editBatchNumber, setEditBatchNumber] = useState('');
  const [editWholesaleMinQty, setEditWholesaleMinQty] = useState('');
  const [editWholesalePrice, setEditWholesalePrice] = useState('');
  const [editProductCurrency, setEditProductCurrency] = useState<'BOB' | 'USD'>('BOB');
  const [editProductImage, setEditProductImage] = useState<string | null>(null);
  const [editProductVariants, setEditProductVariants] = useState<Record<string, string[]>>({});
  const [editClothingModel, setEditClothingModel] = useState('');
  const [updating, setUpdating] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [expirationAlertProduct, setExpirationAlertProduct] = useState<Product | null>(null);
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);

  useEffect(() => {
    setUnit(unitConfig.defaultUnit);
  }, [unitConfig.defaultUnit]);

  // Color de impresión/factura — se guarda en localStorage por negocio
  const [printColor, setPrintColor] = useState<string>(() => {
    return localStorage.getItem('komi_print_color') || '#6d28d9';
  });
  const [showColorPicker, setShowColorPicker] = useState(false);

  // Paleta de colores vivos para la cabecera de impresión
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

  const activePrintColor = PRINT_COLORS.find(c => c.hex === printColor) || PRINT_COLORS[0];

  const handleSelectPrintColor = (hex: string) => {
    setPrintColor(hex);
    localStorage.setItem('komi_print_color', hex);
    setShowColorPicker(false);
  };

  // Generador del enlace directo al Catálogo Digital Oficial del Negocio
  const getCatalogQrUrl = () => {
    if (!activeBusiness) return window.location.origin;
    const identifier = activeBusiness.slug || activeBusiness.id;
    // Si estamos en localhost durante desarrollo, usar la IP de la red local para que el celular pueda abrirlo
    let base = window.location.origin;
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      base = `http://192.168.0.12:${window.location.port || '5173'}`;
    }
    return `${base}/c/${identifier}`;
  };

  const fileInputRef = useRef<HTMLInputElement>(null);
  const editFileInputRef = useRef<HTMLInputElement>(null);

  const currency = activeBusiness?.currency || 'BOB';

  const fetchProductsAndCategories = async () => {
    if (!activeBusiness) return;
    if (!mainBranch) return;
    try {
      setLoading(true);

      const [prodsRes, catsRes, branchStockRes] = await Promise.all([
        supabase
          .from('products')
          .select('*, category:categories(*)')
          .eq('business_id', activeBusiness.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('categories')
          .select('*')
          .eq('business_id', activeBusiness.id)
          .eq('is_active', true),
        isSecondaryBranch && activeBranchId
          ? supabase
              .from('branch_stocks')
              .select('*')
              .eq('business_id', activeBusiness.id)
              .eq('branch_id', activeBranchId)
          : Promise.resolve({ data: [] as BranchStockRow[] }),
      ]);

      if (prodsRes.data) {
        const branchStocks = (branchStockRes?.data || []) as BranchStockRow[];
        let resolved = applyBranchStockOverlay(
          prodsRes.data as (Product & { branch_id?: string | null })[],
          branchStocks,
          activeBranchId,
          mainBranch?.id,
          isSecondaryBranch
        );

        // Para negocios existentes que aún no tienen ningún producto, cargar 5 de ejemplo una sola vez
        const seedFlagKey = `komerz_demo_seeded_${activeBusiness.id}`;
        if (
          !isCashier &&
          !isSecondaryBranch &&
          prodsRes.data.length === 0 &&
          !localStorage.getItem(seedFlagKey)
        ) {
          localStorage.setItem(seedFlagKey, '1');
          const seededCount = await seedDefaultProductsForBusiness({
            businessId: activeBusiness.id,
            businessType: activeBusiness.business_type,
            currency: activeBusiness.currency,
          });
          if (seededCount > 0) {
            const [reProds, reCats] = await Promise.all([
              supabase
                .from('products')
                .select('*, category:categories(*)')
                .eq('business_id', activeBusiness.id)
                .order('created_at', { ascending: false }),
              supabase
                .from('categories')
                .select('*')
                .eq('business_id', activeBusiness.id)
                .eq('is_active', true),
            ]);
            if (reProds.data) resolved = reProds.data as (Product & { branch_id?: string | null })[];
            if (reCats.data) setCategories(reCats.data as Category[]);
          }
        }

        setProducts((resolved as Product[]).filter((p) => !isRawMaterialProduct(p)));
      }
      if (catsRes.data) setCategories(catsRes.data as Category[]);
    } catch (err) {
      console.error('Error fetching products:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProductsAndCategories();
  }, [activeBusiness?.id, mainBranch?.id, activeMembership?.branch_id, currentRole]);

  const generateSkuCode = () => {
    const code = `PROD-${Math.floor(1000 + Math.random() * 9000)}`;
    setSku(code);
  };

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      appNotify('La imagen no debe superar los 2 MB.', 'warning', 'Imagen muy pesada');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setProductImage(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBusiness) return;
    setError(null);

    if (products.length >= planLimits.maxProducts) {
      setIsModalOpen(false);
      setLimitModalOpen(true);
      return;
    }

    if (!name.trim()) {
      setError('El nombre del producto es obligatorio.');
      return;
    }

    try {
      setSaving(true);
      const generatedSku = sku.trim() || `PROD-${Math.floor(1000 + Math.random() * 9000)}`;

      const finalDescription = composeProductVariantsDescription({
        groups: productVariants,
        model: clothingModel,
        description,
      });

      const initialStockVal = parseFloat(stock) || 0;
      const minStockVal = parseFloat(minStock) || 5;

      const { data: createdProd, error: insertError } = await supabase
        .from('products')
        .insert({
          business_id: activeBusiness.id,
          branch_id: isSecondaryBranch && activeBranchId ? activeBranchId : null,
          category_id: categoryId || null,
          name: name.trim(),
          description: finalDescription || null,
          unit: unit.trim() || unitConfig.defaultUnit,
          sku: generatedSku,
          barcode: barcode.trim() || null,
          cost_price: parseFloat(costPrice) || 0,
          sale_price: parseFloat(salePrice) || 0,
          stock: isSecondaryBranch ? 0 : initialStockVal,
          min_stock: minStockVal,
          expiration_date: expirationDate || null,
          m2_per_box: m2PerBox ? parseFloat(m2PerBox) : null,
          active_ingredient: activeIngredient.trim() || null,
          batch_number: batchNumber.trim() || null,
          wholesale_min_qty: wholesaleMinQty ? parseFloat(wholesaleMinQty) : null,
          wholesale_price: wholesalePrice ? parseFloat(wholesalePrice) : null,
          image_url: productImage || null,
          is_active: true,
        })
        .select('id')
        .single();

      if (insertError) throw insertError;

      if (isSecondaryBranch && activeBranchId && createdProd) {
        await upsertBranchStock({
          businessId: activeBusiness.id,
          branchId: activeBranchId,
          productId: createdProd.id,
          stock: initialStockVal,
          minStock: minStockVal,
          expirationDate: expirationDate || null,
        });
      }

      // Reset form
      setName('');
      setDescription('');
      setUnit(unitConfig.defaultUnit);
      setProductVariants({});
      setClothingModel('');
      setM2PerBox('');
      setActiveIngredient('');
      setBatchNumber('');
      setWholesaleMinQty('');
      setWholesalePrice('');
      setCategoryId('');
      setSku('PROD-3400');
      setBarcode('');
      setCostPrice('');
      setSalePrice('');
      setStock('10');
      setMinStock('5');
      setExpirationDate('');
      setProductImage(null);
      setIsModalOpen(false);

      await fetchProductsAndCategories();
    } catch (err: any) {
      setError(err?.message || 'Error al guardar el producto.');
    } finally {
      setSaving(false);
    }
  };

  const handleOpenEdit = (p: Product) => {
    const parsedVariants = parseProductVariants(p.description);
    setEditingProduct(p);
    setEditName(p.name || '');
    setEditDescription(parsedVariants.cleanDescription);
    setEditProductVariants(parsedVariants.groups);
    setEditClothingModel(parsedVariants.model);
    setEditUnit(p.unit || unitConfig.defaultUnit);
    setEditCategoryId(p.category_id || '');
    setEditSku(p.sku || '');
    setEditBarcode(p.barcode || '');
    setEditCostPrice(p.cost_price !== undefined ? String(p.cost_price) : '');
    setEditSalePrice(p.sale_price !== undefined ? String(p.sale_price) : '');
    setEditStock(p.stock !== undefined ? String(p.stock) : '0');
    setEditMinStock(p.min_stock !== undefined ? String(p.min_stock) : '5');
    setEditExpirationDate(p.expiration_date ? p.expiration_date.slice(0, 10) : '');
    setEditM2PerBox(p.m2_per_box ? String(p.m2_per_box) : '');
    setEditActiveIngredient(p.active_ingredient || '');
    setEditBatchNumber(p.batch_number || '');
    setEditWholesaleMinQty(p.wholesale_min_qty ? String(p.wholesale_min_qty) : '');
    setEditWholesalePrice(p.wholesale_price ? String(p.wholesale_price) : '');
    setEditProductImage(p.image_url || null);
    setEditProductCurrency(currency === 'USD' ? 'USD' : 'BOB');
    setEditError(null);
  };

  const handleEditImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      appNotify('La imagen no debe superar los 2 MB.', 'warning', 'Imagen muy pesada');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setEditProductImage(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleUpdateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct || !activeBusiness) return;
    setEditError(null);

    if (!editName.trim()) {
      setEditError('El nombre del producto es obligatorio.');
      return;
    }

    try {
      setUpdating(true);
      if (isSecondaryBranch && activeBranchId && activeBusiness?.id) {
        await upsertBranchStock({
          businessId: activeBusiness.id,
          branchId: activeBranchId,
          productId: editingProduct.id,
          stock: parseFloat(editStock) || 0,
          minStock: parseFloat(editMinStock) || 5,
          expirationDate: editExpirationDate || null,
        });
      } else {
        const finalEditDescription = composeProductVariantsDescription({
          groups: editProductVariants,
          model: editClothingModel,
          description: editDescription,
        });

        const { error: updateErr } = await supabase
          .from('products')
          .update({
            name: editName.trim(),
            description: finalEditDescription || null,
            unit: editUnit.trim() || unitConfig.defaultUnit,
            category_id: editCategoryId || null,
            sku: editSku.trim() || null,
            barcode: editBarcode.trim() || null,
            cost_price: parseFloat(editCostPrice) || 0,
            sale_price: parseFloat(editSalePrice) || 0,
            stock: parseFloat(editStock) || 0,
            min_stock: parseFloat(editMinStock) || 5,
            expiration_date: editExpirationDate || null,
            m2_per_box: editM2PerBox ? parseFloat(editM2PerBox) : null,
            active_ingredient: editActiveIngredient.trim() || null,
            batch_number: editBatchNumber.trim() || null,
            wholesale_min_qty: editWholesaleMinQty ? parseFloat(editWholesaleMinQty) : null,
            wholesale_price: editWholesalePrice ? parseFloat(editWholesalePrice) : null,
            image_url: editProductImage || null,
          })
          .eq('id', editingProduct.id);

        if (updateErr) throw updateErr;
      }

      setEditingProduct(null);
      await fetchProductsAndCategories();
    } catch (err: any) {
      console.error('Error updating product:', err);
      setEditError(err?.message || 'Error al actualizar el producto.');
    } finally {
      setUpdating(false);
    }
  };

  const handleDeleteProduct = async (p: Product) => {
    const confirmed = window.confirm(
      `¿Deseas eliminar el producto "${p.name}" de tu inventario?`
    );
    if (!confirmed) return;

    try {
      if (isSecondaryBranch && activeBranchId) {
        await supabase
          .from('branch_stocks')
          .delete()
          .eq('branch_id', activeBranchId)
          .eq('product_id', p.id);

        if ((p as Product & { branch_id?: string | null }).branch_id === activeBranchId) {
          const { error: delErr } = await supabase.from('products').delete().eq('id', p.id);
          if (delErr) {
            await supabase.from('products').update({ is_active: false }).eq('id', p.id);
          }
        }
        await fetchProductsAndCategories();
        return;
      }

      // Intento de eliminación física
      const { error: delErr } = await supabase
        .from('products')
        .delete()
        .eq('id', p.id);

      if (delErr) {
        // Si hay llaves foráneas en ventas, hacemos borrado suave (is_active = false)
        console.warn('Fallo eliminación directa, aplicando desactivación:', delErr);
        const { error: softErr } = await supabase
          .from('products')
          .update({ is_active: false })
          .eq('id', p.id);

        if (softErr) throw softErr;
      }

      if (activeBusiness) {
        await recordTrashItem({
          businessId: activeBusiness.id,
          itemType: 'product',
          itemId: p.id,
          title: p.name,
          subtitle: `Precio: ${p.sale_price} · Stock: ${p.stock}${p.sku ? ` · SKU: ${p.sku}` : ''}`,
          payload: p as unknown as Record<string, any>,
        });
      }

      await fetchProductsAndCategories();
    } catch (err: any) {
      console.error('Error deleting product:', err);
      appNotify('No se pudo eliminar el producto: ' + (err?.message || 'Error'), 'error', 'Error al eliminar');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.barcode && p.barcode.includes(search)) ||
      (p.sku && p.sku.toLowerCase().includes(search.toLowerCase()))
  );

  // ---- BARCODE SCANNER (pistola USB / Bluetooth + cámara) ----
  const [scanResult, setScanResult] = useState<ScanResultData | null>(null);
  const scanTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [cameraTarget, setCameraTarget] = useState<'search' | 'create' | 'edit' | null>(null);
  const isCameraOpen = cameraTarget !== null;

  const showProductScanResult = (data: ScanResultData) => {
    if (scanTimerRef.current) clearTimeout(scanTimerRef.current);
    setScanResult(data);
    scanTimerRef.current = setTimeout(() => setScanResult(null), 4000);
  };

  // Desactivar cuando el modal de edición/creación esté abierto
  const productScannerActive = !isModalOpen && !editingProduct && !isCameraOpen;

  const handleProductBarcodeScan = async (code: string) => {
    const clean = code.trim();
    // 1. Buscar producto por barcode o SKU exacto en el inventario local
    const found = products.find(
      (p) =>
        (p.barcode && p.barcode.trim() === clean) ||
        (p.sku && p.sku.trim() === clean)
    );

    if (found) {
      // Producto encontrado: filtrar tabla y mostrar tarjeta con imagen/nombre/código
      setSearch(clean);
      showProductScanResult({
        code: found.barcode || found.sku || clean,
        name: found.name,
        imageUrl: found.image_url,
        price: found.sale_price,
        stock: found.stock,
        currency,
        status: 'found',
        message: 'Encontrado en Stock',
      });
      return;
    }

    // 2. Producto NO encontrado en inventario: validar límite antes de abrir modal
    if (products.length >= planLimits.maxProducts) {
      setLimitModalOpen(true);
      return;
    }
    setBarcode(clean);
    setName('');
    setProductImage(null);
    setSku(`PROD-${Math.floor(1000 + Math.random() * 9000)}`);
    setIsModalOpen(true);

    showProductScanResult({
      code: clean,
      status: 'new',
      message: 'Código nuevo — completá los datos',
    });

    // 3. Intentar buscar nombre e imagen en catálogo público (OpenFoodFacts)
    const online = await lookupBarcodeOnline(clean);
    if (online) {
      if (online.name) setName((prev) => prev || online.name || '');
      if (online.imageUrl) setProductImage((prev) => prev || online.imageUrl || null);
      showProductScanResult({
        code: clean,
        name: online.name,
        imageUrl: online.imageUrl,
        status: 'online_match',
        message: 'Datos sugeridos automáticamente',
      });
    }
  };

  const handleModalCameraScan = async (code: string, target: 'search' | 'create' | 'edit') => {
    const clean = code.trim();
    if (target === 'search') {
      await handleProductBarcodeScan(clean);
      return;
    }

    if (target === 'edit') {
      setEditBarcode(clean);
      if (editingProduct) {
        const { error: bcErr } = await supabase
          .from('products')
          .update({ barcode: clean })
          .eq('id', editingProduct.id);
        if (!bcErr) {
          setProducts((prev) =>
            prev.map((item) =>
              item.id === editingProduct.id ? { ...item, barcode: clean } : item
            )
          );
          setEditingProduct((prev) =>
            prev ? { ...prev, barcode: clean } : prev
          );
        }
      }
      showProductScanResult({
        code: clean,
        name: editName || undefined,
        imageUrl: editProductImage,
        status: 'found',
        message: 'Código de barras guardado',
      });
      return;
    }

    // target === 'create'
    setBarcode(clean);
    showProductScanResult({
      code: clean,
      name: name || undefined,
      imageUrl: productImage,
      status: 'new',
      message: 'Código capturado',
    });

    const online = await lookupBarcodeOnline(clean);
    if (online) {
      if (online.name) setName((prev) => prev || online.name || '');
      if (online.imageUrl) setProductImage((prev) => prev || online.imageUrl || null);
      showProductScanResult({
        code: clean,
        name: online.name || name || undefined,
        imageUrl: online.imageUrl || productImage,
        status: 'online_match',
        message: 'Datos sugeridos automáticamente',
      });
    }
  };

  useBarcodeScanner(handleProductBarcodeScan, productScannerActive);

  // Helper de fecha de vencimiento
  const getExpirationInfo = (exp?: string | null) => {
    if (!exp) return { status: 'none' as const, days: 0, formatted: '' };
    const clean = exp.slice(0, 10);
    const parts = clean.split('-');
    if (parts.length !== 3) return { status: 'none' as const, days: 0, formatted: '' };
    const [y, m, d] = parts.map(Number);
    const expDate = new Date(y, m - 1, d);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diffDays = Math.round((expDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    const formatted = `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
    if (diffDays < 0) return { status: 'expired' as const, days: Math.abs(diffDays), formatted };
    if (diffDays <= 15) return { status: 'expiring_soon' as const, days: diffDays, formatted };
    return { status: 'ok' as const, days: diffDays, formatted };
  };

  // Productos con Stock Bajo o Crítico
  const lowStockProducts = products.filter(
    (p) => p.is_active && Number(p.stock) <= Number(p.min_stock)
  );

  // Ordenar: 1) Vencidos, 2) Por vencer / Stock bajo, 3) Resto
  const sortedProducts = [...filteredProducts].sort((a, b) => {
    const aExp = getExpirationInfo(a.expiration_date);
    const bExp = getExpirationInfo(b.expiration_date);
    const aLow = a.is_active && Number(a.stock) <= Number(a.min_stock);
    const bLow = b.is_active && Number(b.stock) <= Number(b.min_stock);

    const score = (expStatus: string, low: boolean) => {
      if (expStatus === 'expired') return 0;
      if (expStatus === 'expiring_soon') return 1;
      if (low) return 2;
      return 3;
    };

    const sa = score(aExp.status, aLow);
    const sb = score(bExp.status, bLow);
    if (sa !== sb) return sa - sb;
    if (aLow && bLow) return Number(a.stock) - Number(b.stock);
    return 0;
  });

  return (
    <div className="space-y-6">
      {/* ===== TARJETA RESULTADO ESCÁNER DE BARRAS ===== */}
      <ScanResultCard result={scanResult} onClose={() => setScanResult(null)} />

      {/* ======================================================== */}
      {/* CABECERA DE LA PÁGINA Y BOTONES DE ACCIÓN                  */}
      {/* ======================================================== */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 dark:text-zinc-100 tracking-tight">
            {t('products.title', 'Productos / Stock')}
          </h1>
          <p className="text-xs text-gray-500 dark:text-zinc-400 mt-1">
            {t('products.subtitle', 'Gestión de catálogo e inventario')}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Selector de Color de Impresión */}
          <div className="relative">
            <button
              onClick={() => setShowColorPicker(v => !v)}
              className="px-3 py-2.5 rounded-2xl border-2 border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 font-black text-xs flex items-center gap-2 shadow-sm transition-all cursor-pointer whitespace-nowrap active:scale-95"
              title="Color de impresión / factura"
            >
              <span
                className="w-4 h-4 rounded-full border-2 border-white shadow-sm flex-shrink-0"
                style={{ background: activePrintColor.gradient }}
              />
              <span className="hidden sm:inline">Color Impresión</span>
            </button>

            {/* Paleta de colores */}
            {showColorPicker && (
              <div className="absolute right-0 top-full mt-2 z-50 bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border-2 border-slate-200 dark:border-zinc-700 p-4 w-72">
                <p className="text-xs font-black text-slate-700 dark:text-zinc-200 mb-3 uppercase tracking-wider">
                  🎨 Color de Encabezado para Impresión
                </p>
                <div className="grid grid-cols-6 gap-2">
                  {PRINT_COLORS.map((c) => (
                    <button
                      key={c.hex}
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
                  Seleccionado: <span className="text-slate-700 dark:text-zinc-200">{activePrintColor.label}</span>
                </p>
              </div>
            )}
          </div>

          {/* Botón Imprimir */}
          <button
            onClick={handlePrint}
            className="px-4 py-2.5 rounded-2xl border-2 border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 font-black text-xs uppercase tracking-wider flex items-center gap-2 shadow-sm transition-all cursor-pointer whitespace-nowrap active:scale-95"
            title="Imprimir lista e inventario de productos"
          >
            <Printer className="w-4 h-4 text-slate-600 dark:text-zinc-400" />
            <span>{t('common.print', 'Imprimir')}</span>
          </button>

          {/* Botón Nuevo Producto */}
          {(!isCashier || isSecondaryBranch) && (
            <button
              onClick={() => {
                if (products.length >= planLimits.maxProducts) {
                  setLimitModalOpen(true);
                  return;
                }
                generateSkuCode();
                setIsModalOpen(true);
              }}
              className="px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-emerald-600/30 transition-all cursor-pointer whitespace-nowrap active:scale-95"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>{t('products.new', 'Nuevo Producto')}</span>
            </button>
          )}
        </div>
      </div>

      {/* ======================================================== */}
      {/* TARJETAS KPI DE RENDIMIENTO (ESTILO SUCURSALES)          */}
      {/* ======================================================== */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4 no-print">
        {/* Total Productos */}
        <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/20 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-emerald-100">
              Total Productos
            </span>
            <div className="w-8 h-8 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center">
              <Package className="w-4 h-4 text-white" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-black tracking-tight font-mono">
              {products.length}
            </div>
            <p className="text-[10px] text-emerald-100 font-bold mt-0.5">
              Artículos en catálogo
            </p>
          </div>
        </div>

        {/* Stock Disponible */}
        <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg shadow-blue-500/20 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-blue-100">
              Stock Disponible
            </span>
            <div className="w-8 h-8 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center">
              <Boxes className="w-4 h-4 text-white" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-black tracking-tight font-mono">
              {products.reduce((acc, p) => acc + (Number(p.stock) || 0), 0)}
            </div>
            <p className="text-[10px] text-blue-100 font-bold mt-0.5">
              Unidades físicas totales
            </p>
          </div>
        </div>

        {/* Stock Bajo */}
        <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-purple-500 to-pink-600 text-white shadow-lg shadow-purple-500/20 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-purple-100">
              Stock Bajo
            </span>
            <div className="w-8 h-8 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center">
              <AlertTriangle className="w-4 h-4 text-white" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-black tracking-tight font-mono">
              {lowStockProducts.length}
            </div>
            <p className="text-[10px] text-purple-100 font-bold mt-0.5">
              {lowStockProducts.length > 0 ? 'Por agotarse o mínimo' : 'Inventario en orden'}
            </p>
          </div>
        </div>

        {/* Valor Comercial */}
        <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-lg shadow-amber-500/20 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-amber-100">
              Valor Comercial
            </span>
            <div className="w-8 h-8 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center">
              <DollarSign className="w-4 h-4 text-white" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-xl sm:text-2xl font-black tracking-tight font-mono truncate">
              {formatCurrency(products.reduce((acc, p) => acc + ((Number(p.stock) || 0) * (Number(p.sale_price) || 0)), 0), currency)}
            </div>
            <p className="text-[10px] text-amber-100 font-bold mt-0.5">
              Capital total estimado
            </p>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* NOTIFICACIÓN ARRIBA: ALERTA DE STOCK BAJO               */}
      {/* ======================================================== */}
      {lowStockProducts.length > 0 && (
        <div className="no-print p-4.5 rounded-3xl bg-amber-50 dark:bg-amber-950/40 border-2 border-amber-300 dark:border-amber-700 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-amber-950 dark:text-amber-200">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-amber-500 text-white flex items-center justify-center flex-shrink-0 font-bold shadow-md shadow-amber-500/25">
              <AlertTriangle className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="text-sm font-black text-amber-950 dark:text-amber-100">
                  ¡Atención de Inventario! Tienes productos con Stock Bajo
                </h4>
                <span className="bg-amber-200 dark:bg-amber-900 text-amber-900 dark:text-amber-200 text-[10px] font-black uppercase px-2 py-0.5 rounded-md">
                  {lowStockProducts.length} {lowStockProducts.length === 1 ? 'Producto' : 'Productos'}
                </span>
              </div>
              <p className="text-xs font-bold text-amber-800 dark:text-amber-300 mt-0.5">
                Los siguientes artículos están en o por debajo de su cantidad mínima recomendada:
              </p>

              {/* Lista de productos críticos con píldoras de stock */}
              <div className="flex items-center gap-2 flex-wrap mt-2.5">
                {lowStockProducts.map((lp) => (
                  <span
                    key={lp.id}
                    className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-white dark:bg-zinc-900 border border-amber-300 dark:border-amber-700 text-xs font-black text-rose-600 dark:text-rose-400 shadow-xs"
                  >
                    <span>{lp.name}</span>
                    <span className="text-[10px] bg-rose-100 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300 px-2 py-0.5 rounded-md font-black">
                      Quedan: {lp.stock} {lp.unit || 'UND'}
                    </span>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* ENCABEZADO PROFESIONAL PARA IMPRESIÓN (oculto en pantalla)   */}
      {/* ============================================================ */}
      <div className="hidden print:block print-header-wrap">
        {/* Banda superior con color personalizado del negocio */}
        <div
          className="print-brand-bar"
          style={{
            background: activePrintColor.gradient,
            WebkitPrintColorAdjust: 'exact',
            printColorAdjust: 'exact',
            color: '#ffffff',
            borderRadius: '12px 12px 0 0',
            padding: '14px 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '14px',
          } as React.CSSProperties}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            {/* Logo del negocio desde configuración */}
            {activeBusiness?.logo_url ? (
              <img
                src={activeBusiness.logo_url}
                alt="Logo"
                style={{
                  width: '54px',
                  height: '54px',
                  borderRadius: '10px',
                  objectFit: 'cover',
                  border: '3px solid rgba(255,255,255,0.4)',
                  flexShrink: 0,
                  background: '#fff',
                }}
              />
            ) : (
              <div
                style={{
                  width: '54px',
                  height: '54px',
                  borderRadius: '10px',
                  background: 'rgba(255,255,255,0.22)',
                  WebkitPrintColorAdjust: 'exact',
                  printColorAdjust: 'exact',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '24px',
                  fontWeight: 900,
                  color: '#fff',
                  flexShrink: 0,
                  border: '3px solid rgba(255,255,255,0.4)',
                } as React.CSSProperties}
              >
                {(activeBusiness?.name || 'K').charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <div style={{ fontSize: '9px', fontWeight: 700, color: 'rgba(255,255,255,0.75)', letterSpacing: '1.5px', textTransform: 'uppercase', marginBottom: '2px' }}>
                CATÁLOGO OFICIAL · INVENTARIO Y PRODUCTOS
              </div>
              <div style={{ fontSize: '20px', fontWeight: 900, color: '#ffffff', lineHeight: 1.1 }}>
                {activeBusiness?.name || 'Mi Negocio'}
              </div>
              <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.65)', marginTop: '2px' }}>
                Reporte de Inventario, Precios y Existencias en Tienda
              </div>
            </div>
          </div>
          <div style={{ textAlign: 'right', flexShrink: 0 }}>
            <div
              style={{
                background: 'rgba(255,255,255,0.22)',
                WebkitPrintColorAdjust: 'exact',
                printColorAdjust: 'exact',
                color: '#fff',
                borderRadius: '20px',
                padding: '4px 14px',
                fontSize: '11px',
                fontWeight: 900,
                marginBottom: '4px',
                display: 'inline-block',
                border: '1px solid rgba(255,255,255,0.35)',
              } as React.CSSProperties}
            >
              {sortedProducts.length} ARTÍCULO{sortedProducts.length !== 1 ? 'S' : ''}
            </div>
            <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.65)', display: 'block' }}>
              {new Date().toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' })}{' '}
              {new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}
            </div>
          </div>
        </div>

        {/* Franja de información del catálogo */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            background: '#f8fafc',
            WebkitPrintColorAdjust: 'exact',
            printColorAdjust: 'exact',
            border: '1px solid #e2e8f0',
            borderTop: 'none',
            padding: '8px 20px',
            fontSize: '10px',
            color: '#475569',
          } as React.CSSProperties}
        >
          <div>
            <span style={{ fontWeight: 700, color: '#1e293b' }}>INFORMACIÓN DEL CATÁLOGO</span><br />
            Filtro: <strong>Catálogo Completo</strong><br />
            Moneda oficial: <strong>{activeBusiness?.currency === 'USD' ? 'Dólares (USD)' : 'Bolivianos (BOB)'}</strong>
          </div>
          <div style={{ textAlign: 'right' }}>
            <span style={{ fontWeight: 700, color: '#1e293b' }}>DATOS DE AUDITORÍA</span><br />
            {activeBusiness?.city && <>Ubicación: <strong>{activeBusiness.city}</strong><br /></>}
            Estado: <strong style={{ color: '#10b981' }}>Conectado a Supabase ✓</strong>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* BARRA DE BÚSQUEDA Y FILTROS                              */}
      {/* ======================================================== */}
      <div className="flex items-center gap-3 no-print">
        <div className="flex-1 max-w-md">
          <Input
            placeholder="Buscar por nombre, código de barra o SKU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            icon={<Search className="w-4 h-4" />}
          />
        </div>
        {/* Badge: escáner USB activo */}
        <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900/50 text-emerald-700 dark:text-emerald-300 text-[11px] font-black">
          <Barcode className="w-3.5 h-3.5" />
          <span>Lector USB listo</span>
        </div>
        {/* Botón cámara para móvil */}
        <button
          onClick={() => setCameraTarget('search')}
          className="w-9 h-9 rounded-xl bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center shadow-md shadow-blue-600/25 transition-all cursor-pointer active:scale-95 flex-shrink-0"
          title="Escanear con cámara del celular"
        >
          <Camera className="w-4 h-4" />
        </button>
        <div className="text-xs font-bold text-slate-500 dark:text-zinc-400">
          Mostrando {filteredProducts.length} de {products.length} productos
        </div>
      </div>

      {/* ======================================================== */}
      {/* TABLA CON FOTO DEL PRODUCTO Y ESTILO DE ALTO CONTRASTE    */}
      {/* ======================================================== */}
      <Card className="p-0 overflow-hidden rounded-3xl border-2 border-slate-900/90 dark:border-zinc-700 shadow-xl">
        {loading ? (
          <div className="py-20 text-center text-xs text-gray-400 font-bold">
            <div className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            Cargando productos de la base de datos...
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="py-16 text-center text-gray-400 dark:text-zinc-500">
            <Package className="w-12 h-12 mx-auto mb-3 opacity-40" />
            <p className="text-sm font-semibold">No se encontraron productos.</p>
            <p className="text-xs mt-1">Comienza agregando los artículos que vendes en tu negocio.</p>
            <Button
              onClick={() => {
                if (products.length >= planLimits.maxProducts) {
                  setLimitModalOpen(true);
                  return;
                }
                generateSkuCode();
                setIsModalOpen(true);
              }}
              size="sm"
              className="mt-4"
              icon={<Plus className="w-4 h-4" />}
            >
              Agregar Primer Producto
            </Button>
          </div>
        ) : (
          <>
            {/* ===== VISTA TARJETAS - solo movil (< lg) ===== */}
            <div className="lg:hidden space-y-2.5">
              {sortedProducts.map((p) => {
                const isLow = Number(p.stock) <= Number(p.min_stock);
                return (
                  <div
                    key={p.id}
                    className={`flex items-center gap-3 p-3 rounded-2xl border-2 transition-all ${isLow ? 'border-amber-400 dark:border-amber-600 bg-amber-50/60 dark:bg-amber-950/20' : 'border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#181615]'}`}
                  >
                    <div className={`w-14 h-14 rounded-xl flex-shrink-0 overflow-hidden border flex items-center justify-center ${isLow ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/40' : 'border-slate-200 dark:border-zinc-700 bg-slate-100 dark:bg-zinc-800'}`}>
                      {p.image_url ? <img src={p.image_url} alt={p.name} className="w-full h-full object-cover" /> : <Package className="w-6 h-6 text-slate-400" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-black text-sm text-slate-900 dark:text-zinc-100 leading-tight truncate">{p.name}</span>
                        {isLow && <span className="text-[9px] bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-700 px-1.5 py-0.5 rounded font-black uppercase flex-shrink-0">Bajo</span>}
                      </div>
                      <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 font-mono block">{p.sku || p.barcode || 'SIN SKU'}</span>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <span className="text-sm font-black text-emerald-600 dark:text-emerald-400">{formatCurrency(p.sale_price, activeBusiness?.currency)}</span>
                        <span className={`text-xs font-black px-2 py-0.5 rounded-lg border ${isLow ? 'bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800' : 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700'}`}>
                          {p.stock} {p.unit || 'UND'}
                          {isLow && <AlertTriangle className="w-3 h-3 inline ml-1 text-rose-500" />}
                        </span>
                        <Badge variant={p.is_active ? 'emerald' : 'gray'} size="sm">{p.is_active ? 'ACTIVO' : 'INACT.'}</Badge>
                      </div>
                    </div>
                    {(!isCashier || isSecondaryBranch) ? (
                      <div className="flex flex-col gap-1.5 flex-shrink-0">
                        <button onClick={() => handleOpenEdit(p)} className="w-9 h-9 rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 text-blue-700 dark:text-blue-300 flex items-center justify-center transition-all cursor-pointer active:scale-90" title="Editar">
                          <Edit3 className="w-4 h-4 stroke-[2.5]" />
                        </button>
                        <button onClick={() => handleDeleteProduct(p)} className="w-9 h-9 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 text-rose-700 dark:text-rose-300 flex items-center justify-center transition-all cursor-pointer active:scale-90" title="Eliminar">
                          <Trash2 className="w-4 h-4 stroke-[2.5]" />
                        </button>
                      </div>
                    ) : (
                      <span className="text-[10px] text-slate-400 font-medium italic flex-shrink-0">Solo lectura</span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* ===== VISTA TABLA - solo desktop (>= lg) ===== */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead className="bg-slate-900 text-white uppercase tracking-wider text-[10px] font-black border-b-2 border-slate-950">
                  <tr>
                    <th className="px-3 py-3 text-left">PRODUCTO</th>
                    <th className="px-2 py-3 text-center whitespace-nowrap">CATEGORIA</th>
                    <th className="px-2 py-3 text-center whitespace-nowrap">CODIGO / SKU</th>
                    <th className="px-2 py-3 text-center whitespace-nowrap">COSTO</th>
                    <th className="px-2 py-3 text-center whitespace-nowrap">PRECIO VENTA</th>
                    <th className="px-2 py-3 text-center whitespace-nowrap">STOCK</th>
                    <th className="px-2 py-3 text-center whitespace-nowrap">ESTADO</th>
                    <th className="px-2 py-3 text-center whitespace-nowrap no-print">ACCIONES</th>
                  </tr>
                </thead>
                <tbody className="divide-y-2 divide-slate-200 dark:divide-zinc-800 font-medium">
                  {sortedProducts.map((p) => {
                    const isLow = Number(p.stock) <= Number(p.min_stock);
                    const expInfo = getExpirationInfo(p.expiration_date);
                    const isExpired = expInfo.status === 'expired';
                    const isExpiringSoon = expInfo.status === 'expiring_soon';
                    return (
                      <tr
                        key={p.id}
                        className={`transition-colors ${
                          isExpired
                            ? 'bg-rose-50/80 dark:bg-rose-950/25 hover:bg-rose-100/70'
                            : isExpiringSoon || isLow
                            ? 'bg-amber-50/70 dark:bg-amber-950/20 hover:bg-amber-100/70'
                            : 'hover:bg-slate-50 dark:hover:bg-zinc-800/40'
                        }`}
                      >
                        <td className="px-3 py-2.5 text-left align-middle">
                          <div className="flex items-center gap-2.5">
                            <div className={`w-9 h-9 rounded-xl flex items-center justify-center overflow-hidden flex-shrink-0 shadow-xs border ${isLow ? 'border-amber-400 dark:border-amber-600 bg-amber-50 dark:bg-amber-950/50' : 'border-slate-300 dark:border-zinc-700 bg-slate-100 dark:bg-zinc-800'}`}>
                              {p.image_url ? <img src={p.image_url} alt={p.name} className="w-full h-full object-cover" /> : <Package className="w-4 h-4 text-slate-400" />}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="font-extrabold text-slate-950 dark:text-zinc-100 text-xs">{p.name}</span>
                                {isLow && <span className="text-[9px] bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-800 px-1.5 rounded font-black uppercase whitespace-nowrap">Bajo</span>}
                              </div>
                              <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 font-mono block leading-tight">{p.sku || p.barcode || 'SIN CODIGO'}</span>
                            </div>
                          </div>
                        </td>
                        <td className="px-2 py-2.5 text-center align-middle whitespace-nowrap"><span className="inline-block px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 font-bold text-[11px]">{p.category?.name || 'Sin categoria'}</span></td>
                        <td className="px-2 py-2.5 text-center align-middle whitespace-nowrap font-mono text-slate-600 dark:text-zinc-400 font-bold text-[11px]">{p.barcode || p.sku || '-'}</td>
                        <td className="px-2 py-2.5 text-center align-middle whitespace-nowrap font-black text-slate-700 dark:text-zinc-300 text-[11px]">{isCashier ? '-' : formatCurrency(p.cost_price, activeBusiness?.currency)}</td>
                        <td className="px-2 py-2.5 text-center align-middle whitespace-nowrap font-black text-emerald-600 dark:text-emerald-400 text-xs">{formatCurrency(p.sale_price, activeBusiness?.currency)}</td>
                        <td className="px-2 py-2.5 text-center align-middle whitespace-nowrap">
                          <div className="inline-flex items-center justify-center gap-1 px-2 py-0.5 rounded-lg bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700">
                            <span className={`font-black text-[11px] ${isLow ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-zinc-100'}`}>{p.stock} {p.unit || 'UND'}</span>
                            {isLow && <AlertTriangle className="w-3 h-3 text-rose-500 animate-pulse" />}
                          </div>
                        </td>
                        <td className="px-2 py-2.5 text-center align-middle whitespace-nowrap">
                          {isExpired ? (
                            <button
                              type="button"
                              onClick={() => setExpirationAlertProduct(p)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-500/15 hover:bg-rose-500/25 text-rose-600 dark:text-rose-400 border border-rose-500/35 text-[10px] font-black uppercase cursor-pointer transition-all active:scale-95"
                              title="Ver alerta de vencimiento"
                            >
                              <AlertTriangle className="w-3.5 h-3.5 animate-pulse" />
                              <span>Vencido</span>
                            </button>
                          ) : isExpiringSoon ? (
                            <button
                              type="button"
                              onClick={() => setExpirationAlertProduct(p)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/15 hover:bg-amber-500/25 text-amber-600 dark:text-amber-400 border border-amber-500/35 text-[10px] font-black uppercase cursor-pointer transition-all active:scale-95"
                              title="Ver alerta de caducidad"
                            >
                              <Clock className="w-3.5 h-3.5 animate-pulse" />
                              <span>Por vencer</span>
                            </button>
                          ) : (
                            <div className="inline-flex flex-col items-center gap-0.5">
                              <Badge variant={p.is_active ? 'emerald' : 'gray'} size="sm">{p.is_active ? 'ACTIVO' : 'INACTIVO'}</Badge>
                              {expInfo.status === 'ok' && (
                                <span className="text-[9px] font-bold text-slate-400">
                                  Vence: {expInfo.formatted}
                                </span>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="px-2 py-2.5 text-center align-middle whitespace-nowrap no-print">
                          {isCashier && !isSecondaryBranch ? (
                            <button
                              type="button"
                              onClick={() => setDetailProduct(p)}
                              className="px-2 py-1 rounded-md border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 hover:bg-blue-50 hover:text-blue-600 text-slate-600 dark:text-zinc-300 font-black text-[10px] inline-flex items-center gap-1 transition-all cursor-pointer"
                              title="Ver detalle del producto"
                            >
                              <Eye className="w-3 h-3" /><span>Ver</span>
                            </button>
                          ) : (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setDetailProduct(p)}
                                className="p-1.5 rounded-md border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 hover:bg-blue-50 hover:text-blue-600 text-slate-500 dark:text-zinc-300 transition-all cursor-pointer active:scale-95"
                                title="Ver detalle del producto"
                              >
                                <Eye className="w-3 h-3 stroke-[2.5]" />
                              </button>
                              <button onClick={() => handleOpenEdit(p)} className="px-2 py-1 rounded-md border border-blue-200 dark:border-blue-900/60 bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 text-blue-700 dark:text-blue-300 font-black text-[10px] flex items-center gap-1 transition-all cursor-pointer active:scale-95"><Edit3 className="w-3 h-3 stroke-[2.5]" /><span>Editar</span></button>
                              <button onClick={() => handleDeleteProduct(p)} className="px-2 py-1 rounded-md border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 text-rose-700 dark:text-rose-300 font-black text-[10px] flex items-center gap-1 transition-all cursor-pointer active:scale-95"><Trash2 className="w-3 h-3 stroke-[2.5]" /><span>Borrar</span></button>
                            </div>
                          )}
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

      {/* ============================================================ */}
      {/* PIE DE PÁGINA PROFESIONAL PARA IMPRESIÓN (oculto en pantalla)*/}
      {/* ============================================================ */}
      <div className="hidden print:block mt-0">
        {/* Resumen de totales: 3 columnas = Logo+Color | QR | Estadísticas */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '16px',
            marginTop: '0',
            border: '1px solid #e2e8f0',
            borderTop: 'none',
            padding: '12px 20px',
            background: '#f8fafc',
            WebkitPrintColorAdjust: 'exact',
            printColorAdjust: 'exact',
          } as React.CSSProperties}
        >
          {/* Bloque izquierdo: catálogo certificado CON COLOR */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              background: activePrintColor.gradient,
              WebkitPrintColorAdjust: 'exact',
              printColorAdjust: 'exact',
              borderRadius: '12px',
              padding: '10px 16px',
              color: '#fff',
              flexShrink: 0,
            } as React.CSSProperties}
          >
            {activeBusiness?.logo_url ? (
              <img
                src={activeBusiness.logo_url}
                alt="Logo"
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '8px',
                  objectFit: 'cover',
                  border: '2px solid rgba(255,255,255,0.4)',
                  background: '#fff',
                  flexShrink: 0,
                }}
              />
            ) : (
              <div
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '8px',
                  background: 'rgba(255,255,255,0.2)',
                  WebkitPrintColorAdjust: 'exact',
                  printColorAdjust: 'exact',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '20px',
                  fontWeight: 900,
                  color: '#fff',
                  border: '2px solid rgba(255,255,255,0.4)',
                  flexShrink: 0,
                } as React.CSSProperties}
              >
                {(activeBusiness?.name || 'K').charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <div style={{ fontSize: '9px', fontWeight: 900, color: 'rgba(255,255,255,0.75)', textTransform: 'uppercase', letterSpacing: '1px' }}>
                CATÁLOGO OFICIAL CERTIFICADO
              </div>
              <div style={{ fontSize: '12px', fontWeight: 900, color: '#ffffff' }}>
                {activeBusiness?.name || 'Mi Negocio'}
              </div>
              <div style={{ fontSize: '9px', color: 'rgba(255,255,255,0.7)' }}>✓ Registro Oficial de Precios</div>
            </div>
          </div>

          {/* BLOQUE CENTRAL: QR CODE */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '6px',
              flexShrink: 0,
            }}
          >
            <div
              style={{
                background: '#ffffff',
                border: '2px solid #e2e8f0',
                borderRadius: '14px',
                padding: '10px',
                display: 'inline-flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '6px',
                boxShadow: '0 1px 6px rgba(0,0,0,0.08)',
                WebkitPrintColorAdjust: 'exact',
                printColorAdjust: 'exact',
              } as React.CSSProperties}
            >
              <QRCodeSVG
                value={getCatalogQrUrl()}
                size={82}
                fgColor="#000000"
                bgColor="#ffffff"
                level="M"
              />
              <div style={{ fontSize: '7px', fontWeight: 800, color: '#64748b', textAlign: 'center', letterSpacing: '1px', textTransform: 'uppercase' }}>
                📲 Ver Catálogo Online
              </div>
            </div>
          </div>

          {/* Bloque derecho: estadísticas */}
          <div
            style={{
              background: '#fff',
              border: '1px solid #e2e8f0',
              borderRadius: '10px',
              padding: '10px 18px',
              minWidth: '220px',
              textAlign: 'right',
              WebkitPrintColorAdjust: 'exact',
              printColorAdjust: 'exact',
            } as React.CSSProperties}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#64748b', marginBottom: '4px' }}>
              <span>Artículos en catálogo:</span>
              <strong style={{ color: '#1e293b' }}>{sortedProducts.length} productos</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#64748b', marginBottom: '4px' }}>
              <span>Unidades en existencia:</span>
              <strong style={{ color: '#1e293b' }}>
                {sortedProducts.reduce((acc, p) => acc + Number(p.stock), 0)} uds.
              </strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#64748b', marginBottom: '8px' }}>
              <span>Valor de costo (compra):</span>
              <strong style={{ color: '#1e293b' }}>
                {formatCurrency(sortedProducts.reduce((acc, p) => acc + (Number(p.cost_price) * Number(p.stock)), 0), activeBusiness?.currency)}
              </strong>
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '12px',
                fontWeight: 900,
                color: '#fff',
                background: activePrintColor.gradient,
                WebkitPrintColorAdjust: 'exact',
                printColorAdjust: 'exact',
                borderRadius: '7px',
                padding: '6px 10px',
              } as React.CSSProperties}
            >
              <span>VALOR TOTAL VENTA:</span>
              <span style={{ color: '#ffffff' }}>
                {formatCurrency(sortedProducts.reduce((acc, p) => acc + (Number(p.sale_price) * Number(p.stock)), 0), activeBusiness?.currency)}
              </span>
            </div>
          </div>
        </div>

        {/* Nota al pie */}
        <div style={{ textAlign: 'center', fontSize: '9px', color: '#94a3b8', padding: '8px 0 4px', borderTop: '1px solid #e2e8f0' }}>
          Catálogo y lista de precios emitido por el Sistema Komerz POS · Calidad y Precios Garantizados
        </div>
      </div>

      {/* MODAL: DETALLE DEL PRODUCTO (OJITO EN STOCK) */}
      {detailProduct && (
        <Modal
          isOpen={Boolean(detailProduct)}
          onClose={() => setDetailProduct(null)}
          className="max-w-md p-0 overflow-hidden shadow-2xl"
        >
          <div className="bg-gradient-to-r from-slate-900 to-slate-800 px-5 py-4 text-white flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Eye className="w-5 h-5 text-emerald-400" />
              <div>
                <h3 className="text-sm font-black">Detalle del Producto</h3>
                <p className="text-[10px] text-slate-300">{detailProduct.sku || detailProduct.barcode || 'Información completa'}</p>
              </div>
            </div>
            <button type="button" onClick={() => setDetailProduct(null)} className="text-white/70 hover:text-white cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-5 space-y-4 bg-white dark:bg-zinc-900">
            {detailProduct.image_url ? (
              <div className="w-full rounded-2xl bg-slate-50 dark:bg-zinc-800/70 border border-slate-200 dark:border-zinc-700 p-2 flex items-center justify-center">
                <img
                  src={detailProduct.image_url}
                  alt={detailProduct.name}
                  className="max-h-64 w-auto max-w-full object-contain rounded-xl"
                />
              </div>
            ) : null}
            <div className="flex items-center gap-3.5">
              {!detailProduct.image_url && (
                <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-zinc-800 flex items-center justify-center text-slate-400 flex-shrink-0">
                  <Package className="w-7 h-7" />
                </div>
              )}
              <div className="min-w-0">
                <h4 className="text-base font-black text-slate-900 dark:text-white leading-tight">{detailProduct.name}</h4>
                <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                  <span className="text-lg font-black font-mono text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(detailProduct.sale_price, currency)}
                  </span>
                  {detailProduct.unit && (
                    <span className="px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-[10px] font-black">
                      {detailProduct.unit}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700 text-xs">
              <span className="block text-[10px] font-black uppercase text-slate-400 mb-1.5">Descripción / Detalles</span>
              <ComboDetailsList product={detailProduct} allProducts={products} />
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-200/70 dark:border-zinc-700/60">
                <span className="block text-[10px] font-black uppercase text-slate-400">Stock Actual</span>
                <span className="font-black font-mono text-slate-900 dark:text-zinc-100">{detailProduct.stock} {detailProduct.unit || 'UND'}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-200/70 dark:border-zinc-700/60">
                <span className="block text-[10px] font-black uppercase text-slate-400">Stock Mínimo</span>
                <span className="font-black font-mono text-slate-900 dark:text-zinc-100">{detailProduct.min_stock ?? 5}</span>
              </div>
              {!isCashier && (
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-200/70 dark:border-zinc-700/60">
                  <span className="block text-[10px] font-black uppercase text-slate-400">Precio de Compra</span>
                  <span className="font-bold font-mono text-slate-700 dark:text-zinc-300">{formatCurrency(detailProduct.cost_price, currency)}</span>
                </div>
              )}
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-200/70 dark:border-zinc-700/60">
                <span className="block text-[10px] font-black uppercase text-slate-400">Código de Barras</span>
                <span className="font-bold font-mono text-slate-700 dark:text-zinc-300">{detailProduct.barcode || '—'}</span>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setDetailProduct(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-black rounded-xl cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ======================================================== */}
      {/* MODAL HORIZONTAL: REGISTRAR NUEVO PRODUCTO              */}
      {/* ======================================================== */}
      {isModalOpen && (
        <Modal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title="Registrar Nuevo Producto"
          className="max-w-4xl"
        >
          {getSpecializedModulesForBusiness(activeBusiness?.business_type).production && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 text-xs text-emerald-800 dark:text-emerald-200 flex items-center justify-between gap-2 flex-wrap">
              <span>
                💡 ¿Es un <strong>insumo o materia prima</strong> que no se vende directo? Regístralo en <strong>Producción → Materia Prima</strong> para que no salga en Caja ni en QR.
              </span>
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 text-xs text-rose-700 font-bold">
              {error}
            </div>
          )}

          <form onSubmit={handleCreateProduct} className="p-2 sm:p-3 space-y-5">
            {/* Disposición Horizontal en 2 Columnas */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
              
              {/* COLUMNA IZQUIERDA: FOTO Y CAJA DE PRECIOS */}
              <div className="space-y-4">
                {/* 1. Foto del Producto desde Dispositivo */}
                <div>
                  <label className="block text-xs font-black text-slate-800 dark:text-zinc-200 mb-2">
                    Foto del Producto (Desde dispositivo)
                  </label>
                  <div className="flex items-center gap-3.5">
                    <div className="w-24 h-24 rounded-2xl border-2 border-dashed border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-850 flex items-center justify-center overflow-hidden flex-shrink-0 relative group shadow-inner">
                      {productImage ? (
                        <>
                          <img src={productImage} alt="Preview" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setProductImage(null)}
                            className="absolute inset-0 bg-black/60 text-white flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-[10px] font-bold cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4 mb-0.5" />
                            Quitar
                          </button>
                        </>
                      ) : (
                        <ImageIcon className="w-8 h-8 text-slate-300 dark:text-zinc-600" />
                      )}
                    </div>

                    <div className="flex-1 space-y-1.5">
                      <input
                        type="file"
                        ref={fileInputRef}
                        accept="image/png, image/jpeg, image/webp"
                        onChange={handleImageFileChange}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-4 py-2.5 rounded-xl border-2 border-slate-300 dark:border-zinc-700 hover:border-emerald-600 text-slate-700 dark:text-zinc-200 text-xs font-black flex items-center gap-2 bg-white dark:bg-zinc-800 transition-all cursor-pointer shadow-xs active:scale-95"
                      >
                        <Upload className="w-4 h-4 text-emerald-600" />
                        <span>Cargar Imagen</span>
                      </button>
                      <p className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 leading-tight">
                        PNG, JPG o WEBP (se optimiza automáticamente).
                      </p>
                    </div>
                  </div>
                </div>

                {/* 2. Caja Agrupada de Moneda y Precios */}
                <div className="rounded-2xl border-2 border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-850/60 p-4 space-y-3.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs font-black text-slate-800 dark:text-zinc-200">
                      Moneda del Producto
                    </span>
                    <span className="px-3 py-1 rounded-lg text-xs font-black bg-emerald-600 text-white">
                      {currency === 'BOB' ? '🇧🇴 Bs (Bolivianos)' : currency === 'USD' ? '💵 $ (Dólares)' : currency === 'ARS' ? '🇦🇷 $ (Pesos Arg.)' : currency === 'COP' ? '🇨🇴 $ (Pesos Col.)' : currency === 'PEN' ? '🇵🇪 S/ (Soles)' : currency === 'MXN' ? '🇲🇽 $ (Pesos Mex.)' : currency === 'CLP' ? '🇨🇱 $ (Pesos Chi.)' : `${currency}`}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-black text-slate-700 dark:text-zinc-300 mb-1">
                        Precio Compra ({currency === 'BOB' ? 'Bs' : currency === 'USD' ? '$' : currency}) <span className="font-normal text-[10px] text-slate-400">(Opcional)</span>
                      </label>
                      <input
                        type="number"
                        step="any"
                        placeholder="0.00"
                        value={costPrice}
                        onChange={(e) => setCostPrice(e.target.value)}
                        className="w-full bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 text-xs font-bold rounded-xl border border-slate-300 dark:border-zinc-700 px-3 py-2.5 focus:outline-none focus:border-emerald-600"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-black text-slate-700 dark:text-zinc-300 mb-1">
                        Precio Venta ({currency === 'BOB' ? 'Bs' : currency === 'USD' ? '$' : currency}) *
                      </label>
                      <input
                        type="number"
                        step="any"
                        required
                        placeholder="0.00"
                        value={salePrice}
                        onChange={(e) => setSalePrice(e.target.value)}
                        className="w-full bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 text-xs font-black rounded-xl border-2 border-emerald-300 dark:border-emerald-800 px-3 py-2.5 focus:outline-none focus:border-emerald-600 text-emerald-700 dark:text-emerald-300"
                      />
                    </div>
                  </div>
                </div>

                {/* Categoría y Fecha de Vencimiento */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-black text-slate-800 dark:text-zinc-200 mb-1">
                      Categoría (Opcional)
                    </label>
                    <select
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 text-xs font-bold rounded-xl border border-slate-300 dark:border-zinc-700 p-2.5"
                    >
                      <option value="">Selecciona una categoría...</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-black text-slate-800 dark:text-zinc-200 mb-1">
                      Fecha de Vencimiento (opcional)
                    </label>
                    <input
                      type="date"
                      value={expirationDate}
                      onChange={(e) => setExpirationDate(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 text-xs font-bold rounded-xl border border-slate-300 dark:border-zinc-700 px-3 py-2.5 focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                </div>

                {/* Stock Inicial y Stock Mínimo */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-black text-slate-800 dark:text-zinc-200 mb-1">
                      Stock Inicial
                    </label>
                    <input
                      type="number"
                      min="0"
                      placeholder="0"
                      value={stock}
                      onChange={(e) => setStock(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 text-xs font-bold rounded-xl border border-slate-300 dark:border-zinc-700 px-3 py-2.5 focus:outline-none focus:border-emerald-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-black text-slate-800 dark:text-zinc-200 mb-1">
                      Stock Mínimo
                    </label>
                    <input
                      type="number"
                      min="0"
                      placeholder="5"
                      value={minStock}
                      onChange={(e) => setMinStock(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 text-xs font-bold rounded-xl border border-slate-300 dark:border-zinc-700 px-3 py-2.5 focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                </div>
              </div>

              {/* COLUMNA DERECHA: CÓDIGO DE BARRAS, SKU, NOMBRE, DESCRIPCIÓN Y UNIDAD */}
              <div className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-black text-slate-800 dark:text-zinc-200 mb-1.5">
                      Código de Barras <span className="font-normal text-[10px] text-slate-400">(Escaneado)</span>
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={barcode}
                        onChange={(e) => setBarcode(e.target.value)}
                        placeholder="Ej: 7771214001109"
                        className="w-full bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 text-xs font-bold rounded-xl border border-slate-300 dark:border-zinc-700 px-3 py-2.5 focus:outline-none focus:border-emerald-600 font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => setCameraTarget('create')}
                        className="w-9 h-9 rounded-xl bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center shadow-sm shadow-blue-600/25 transition-all cursor-pointer active:scale-95 flex-shrink-0"
                        title="Escanear código de barras con cámara"
                      >
                        <Camera className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-black text-slate-800 dark:text-zinc-200">
                        SKU Interno
                      </label>
                      <button
                        type="button"
                        onClick={generateSkuCode}
                        className="text-[11px] font-black text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Dices className="w-3.5 h-3.5" />
                        <span>Generar</span>
                      </button>
                    </div>
                    <input
                      type="text"
                      value={sku}
                      onChange={(e) => setSku(e.target.value)}
                      placeholder="PROD-3400"
                      className="w-full bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 text-xs font-bold rounded-xl border border-slate-300 dark:border-zinc-700 px-3 py-2.5 focus:outline-none focus:border-emerald-600 font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-800 dark:text-zinc-200 mb-1">
                    Nombre del Producto *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={unitConfig.namePlaceholder}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 text-xs font-bold rounded-xl border border-slate-300 dark:border-zinc-700 px-3 py-2.5 focus:outline-none focus:border-emerald-600"
                  />
                </div>

                <ClothingVariantsSelector
                  businessId={activeBusiness?.id}
                  kind={unitConfig.kind}
                  variants={productVariants}
                  model={clothingModel}
                  onChangeVariants={setProductVariants}
                  onChangeModel={setClothingModel}
                />

                {unitConfig.kind === 'hardware' && (
                  <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/50">
                    <label className="block text-[10px] font-black uppercase text-amber-800 dark:text-amber-300 mb-1">
                      Rendimiento m² por Caja (Opcional · para cerámica/pisos)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="Ej. 1.44"
                      value={m2PerBox}
                      onChange={(e) => setM2PerBox(e.target.value)}
                      className="w-full bg-white dark:bg-zinc-800 text-xs font-bold rounded-lg border border-amber-200 dark:border-zinc-700 px-3 py-2"
                    />
                  </div>
                )}

                {unitConfig.kind === 'pharmacy' && (
                  <div className="p-3 rounded-xl bg-teal-50/70 dark:bg-teal-950/20 border border-teal-200 dark:border-teal-800/50 grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[10px] font-black uppercase text-teal-800 dark:text-teal-300 mb-1">Principio Activo</label>
                      <input type="text" placeholder="Ej. Paracetamol" value={activeIngredient} onChange={(e) => setActiveIngredient(e.target.value)} className="w-full bg-white dark:bg-zinc-800 text-xs font-bold rounded-lg border border-teal-200 dark:border-zinc-700 px-2.5 py-2" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-black uppercase text-teal-800 dark:text-teal-300 mb-1">N° de Lote</label>
                      <input type="text" placeholder="Ej. LOT-2026A" value={batchNumber} onChange={(e) => setBatchNumber(e.target.value)} className="w-full bg-white dark:bg-zinc-800 text-xs font-bold rounded-lg border border-teal-200 dark:border-zinc-700 px-2.5 py-2 font-mono" />
                    </div>
                  </div>
                )}

                {(unitConfig.kind === 'minimarket' || unitConfig.kind === 'general') && (
                  <div className="p-3 rounded-xl bg-blue-50/70 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800/50 grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[10px] font-black uppercase text-blue-800 dark:text-blue-300 mb-1">Cant. Mayorista (desde)</label>
                      <input type="number" min="1" step="1" placeholder="Ej. 6" value={wholesaleMinQty} onChange={(e) => setWholesaleMinQty(e.target.value)} className="w-full bg-white dark:bg-zinc-800 text-xs font-bold rounded-lg border border-blue-200 dark:border-zinc-700 px-2.5 py-2 font-mono" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-black uppercase text-blue-800 dark:text-blue-300 mb-1">Precio Mayorista (Bs)</label>
                      <input type="number" min="0" step="0.01" placeholder="Ej. 8.50" value={wholesalePrice} onChange={(e) => setWholesalePrice(e.target.value)} className="w-full bg-white dark:bg-zinc-800 text-xs font-bold rounded-lg border border-blue-200 dark:border-zinc-700 px-2.5 py-2 font-mono" />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-black text-slate-800 dark:text-zinc-200 mb-1">
                    Descripción <span className="font-normal text-[10px] text-slate-400">(Opcional)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Detalles breves del artículo (ej. medidas, marca, material)"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 text-xs font-bold rounded-xl border border-slate-300 dark:border-zinc-700 px-3 py-2.5 focus:outline-none focus:border-emerald-600"
                  />
                </div>

                <UnitSelector
                  businessId={activeBusiness?.id}
                  businessType={activeBusiness?.business_type}
                  value={unit}
                  onChange={setUnit}
                />
              </div>
            </div>

            {/* BOTONES INFERIORES */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t-2 border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-6 py-2.5 rounded-2xl border-2 border-slate-300 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 font-bold hover:bg-slate-100 text-xs transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-8 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-wider shadow-lg shadow-emerald-600/30 transition-all cursor-pointer active:scale-95 disabled:opacity-50"
              >
                {saving ? 'Guardando...' : 'Guardar Producto'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* ======================================================== */}
      {/* MODAL HORIZONTAL: EDITAR PRODUCTO                        */}
      {/* ======================================================== */}
      {editingProduct && (
        <Modal
          isOpen={Boolean(editingProduct)}
          onClose={() => setEditingProduct(null)}
          title={`Editar Producto: ${editingProduct.name}`}
          className="max-w-4xl"
        >
          {getSpecializedModulesForBusiness(activeBusiness?.business_type).production && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 text-xs text-emerald-800 dark:text-emerald-200 flex items-center justify-between gap-2 flex-wrap">
              <span>¿Este artículo es un insumo que solo usas para producir y no se vende directo?</span>
              <button
                type="button"
                onClick={async () => {
                  if (!editingProduct) return;
                  const nextDesc = markAsRawMaterialDescription(editingProduct.description);
                  const { error: mvErr } = await supabase
                    .from('products')
                    .update({ description: nextDesc })
                    .eq('id', editingProduct.id);
                  if (mvErr) {
                    appNotify(mvErr.message || 'No se pudo mover a Materia Prima', 'error');
                    return;
                  }
                  appNotify(`"${editingProduct.name}" movido a Materia Prima`, 'success');
                  const movedId = editingProduct.id;
                  setEditingProduct(null);
                  setProducts((prev) => prev.filter((item) => item.id !== movedId));
                }}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-black cursor-pointer"
              >
                Mover a Materia Prima
              </button>
            </div>
          )}

          {editError && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 text-xs text-rose-700 font-bold">
              {editError}
            </div>
          )}

          <form onSubmit={handleUpdateProduct} className="p-2 sm:p-3 space-y-5">
            {/* Disposición Horizontal en 2 Columnas */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
              
              {/* COLUMNA IZQUIERDA: FOTO Y CAJA DE PRECIOS */}
              <div className="space-y-4">
                {/* 1. Foto del Producto */}
                <div>
                  <label className="block text-xs font-black text-slate-800 dark:text-zinc-200 mb-2">
                    Foto del Producto (Desde dispositivo)
                  </label>
                  <div className="flex items-center gap-3.5">
                    <div className="w-24 h-24 rounded-2xl border-2 border-dashed border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-850 flex items-center justify-center overflow-hidden flex-shrink-0 relative group shadow-inner">
                      {editProductImage ? (
                        <>
                          <img src={editProductImage} alt="Preview" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setEditProductImage(null)}
                            className="absolute inset-0 bg-black/60 text-white flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-[10px] font-bold cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4 mb-0.5" />
                            Quitar
                          </button>
                        </>
                      ) : (
                        <ImageIcon className="w-8 h-8 text-slate-300 dark:text-zinc-600" />
                      )}
                    </div>

                    <div className="flex-1 space-y-1.5">
                      <input
                        type="file"
                        ref={editFileInputRef}
                        accept="image/png, image/jpeg, image/webp"
                        onChange={handleEditImageFileChange}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => editFileInputRef.current?.click()}
                        className="px-4 py-2.5 rounded-xl border-2 border-slate-300 dark:border-zinc-700 hover:border-emerald-600 text-slate-700 dark:text-zinc-200 text-xs font-black flex items-center gap-2 bg-white dark:bg-zinc-800 transition-all cursor-pointer shadow-xs active:scale-95"
                      >
                        <Upload className="w-4 h-4 text-emerald-600" />
                        <span>Cambiar Imagen</span>
                      </button>
                      <p className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 leading-tight">
                        PNG, JPG o WEBP (se optimiza automáticamente).
                      </p>
                    </div>
                  </div>
                </div>

                {/* 2. Caja Agrupada de Moneda y Precios */}
                <div className="rounded-2xl border-2 border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-855/60 p-4 space-y-3.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs font-black text-slate-800 dark:text-zinc-200">
                      Moneda del Producto
                    </span>
                    <span className="px-3 py-1 rounded-lg text-xs font-black bg-emerald-600 text-white">
                      {currency === 'BOB' ? '🇧🇴 Bs (Bolivianos)' : currency === 'USD' ? '💵 $ (Dólares)' : currency === 'ARS' ? '🇦🇷 $ (Pesos Arg.)' : currency === 'COP' ? '🇨🇴 $ (Pesos Col.)' : currency === 'PEN' ? '🇵🇪 S/ (Soles)' : currency === 'MXN' ? '🇲🇽 $ (Pesos Mex.)' : currency === 'CLP' ? '🇨🇱 $ (Pesos Chi.)' : `${currency}`}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-black text-slate-700 dark:text-zinc-300 mb-1">
                        Precio Compra ({currency === 'BOB' ? 'Bs' : currency === 'USD' ? '$' : currency}) <span className="font-normal text-[10px] text-slate-400">(Opcional)</span>
                      </label>
                      <input
                        type="number"
                        step="any"
                        placeholder="0.00"
                        value={editCostPrice}
                        onChange={(e) => setEditCostPrice(e.target.value)}
                        className="w-full bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 text-xs font-bold rounded-xl border border-slate-300 dark:border-zinc-700 px-3 py-2.5 focus:outline-none focus:border-emerald-600"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-black text-slate-700 dark:text-zinc-300 mb-1">
                        Precio Venta ({currency === 'BOB' ? 'Bs' : currency === 'USD' ? '$' : currency}) *
                      </label>
                      <input
                        type="number"
                        step="any"
                        required
                        placeholder="0.00"
                        value={editSalePrice}
                        onChange={(e) => setEditSalePrice(e.target.value)}
                        className="w-full bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 text-xs font-black rounded-xl border-2 border-emerald-300 dark:border-emerald-800 px-3 py-2.5 focus:outline-none focus:border-emerald-600 text-emerald-700 dark:text-emerald-300"
                      />
                    </div>
                  </div>
                </div>

                {/* Categoría y Fecha de Vencimiento */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-black text-slate-800 dark:text-zinc-200 mb-1">
                      Categoría (Opcional)
                    </label>
                    <select
                      value={editCategoryId}
                      onChange={(e) => setEditCategoryId(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 text-xs font-bold rounded-xl border border-slate-300 dark:border-zinc-700 p-2.5"
                    >
                      <option value="">Selecciona una categoría...</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-black text-slate-800 dark:text-zinc-200 mb-1">
                      Fecha de Vencimiento (opcional)
                    </label>
                    <input
                      type="date"
                      value={editExpirationDate}
                      onChange={(e) => setEditExpirationDate(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 text-xs font-bold rounded-xl border border-slate-300 dark:border-zinc-700 px-3 py-2.5 focus:outline-none focus:border-emerald-600 font-bold"
                    />
                  </div>
                </div>

                {/* Stock Actual y Stock Mínimo */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-black text-slate-800 dark:text-zinc-200 mb-1">
                      Stock Actual
                    </label>
                    <input
                      type="number"
                      min="0"
                      placeholder="0"
                      value={editStock}
                      onChange={(e) => setEditStock(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 text-xs font-bold rounded-xl border border-slate-300 dark:border-zinc-700 px-3 py-2.5 focus:outline-none focus:border-emerald-600 font-black text-emerald-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-black text-slate-800 dark:text-zinc-200 mb-1">
                      Stock Mínimo
                    </label>
                    <input
                      type="number"
                      min="0"
                      placeholder="5"
                      value={editMinStock}
                      onChange={(e) => setEditMinStock(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 text-xs font-bold rounded-xl border border-slate-300 dark:border-zinc-700 px-3 py-2.5 focus:outline-none focus:border-emerald-600 font-bold"
                    />
                  </div>
                </div>
              </div>

              {/* COLUMNA DERECHA: SKU, NOMBRE, DESCRIPCIÓN Y STOCK */}
              <div className="space-y-3.5">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-black text-slate-800 dark:text-zinc-200">
                      Código de Barra / SKU
                    </label>
                    <button
                      type="button"
                      onClick={() => setEditSku(`PROD-${Math.floor(1000 + Math.random() * 9000)}`)}
                      className="text-[11px] font-black text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Dices className="w-3.5 h-3.5" />
                      <span>Generar nuevo</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    value={editSku}
                    onChange={(e) => setEditSku(e.target.value)}
                    placeholder="PROD-3400"
                    className="w-full bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 text-xs font-bold rounded-xl border border-slate-300 dark:border-zinc-700 px-3 py-2.5 focus:outline-none focus:border-emerald-600 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-800 dark:text-zinc-200 mb-1">
                    Nombre del Producto *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={unitConfig.namePlaceholder}
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 text-xs font-bold rounded-xl border border-slate-300 dark:border-zinc-700 px-3 py-2.5 focus:outline-none focus:border-emerald-600"
                  />
                </div>

                <ClothingVariantsSelector
                  businessId={activeBusiness?.id}
                  kind={unitConfig.kind}
                  variants={editProductVariants}
                  model={editClothingModel}
                  onChangeVariants={setEditProductVariants}
                  onChangeModel={setEditClothingModel}
                />

                {unitConfig.kind === 'hardware' && (
                  <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/50">
                    <label className="block text-[10px] font-black uppercase text-amber-800 dark:text-amber-300 mb-1">
                      Rendimiento m² por Caja (Opcional)
                    </label>
                    <input type="number" step="0.01" min="0" placeholder="Ej. 1.44" value={editM2PerBox} onChange={(e) => setEditM2PerBox(e.target.value)} className="w-full bg-white dark:bg-zinc-800 text-xs font-bold rounded-lg border border-amber-200 dark:border-zinc-700 px-3 py-2" />
                  </div>
                )}

                {unitConfig.kind === 'pharmacy' && (
                  <div className="p-3 rounded-xl bg-teal-50/70 dark:bg-teal-950/20 border border-teal-200 dark:border-teal-800/50 grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[10px] font-black uppercase text-teal-800 dark:text-teal-300 mb-1">Principio Activo</label>
                      <input type="text" placeholder="Ej. Paracetamol" value={editActiveIngredient} onChange={(e) => setEditActiveIngredient(e.target.value)} className="w-full bg-white dark:bg-zinc-800 text-xs font-bold rounded-lg border border-teal-200 dark:border-zinc-700 px-2.5 py-2" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-black uppercase text-teal-800 dark:text-teal-300 mb-1">N° de Lote</label>
                      <input type="text" placeholder="Ej. LOT-2026A" value={editBatchNumber} onChange={(e) => setEditBatchNumber(e.target.value)} className="w-full bg-white dark:bg-zinc-800 text-xs font-bold rounded-lg border border-teal-200 dark:border-zinc-700 px-2.5 py-2 font-mono" />
                    </div>
                  </div>
                )}

                {(unitConfig.kind === 'minimarket' || unitConfig.kind === 'general') && (
                  <div className="p-3 rounded-xl bg-blue-50/70 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800/50 grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[10px] font-black uppercase text-blue-800 dark:text-blue-300 mb-1">Cant. Mayorista</label>
                      <input type="number" min="1" step="1" placeholder="Ej. 6" value={editWholesaleMinQty} onChange={(e) => setEditWholesaleMinQty(e.target.value)} className="w-full bg-white dark:bg-zinc-800 text-xs font-bold rounded-lg border border-blue-200 dark:border-zinc-700 px-2.5 py-2 font-mono" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-black uppercase text-blue-800 dark:text-blue-300 mb-1">Precio Mayorista</label>
                      <input type="number" min="0" step="0.01" placeholder="Ej. 8.50" value={editWholesalePrice} onChange={(e) => setEditWholesalePrice(e.target.value)} className="w-full bg-white dark:bg-zinc-800 text-xs font-bold rounded-lg border border-blue-200 dark:border-zinc-700 px-2.5 py-2 font-mono" />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-black text-slate-800 dark:text-zinc-200 mb-1">
                    Descripción <span className="font-normal text-[10px] text-slate-400">(Opcional)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Detalles breves del artículo (ej. medidas, marca, material)"
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 text-xs font-bold rounded-xl border border-slate-300 dark:border-zinc-700 px-3 py-2.5 focus:outline-none focus:border-emerald-600"
                  />
                </div>

                <UnitSelector
                  businessId={activeBusiness?.id}
                  businessType={activeBusiness?.business_type}
                  value={editUnit}
                  onChange={setEditUnit}
                />

                <div>
                  <label className="block text-xs font-black text-slate-800 dark:text-zinc-200 mb-1">
                    Código de Barra Alternativo <span className="font-normal text-[10px] text-slate-400">(Opcional)</span>
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      placeholder="Código EAN / UPC numérico"
                      value={editBarcode}
                      onChange={(e) => setEditBarcode(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 text-xs font-bold rounded-xl border border-slate-300 dark:border-zinc-700 px-3 py-2.5 focus:outline-none focus:border-emerald-600 font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setCameraTarget('edit')}
                      className="w-9 h-9 rounded-xl bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center shadow-sm shadow-blue-600/25 transition-all cursor-pointer active:scale-95 flex-shrink-0"
                      title="Escanear código de barras con cámara"
                    >
                      <Camera className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* BOTONES INFERIORES */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t-2 border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="px-6 py-2.5 rounded-2xl border-2 border-slate-300 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 font-bold hover:bg-slate-100 text-xs transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={updating}
                className="px-8 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-black text-xs uppercase tracking-wider shadow-lg shadow-blue-600/30 transition-all cursor-pointer active:scale-95 disabled:opacity-50"
              >
                {updating ? 'Actualizando...' : 'Actualizar Producto'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal cámara para escaneo móvil */}
      <BarcodeCameraModal
        isOpen={isCameraOpen}
        onClose={() => setCameraTarget(null)}
        onScan={(code) => {
          const target = cameraTarget || 'search';
          setCameraTarget(null);
          handleModalCameraScan(code, target);
        }}
        title={
          cameraTarget === 'create'
            ? 'Escanear → Nuevo Producto'
            : cameraTarget === 'edit'
            ? 'Escanear → Editar Producto'
            : 'Escanear → Producto'
        }
      />

      <PlanLimitModal
        isOpen={limitModalOpen}
        onClose={() => setLimitModalOpen(false)}
        resourceLabel="productos"
        currentCount={products.length}
        maxAllowed={planLimits.maxProducts}
        limits={planLimits}
      />

      {/* Modal Alerta de Vencimiento / Caducidad */}
      {expirationAlertProduct &&
        (() => {
          const info = getExpirationInfo(expirationAlertProduct.expiration_date);
          const expired = info.status === 'expired';
          return createPortal(
            <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
              <div className="w-full max-w-sm bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-3xl shadow-2xl overflow-hidden">
                <div
                  className={`px-5 py-4 text-white flex items-center justify-between ${
                    expired
                      ? 'bg-gradient-to-r from-rose-600 to-red-600'
                      : 'bg-gradient-to-r from-amber-500 to-orange-600'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {expired ? <AlertTriangle className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-wider text-white/85">
                        Alerta de Caducidad
                      </p>
                      <h3 className="text-base font-black leading-tight">
                        {expired ? 'Producto Vencido' : 'Producto por Vencer'}
                      </h3>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setExpirationAlertProduct(null)}
                    className="w-8 h-8 rounded-full bg-black/20 hover:bg-black/35 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-5 space-y-4">
                  <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-zinc-800/80 border border-slate-200/80 dark:border-zinc-700 space-y-1">
                    <p className="text-sm font-black text-slate-900 dark:text-white">
                      {expirationAlertProduct.name}
                    </p>
                    <p className="text-xs font-bold text-slate-500 dark:text-zinc-400 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      Fecha de vencimiento: <span className="text-slate-900 dark:text-white">{info.formatted}</span>
                    </p>
                  </div>

                  <p className={`text-xs font-bold leading-relaxed ${expired ? 'text-rose-600 dark:text-rose-400' : 'text-amber-600 dark:text-amber-400'}`}>
                    {expired
                      ? `Este producto ya está vencido desde hace ${info.days} ${info.days === 1 ? 'día' : 'días'}. Te recomendamos retirarlo del stock o actualizar el lote.`
                      : info.days === 0
                      ? '¡Atención! La fecha de caducidad de este producto vence hoy mismo.'
                      : `La fecha de caducidad está por vencerse en ${info.days} ${info.days === 1 ? 'día' : 'días'}.`}
                  </p>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setExpirationAlertProduct(null)}
                      className="flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 text-xs font-black cursor-pointer"
                    >
                      Entendido
                    </button>
                    {!isCashier && (
                      <button
                        type="button"
                        onClick={() => {
                          const prod = expirationAlertProduct;
                          setExpirationAlertProduct(null);
                          handleOpenEdit(prod);
                        }}
                        className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-black cursor-pointer"
                      >
                        Editar Producto
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>,
            document.body
          );
        })()}
    </div>
  );
};
