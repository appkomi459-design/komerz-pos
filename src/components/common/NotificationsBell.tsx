import React, { useState, useEffect, useRef } from 'react';
import { Bell, CheckCheck, Megaphone, Clock, X, Info } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useBusiness } from '@/contexts/BusinessContext';
import { formatDate } from '@/utils/formatters';

interface AdminNotification {
  id: string;
  title: string;
  message: string;
  target: 'all' | 'clients' | 'users';
  created_at: string;
}

const READ_EXPIRY_MS = 24 * 60 * 60 * 1000;
const READ_MAP_KEY = 'komi_read_notifications_at';
const LEGACY_READ_KEY = 'komi_read_notifications';
const SUPPORT_NOTICE_ID = 'komerz_support_phone_59178447652';

const BUILTIN_OWNER_SUPPORT_NOTICE: AdminNotification = {
  id: SUPPORT_NOTICE_ID,
  title: '📲 Nuevo número oficial de Soporte y Sugerencias',
  message:
    '¡Hola! Actualizamos nuestro número oficial de WhatsApp para tus consultas, soporte y sugerencias en Komerz POS: +591 78447652.\nTambién puedes escribirnos directo desde el botón verde "Soporte" arriba junto a la campanita.',
  target: 'all',
  created_at: '2026-12-31T20:00:00.000Z',
};

export const NotificationsBell: React.FC = () => {
  const { subscription, currentRole } = useBusiness();
  const [allNotifications, setAllNotifications] = useState<AdminNotification[]>([]);
  const [readMap, setReadMap] = useState<Record<string, number>>(() => {
    try {
      const rawMap = localStorage.getItem(READ_MAP_KEY);
      const parsedMap: Record<string, number> = rawMap ? JSON.parse(rawMap) : {};
      const legacyRaw = localStorage.getItem(LEGACY_READ_KEY);
      if (legacyRaw) {
        const legacyIds: string[] = JSON.parse(legacyRaw);
        const now = Date.now();
        legacyIds.forEach((id) => {
          if (!parsedMap[id]) parsedMap[id] = now;
        });
      }
      return parsedMap;
    } catch {
      return {};
    }
  });
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Determinar tipo de cuenta (cliente de pago vs usuario de prueba/free)
  const isPaying = subscription && subscription.status === 'active' && subscription.plan?.code !== 'free';

  const persistReadMap = (next: Record<string, number>) => {
    setReadMap(next);
    try {
      localStorage.setItem(READ_MAP_KEY, JSON.stringify(next));
      localStorage.setItem(LEGACY_READ_KEY, JSON.stringify(Object.keys(next)));
    } catch (e) {
      console.error(e);
    }
  };

  // Combinar avisos de Supabase + aviso oficial del nuevo número (solo para Propietarios)
  const combinedNotifications =
    currentRole === 'owner'
      ? [
          BUILTIN_OWNER_SUPPORT_NOTICE,
          ...allNotifications.filter((n) => n.id !== SUPPORT_NOTICE_ID),
        ]
      : allNotifications;

  // Ocultar automáticamente las notificaciones leídas hace 24 horas o más
  const visibleNotifications = combinedNotifications.filter((n) => {
    const readAt = readMap[n.id];
    if (!readAt) return true;
    return nowMs - readAt < READ_EXPIRY_MS;
  });

  const unreadIds = visibleNotifications
    .filter((n) => !readMap[n.id])
    .map((n) => n.id);

  const fetchNotifications = async () => {
    try {
      const { data, error } = await supabase
        .from('admin_notifications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) throw error;

      if (data) {
        // Filtrar según el target (all, clients, users)
        const relevant = (data as AdminNotification[]).filter((n) => {
          if (n.target === 'all') return true;
          if (n.target === 'clients' && isPaying) return true;
          if (n.target === 'users' && !isPaying) return true;
          return false;
        });

        setAllNotifications(relevant);
        setNowMs(Date.now());
      }
    } catch (err) {
      console.error('Error fetching admin notifications:', err);
    }
  };

  useEffect(() => {
    fetchNotifications();

    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 60 * 1000);

    // Suscripción en tiempo real
    const channel = supabase
      .channel('client_admin_notifs')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'admin_notifications' }, () => {
        fetchNotifications();
      })
      .subscribe();

    return () => {
      window.clearInterval(interval);
      supabase.removeChannel(channel);
    };
  }, [isPaying]);

  // Cerrar al hacer click fuera
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [open]);

  const markAllAsRead = () => {
    const now = Date.now();
    const next = { ...readMap };
    visibleNotifications.forEach((n) => {
      if (!next[n.id]) next[n.id] = now;
    });
    setNowMs(now);
    persistReadMap(next);
  };

  const markAsRead = (id: string) => {
    if (!readMap[id]) {
      const now = Date.now();
      setNowMs(now);
      persistReadMap({ ...readMap, [id]: now });
    }
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        onClick={() => setOpen(!open)}
        className="relative p-2.5 rounded-xl border border-gray-200 dark:border-zinc-800 text-gray-600 dark:text-zinc-400 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
        title="Notificaciones y avisos"
        aria-label="Notificaciones"
      >
        <Bell className="w-4 h-4" />
        {unreadIds.length > 0 && (
          <span className="absolute -top-1 -right-1 w-5 h-5 bg-emerald-600 text-white text-[10px] font-black rounded-full flex items-center justify-center animate-pulse shadow-sm">
            {unreadIds.length > 9 ? '9+' : unreadIds.length}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200 dark:border-zinc-800 shadow-2xl z-50 overflow-hidden animate-scale-in">
          {/* Header */}
          <div className="p-4 border-b border-gray-100 dark:border-zinc-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <h3 className="text-sm font-bold text-gray-900 dark:text-zinc-100">
                Avisos de Komerz
              </h3>
            </div>
            {unreadIds.length > 0 && (
              <button
                onClick={markAllAsRead}
                className="flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Marcar leídas</span>
              </button>
            )}
          </div>

          {/* List */}
          <div className="max-h-96 overflow-y-auto divide-y divide-gray-100 dark:divide-zinc-800/60">
            {visibleNotifications.length === 0 ? (
              <div className="p-8 text-center">
                <Info className="w-8 h-8 text-gray-300 dark:text-zinc-600 mx-auto mb-2" />
                <p className="text-xs font-semibold text-gray-500 dark:text-zinc-400">
                  No hay avisos pendientes
                </p>
                <p className="text-[11px] text-gray-400 dark:text-zinc-500 mt-0.5">
                  Los comunicados del administrador aparecerán aquí
                </p>
              </div>
            ) : (
              visibleNotifications.map((item) => {
                const isUnread = !readMap[item.id];
                return (
                  <div
                    key={item.id}
                    onClick={() => markAsRead(item.id)}
                    className={`p-4 transition-colors cursor-pointer ${
                      isUnread
                        ? 'bg-emerald-50/50 dark:bg-emerald-950/20 hover:bg-emerald-50 dark:hover:bg-emerald-950/30'
                        : 'hover:bg-gray-50 dark:hover:bg-zinc-800/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <div className="flex items-center gap-2">
                        {isUnread && (
                          <span className="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0" />
                        )}
                        <h4
                          className={`text-xs ${
                            isUnread
                              ? 'font-bold text-gray-950 dark:text-zinc-50'
                              : 'font-semibold text-gray-700 dark:text-zinc-300'
                          }`}
                        >
                          {item.title}
                        </h4>
                      </div>
                      <span className="text-[10px] text-gray-400 dark:text-zinc-500 flex items-center gap-1 flex-shrink-0">
                        <Clock className="w-3 h-3" />
                        {formatDate(item.created_at)}
                      </span>
                    </div>
                    <p className="text-xs text-gray-600 dark:text-zinc-400 whitespace-pre-line leading-relaxed pl-4">
                      {item.message}
                    </p>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
