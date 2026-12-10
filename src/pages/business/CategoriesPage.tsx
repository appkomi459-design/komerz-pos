import React, { useState, useEffect, useMemo } from 'react';
import { Tags, Plus, Trash2, FolderPlus, Sparkles, Check, CheckCheck } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useBusiness } from '@/contexts/BusinessContext';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import type { Category } from '@/types';
import { appNotify } from '@/utils/appNotify';
import {
  BUSINESS_TYPE_LABELS,
  getSuggestedCategoriesForBusiness,
} from '@/utils/defaultCategories';

export const CategoriesPage: React.FC = () => {
  const { activeBusiness } = useBusiness();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [selectedSuggestions, setSelectedSuggestions] = useState<string[]>([]);
  const [savingSuggestions, setSavingSuggestions] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchCategories = async () => {
    if (!activeBusiness) return;
    try {
      setLoading(true);
      const { data } = await supabase
        .from('categories')
        .select('*')
        .eq('business_id', activeBusiness.id)
        .order('created_at', { ascending: false });
      if (data) setCategories(data as Category[]);
    } catch (err) {
      console.error('Error fetching categories:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, [activeBusiness]);

  const suggestedList = useMemo(
    () => getSuggestedCategoriesForBusiness(activeBusiness?.business_type),
    [activeBusiness?.business_type]
  );

  const existingNamesSet = useMemo(
    () => new Set(categories.map((c) => c.name.trim().toLowerCase())),
    [categories]
  );

  const pendingSuggestions = useMemo(
    () => suggestedList.filter((s) => !existingNamesSet.has(s.name.trim().toLowerCase())),
    [suggestedList, existingNamesSet]
  );

  const businessLabel =
    BUSINESS_TYPE_LABELS[(activeBusiness?.business_type || 'general').toLowerCase()] ||
    'Tu Negocio';

  const toggleSuggestion = (catName: string) => {
    setSelectedSuggestions((prev) =>
      prev.includes(catName) ? prev.filter((x) => x !== catName) : [...prev, catName]
    );
  };

  const handleAddSuggestions = async (namesToAdd: string[]) => {
    if (!activeBusiness || namesToAdd.length === 0) return;
    const rows = suggestedList
      .filter(
        (s) =>
          namesToAdd.includes(s.name) &&
          !existingNamesSet.has(s.name.trim().toLowerCase())
      )
      .map((s) => ({
        business_id: activeBusiness.id,
        name: s.name,
        description: s.description,
        is_active: true,
      }));

    if (rows.length === 0) return;

    try {
      setSavingSuggestions(true);
      const { error } = await supabase.from('categories').insert(rows);
      if (error) throw error;

      setSelectedSuggestions([]);
      await fetchCategories();
      appNotify(
        `Se agregaron ${rows.length} ${rows.length === 1 ? 'categoría' : 'categorías'} a tu catálogo.`,
        'success',
        'Categorías listas'
      );
    } catch (err: any) {
      appNotify(`Error al agregar categorías: ${err?.message || 'Error'}`, 'error');
    } finally {
      setSavingSuggestions(false);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBusiness || !name.trim()) return;

    try {
      setSaving(true);
      const { error } = await supabase.from('categories').insert({
        business_id: activeBusiness.id,
        name: name.trim(),
        description: description.trim() || null,
        is_active: true,
      });

      if (error) throw error;

      setName('');
      setDescription('');
      setIsModalOpen(false);
      await fetchCategories();
      appNotify('Categoría creada correctamente.', 'success');
    } catch (err: any) {
      appNotify(`Error al crear categoría: ${err.message}`, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCategory = async (cat: Category) => {
    try {
      setDeletingId(cat.id);
      const { error } = await supabase.from('categories').delete().eq('id', cat.id);
      if (error) throw error;
      await fetchCategories();
      appNotify(`Categoría "${cat.name}" eliminada.`, 'info');
    } catch (err: any) {
      appNotify(`No se pudo eliminar la categoría: ${err?.message || 'Error'}`, 'error');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 dark:text-zinc-100 tracking-tight">
            Categorías
          </h1>
          <p className="text-xs text-gray-500 dark:text-zinc-400 mt-1">
            Organiza tus productos por rubros; las categorías que actives aparecerán como filtros en tu Catálogo QR.
          </p>
        </div>

        <Button
          onClick={() => setIsModalOpen(true)}
          size="sm"
          icon={<Plus className="w-4 h-4" />}
        >
          Nueva Categoría
        </Button>
      </div>

      {/* Categorías sugeridas según el rubro del negocio */}
      {pendingSuggestions.length > 0 && (
        <Card className="p-5 border-emerald-500/30 bg-gradient-to-br from-emerald-500/5 via-teal-500/5 to-transparent">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3.5">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center flex-shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-black text-gray-900 dark:text-zinc-100">
                  Categorías recomendadas para {businessLabel}
                </h2>
                <p className="text-xs text-gray-500 dark:text-zinc-400">
                  Selecciona las que quieras usar en tus productos y en tu Catálogo QR
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {selectedSuggestions.length > 0 && (
                <Button
                  size="sm"
                  loading={savingSuggestions}
                  onClick={() => handleAddSuggestions(selectedSuggestions)}
                  icon={<Check className="w-3.5 h-3.5" />}
                >
                  Agregar seleccionadas ({selectedSuggestions.length})
                </Button>
              )}
              <Button
                size="sm"
                variant="outline"
                loading={savingSuggestions}
                onClick={() => handleAddSuggestions(pendingSuggestions.map((s) => s.name))}
                icon={<CheckCheck className="w-3.5 h-3.5" />}
              >
                Agregar todas ({pendingSuggestions.length})
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {suggestedList.map((item) => {
              const alreadyAdded = existingNamesSet.has(item.name.trim().toLowerCase());
              const isSelected = selectedSuggestions.includes(item.name);

              return (
                <button
                  key={item.name}
                  type="button"
                  disabled={alreadyAdded || savingSuggestions}
                  onClick={() => toggleSuggestion(item.name)}
                  title={item.description}
                  className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 ${
                    alreadyAdded
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-400 cursor-default opacity-75'
                      : isSelected
                      ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm cursor-pointer'
                      : 'bg-white dark:bg-zinc-900 border-gray-200 dark:border-zinc-700 text-gray-700 dark:text-zinc-200 hover:border-emerald-500 cursor-pointer'
                  }`}
                >
                  {alreadyAdded ? (
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                  ) : isSelected ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Plus className="w-3.5 h-3.5 text-emerald-500" />
                  )}
                  <span>{item.name}</span>
                </button>
              );
            })}
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          <div className="col-span-full py-12 text-center text-xs text-gray-400">
            Cargando categorías...
          </div>
        ) : categories.length === 0 ? (
          <div className="col-span-full py-12 text-center text-gray-400 dark:text-zinc-500">
            <Tags className="w-12 h-12 mx-auto mb-2 opacity-30" />
            <p className="text-sm font-semibold">No hay categorías registradas todavía.</p>
            <p className="text-xs mt-1">
              Elige las recomendadas arriba con 1 clic o crea una categoría personalizada.
            </p>
            <Button
              onClick={() => setIsModalOpen(true)}
              size="sm"
              className="mt-4"
              icon={<FolderPlus className="w-4 h-4" />}
            >
              Crear Categoría Personalizada
            </Button>
          </div>
        ) : (
          categories.map((c) => (
            <Card key={c.id} className="p-5 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <h3 className="text-sm font-bold text-gray-900 dark:text-zinc-100 truncate">
                    {c.name}
                  </h3>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <Badge variant="emerald" size="sm">Activa</Badge>
                    <button
                      type="button"
                      disabled={deletingId === c.id}
                      onClick={() => handleDeleteCategory(c)}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer disabled:opacity-50"
                      title="Eliminar categoría"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-xs text-gray-500 dark:text-zinc-400 line-clamp-2">
                  {c.description || 'Sin descripción'}
                </p>
              </div>
            </Card>
          ))
        )}
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Crear Nueva Categoría"
      >
        <form onSubmit={handleCreateCategory} className="space-y-4">
          <Input
            label="Nombre de la Categoría *"
            placeholder="Ej. Alimentos, Ferretería, Bebidas"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-zinc-300 mb-1.5">
              Descripción
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-white dark:bg-zinc-900 text-gray-900 dark:text-zinc-100 text-sm rounded-xl border border-gray-200 dark:border-zinc-800 p-2.5 focus:outline-none focus:border-emerald-500"
              placeholder="Opcional..."
            />
          </div>

          <div className="flex justify-end gap-3 pt-3">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={saving}>
              Guardar Categoría
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
