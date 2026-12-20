import { useTranslation } from '../../context/LanguageContext';
import React, { useState, useEffect, useMemo } from 'react';
import { supabase, isSupabaseConfigured } from '../../services/supabaseClient';
import {
  MapPin,
  User,
  Calendar,
  FileText,
  Plus,
  Minus,
  Search,
  AlertCircle,
  ShoppingBag,
  ArrowRight,
  Coffee, Wine, UtensilsCrossed, Salad, PackageOpen, Layers3, ChevronDown, Wrench, ConciergeBell, Apple,
} from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext';
import { useAuth } from '../../context/AuthContext';
import {
  TABLE_OPTIONS,
  getTableLabel,
  getTableCode,
  isValidTableCode,
} from '../../utils/tableMapping';

const DIRECT_CATEGORIES = { service: 'Servis', fruit: 'Meyve' } as const;

export const NewOrderScreen: React.FC = () => {
  const { t, language } = useTranslation();
  const {
    menu,
    reservations,
    createOrder,
    setActiveTab,
    selectedReservationForOrder,
    clearReservationForOrder,
  } = useRestaurant();

  // Form State: selectedTable holds canonical table code (e.g. 'm1', 'm8', 'TW')
  const [selectedTable, setSelectedTable] = useState<string>('m1');
  const [tableExpanded, setTableExpanded] = useState(true);
  const { profile, role } = useAuth();
  const canGrantComplimentary = role === 'admin' || role === 'owner' || role === 'manager';
  const [complimentaryMenu, setComplimentaryMenu] = useState<Record<string, boolean>>({});
  const [complimentaryCustom, setComplimentaryCustom] = useState<Record<number, boolean>>({});
  const [selectedReservationCode, setSelectedReservationCode] = useState<string>('');
  const [orderNote, setOrderNote] = useState<string>('');
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [customName, setCustomName] = useState('');
  const [customPrice, setCustomPrice] = useState('');
  const [customQuantity, setCustomQuantity] = useState(1);
  const [customItems, setCustomItems] = useState<{ key: number; menu_item: string; quantity: number; fiyat: number; total: number; is_custom: true }[]>([]);
  const [customCounter, setCustomCounter] = useState(0);
  const addCustomItem = () => {
    const name = customName.trim();
    const price = Number(customPrice);
    if (!name || !customPrice.trim() || !Number.isFinite(price) || price < 0 || !Number.isInteger(customQuantity) || customQuantity < 1) {
      setValidationError(language === 'tr' ? 'Özel ürün adı, geçerli fiyat ve miktar girin.' : 'Enter a custom item name, valid price and quantity.');
      return;
    }
    setCustomItems(prev => [...prev, { key: customCounter, menu_item: name, quantity: customQuantity, fiyat: price, total: price * customQuantity, is_custom: true }]);
    setCustomCounter(n => n + 1);
    setCustomName(''); setCustomPrice(''); setCustomQuantity(1); setValidationError(null);
  };
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [stockByMenuId, setStockByMenuId] = useState<Record<string, number>>({});
  const [stockError, setStockError] = useState('');
  const [catalogStock, setCatalogStock] = useState<Record<string, number>>({});
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    let active = true;
    const loadStock = async () => {
      const {data,error} = await supabase!.from('stock_catalog').select('item_id,quantity').eq('auto_track',true).eq('on_menu',true).is('archived_at',null);
      if (!active) return;
      if (error) {setStockError(error.message);return;}
      setCatalogStock(Object.fromEntries((data || []).map(p=>[String(p.item_id),Number(p.quantity)])));
      setStockError('');
      setStockByMenuId({});
    };
    void loadStock();
    return () => { active = false; };
  }, []);

  // Menu filtering & search
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [customExpanded, setCustomExpanded] = useState(false);

  // If a reservation was preselected via Reservations tab:
  useEffect(() => {
    if (selectedReservationForOrder) {
      setSelectedReservationCode(selectedReservationForOrder.reservation_code);
      if (selectedReservationForOrder.table_number) {
        const canonicalCode = getTableCode(selectedReservationForOrder.table_number);
        if (canonicalCode && isValidTableCode(canonicalCode)) {
          setSelectedTable(canonicalCode);
          setTableExpanded(false);
        }
      }
      if (selectedReservationForOrder.notes) {
        setOrderNote(`Rezervasyon: ${selectedReservationForOrder.notes}`);
      }
    }
  }, [selectedReservationForOrder]);


  // Extract categories
  const categories = useMemo(() => {
    const set = new Set<string>();
    menu.forEach((m) => {
      if (m.category) set.add(m.category);
    });
    return ['All', ...Array.from(set).sort(), ...(menu.some(m=>!m.category)?['uncategorized']:[])];
  }, [menu]);

  const categoryLabels: Record<string, string> = language === 'tr' ? {drinks:'İçecekler',alcohol:'Alkoller',main:'Ana Yemekler',meze:'Mezeler',bundle:'Menü Paketleri',service:'Servis',fruit:'Meyve',uncategorized:'Diğer'} : {drinks:'Drinks',alcohol:'Alcohol',main:'Main dishes',meze:'Meze',bundle:'Bundles',service:'Service',fruit:'Fruit',uncategorized:'Other'};

  // Filtered menu items
  const filteredMenu = useMemo(() => {
    return menu.filter((item) => {
      const matchCat = selectedCategory !== null && (selectedCategory === 'All' || (selectedCategory === 'uncategorized' ? !item.category : item.category === selectedCategory));
      const matchSearch =
        item.item.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description?.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [menu, selectedCategory, searchQuery]);

  // Quantity controls
  const handleIncrement = (itemName: string) => {
    const product = menu.find(m=>m.item===itemName);
    if (!product || product.fiyat == null) {setValidationError(language==='tr'?'Önce satış fiyatı tanımlayın.':'Configure a sale price first.');return;}
    setQuantities((prev) => ({
      ...prev,
      [itemName]: (prev[itemName] || 0) + 1,
    }));
    setValidationError(null);
  };

  const handleDecrement = (itemName: string) => {
    setQuantities((prev) => {
      const current = prev[itemName] || 0;
      if (current <= 1) {
        const copy = { ...prev };
        delete copy[itemName];
        return copy;
      }
      return { ...prev, [itemName]: current - 1 };
    });
  };

  // Selected items summary
  const selectedItemsList = useMemo(() => {
    return Object.entries(quantities)
      .filter(([_, qty]) => qty > 0)
      .map(([itemName, qty]) => {
        const itemObj = menu.find((m) => m.item === itemName);
        return {
          menu_item: itemName,
          quantity: qty,
          fiyat: itemObj?.fiyat || 0,
          total: (complimentaryMenu[itemName] ? 0 : (itemObj?.fiyat || 0) * qty),
          is_complimentary: Boolean(complimentaryMenu[itemName]),
          is_custom: !itemObj,
        };
      });
  }, [quantities, menu, complimentaryMenu]);

  const stockWarnings = selectedItemsList.flatMap(item => {
    const menuItem = menu.find(m => m.item === item.menu_item);
    if (!menuItem || (catalogStock[menuItem.itemid] === undefined && stockByMenuId[menuItem.itemid] === undefined)) return [];
    const available = catalogStock[menuItem.itemid] ?? stockByMenuId[menuItem.itemid];
    return item.quantity > available ? [`${item.menu_item}: ${available} → ${available - item.quantity}`] : [];
  });
  const stockBlocked = stockWarnings.length>0 && !canGrantComplimentary;
  const totalItemCount = [...selectedItemsList, ...customItems].reduce((acc, curr) => acc + curr.quantity, 0);
  const totalOrderPrice = selectedItemsList.reduce((acc, curr) => acc + curr.total, 0) + customItems.reduce((acc, curr) => acc + (complimentaryCustom[curr.key] ? 0 : curr.total), 0);

  // Submit Order
  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedTable || !isValidTableCode(selectedTable)) {
      setValidationError(t('Lütfen geçerli bir masa seçin veya Paket Servis tercih edin.'));
      return;
    }

    if (!profile?.full_name) {
      setValidationError(t('Lütfen siparişi alan personeli seçin.'));
      return;
    }

    if (selectedItemsList.length === 0 && customItems.length === 0) {
      setValidationError(t('Lütfen siparişe en az bir menü ürünü ekleyin.'));
      return;
    }

    if(stockBlocked){setValidationError((language==='tr'?'Yetersiz stok. Sipariş kaydedilemedi. Lütfen yöneticinize bildirin: ':'Insufficient stock. Order was not saved. Please inform your manager: ')+stockWarnings.join('; '));return;}
    if (stockWarnings.length > 0 && canGrantComplimentary && !window.confirm((language === 'tr' ? 'Yetersiz stok ile siparişi yönetici olarak kaydetmek istiyor musunuz?\n' : 'Save this order with insufficient stock as a manager?\n') + stockWarnings.join('\n'))) return;
    try {
      setIsSubmitting(true);
      setValidationError(null);

      // The database enforces manager-only negative stock sales atomically.
      await createOrder({
        table_number: selectedTable,
        staff_name: profile.full_name,
        note: orderNote.trim() || null,
        reservation_code: selectedReservationCode || null,
        items: [...selectedItemsList.map((i) => ({ menu_item: i.menu_item, quantity: i.quantity, unit_price: i.fiyat, is_custom: i.is_custom, is_complimentary: canGrantComplimentary && i.is_complimentary })), ...customItems.map(i => ({ menu_item: i.menu_item, quantity: i.quantity, unit_price: i.fiyat, is_custom: true, is_complimentary: canGrantComplimentary && Boolean(complimentaryCustom[i.key]) }))],
      });

      // Clear form
      setQuantities({});
      setComplimentaryMenu({});
      setComplimentaryCustom({});
      setCustomItems([]);
      setOrderNote('');
      setSelectedReservationCode('');
      clearReservationForOrder();

      // Navigate to Orders dashboard
      setActiveTab('orders');
    } catch (err: unknown) {
      console.error('Error creating order:', err);
      setValidationError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="pb-48 sm:pb-40 pt-4 px-4 sm:px-6 max-w-5xl mx-auto space-y-6">
      {/* Title */}
      <div>
        <h2 className="font-display text-xl sm:text-2xl font-black tracking-tight text-[#381907]">
          {t('Yeni Sipariş Oluştur')}
        </h2>
        <p className="text-xs sm:text-sm text-[#754825]">
          {t('Masa seçin ve ALTİNÖRE lezzetlerini ekleyin')}
        </p>
      </div>

      {validationError && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{validationError}</span>
        </div>
      )}

      {stockError && <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">{language === 'tr' ? 'Stok bilgisi alınamadı; sipariş yine de kaydedilebilir.' : 'Stock availability could not be loaded; ordering remains available.'} ({stockError})</div>}
      {stockWarnings.length > 0 && <div role="alert" className="rounded-xl border border-amber-400 bg-amber-50 p-3 text-sm text-amber-950"><p className="font-bold flex gap-2 items-center"><AlertCircle className="w-4 h-4"/>{language === 'tr' ? (stockBlocked?'Yetersiz stok — müdüre başvurun':'Yetersiz stok — yönetici yetkisi gerekli') : (stockBlocked?'Insufficient stock — contact manager':'Insufficient stock — manager override')}</p>{stockWarnings.map(w=><p key={w} className="mt-1">{w}</p>)}</div>}
      <form onSubmit={handleSubmitOrder} className="space-y-6">
        <div className="rounded-3xl bg-white border border-[#EBE3D5] shadow-xs p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs text-[#754825]"><User className="w-4 h-4 text-[#D99A2B]"/><span>{language==='tr'?'Siparişi Alan':'Order taken by'}:</span><strong className="text-[#381907]">{profile?.full_name || '—'}</strong></div>
          <button type="button" aria-expanded={tableExpanded} onClick={()=>setTableExpanded(v=>!v)} className="w-full flex items-center justify-between gap-2 rounded-xl bg-[#FAF7F2] border border-[#EBE3D5] p-3">
            <span className="flex items-center gap-2 font-bold text-sm"><MapPin className="w-4 h-4 text-[#D99A2B]"/>{language==='tr'?'Masa / Konum':'Table / Location'}</span>
            <span className="flex items-center gap-2 text-xs font-bold">{getTableLabel(selectedTable).replace(/^Table /, language==='tr'?'Masa ':'Table ').replace('Takeaway',t('Paket Servis'))}<ChevronDown className={`w-4 h-4 transition-transform ${tableExpanded?'rotate-180':''}`}/></span>
          </button>
          {tableExpanded && <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-7 gap-2">
            {TABLE_OPTIONS.map(opt => <button key={opt.value} type="button" onClick={()=>{setSelectedTable(opt.value);setTableExpanded(false);setValidationError(null);}} className={`py-3 px-2 rounded-2xl text-xs font-bold border ${selectedTable===opt.value?'gold-btn-gradient border-[#D99A2B]':'bg-[#FAF7F2] border-[#EBE3D5]'}`}>{opt.value==='TW'?t('Paket Servis'):opt.label.replace(/^Table /,language==='tr'?'Masa ':'Table ')}</button>)}
          </div>}
        </div>
        <div className="p-4 rounded-3xl bg-white border border-[#EBE3D5] shadow-xs space-y-2">
          {/* E. Optional Reservation Association */}
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-[#754825] flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-[#D99A2B]" />
                <span>{t("E. Rezervasyon Bağlantısı (Opsiyonel)")}</span>
              </label>
              {selectedReservationCode && (
                <button
                  type="button"
                  onClick={() => setSelectedReservationCode('')}
                  className="text-[10px] text-rose-600 font-bold hover:underline cursor-pointer"
                >
                  Bağlantıyı Kaldır
                </button>
              )}
            </div>
            <select
              value={selectedReservationCode}
              onChange={(e) => {
                const code = e.target.value;
                setSelectedReservationCode(code);
                const found = reservations.find((r) => r.reservation_code === code);
                if (found?.table_number) {
                  const tableCode = getTableCode(found.table_number);
                  if (tableCode && isValidTableCode(tableCode)) {
                    setSelectedTable(tableCode);
                    setTableExpanded(false);
                  }
                }
              }}
              className="w-full px-3.5 py-2.5 rounded-2xl border border-[#EBE3D5] bg-[#FAF7F2] text-xs sm:text-sm font-bold text-[#381907] focus:outline-none focus:ring-2 focus:ring-[#D99A2B]/30 focus:border-[#D99A2B]"
            >
              <option value="" className="bg-white text-[#754825]">
                {t('Rezervasyonsuz (Doğrudan Müşteri)')}
              </option>
              {reservations.map((r) => (
                <option key={r.reservation_code} value={r.reservation_code} className="bg-white text-[#381907]">
                  {r.reservation_code} — {r.customer_name} ({new Date(r.reservation_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})
                </option>
              ))}
            </select>
        </div>

        {/* Step C: Menu Selection */}
        <div className="p-5 rounded-3xl bg-white border border-[#EBE3D5] shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-[#754825] flex items-center gap-1.5">
                <ShoppingBag className="w-4 h-4 text-[#D99A2B]" />
                <span>{t("C. Menü Seçimi")}</span>
              </label>
              <p className="text-xs text-[#754825]">
                {language === 'tr' ? 'Ürün kartına dokunarak artırın, kırmızı eksi ile azaltın.' : 'Tap an item card to add one; use the red minus to remove one.'}
              </p>
            </div>

          </div>
          {/* Expandable category cards. Categories without mapped items remain visible for later setup. */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {categories.filter(cat => cat !== 'All').map(cat => {
              const Icon = cat === 'drinks' ? Coffee : cat === 'alcohol' ? Wine : cat === 'main' ? UtensilsCrossed : cat === 'meze' ? Salad : cat === 'bundle' ? PackageOpen : cat === 'service' ? ConciergeBell : cat === 'fruit' ? Apple : Layers3;
              const direct = false;
              const directName = direct ? DIRECT_CATEGORIES[cat] : '';
              const qty = direct ? (quantities[directName] || 0) : 0;
              const open = selectedCategory === cat;
              return <div key={cat} className={`relative h-36 rounded-2xl border overflow-hidden ${direct && qty > 0 || open ? 'bg-[#F5EEDB] border-[#D99A2B] ring-1 ring-[#D99A2B]/20' : 'bg-[#FAF7F2] border-[#EBE3D5]'}`}>
                <button type="button" aria-expanded={direct ? undefined : open} aria-label={direct ? `${categoryLabels[cat] || cat} +1` : categoryLabels[cat] || cat}
                  onClick={() => direct ? handleIncrement(directName) : (setSelectedCategory(open ? null : cat), setCustomExpanded(false))}
                  className="w-full h-full px-3 pt-3 pb-11 flex flex-col items-center justify-center gap-2 text-center active:bg-[#F5EEDB] transition-colors">
                  <Icon className="w-9 h-9 text-[#A65F13] shrink-0" strokeWidth={1.5}/>
                  <strong className="text-xs text-[#381907]">{categoryLabels[cat] || cat}</strong>
                </button>
                {direct ? <>
                  <div aria-live="polite" className="pointer-events-none absolute bottom-3 inset-x-12 text-center text-xs font-black text-[#381907] whitespace-nowrap">{qty} {cat === 'fruit' ? (language === 'tr' ? 'kişilik' : 'people') : (language === 'tr' ? 'adet' : 'items')}</div>
                  {qty > 0 && <button type="button" onClick={()=>handleDecrement(directName)} aria-label={`Azalt ${directName}`} className="absolute bottom-2 left-2 z-10 w-8 h-8 rounded-full bg-rose-600 text-white flex items-center justify-center hover:bg-rose-700"><Minus className="w-4 h-4" strokeWidth={3}/></button>}
                </> : <ChevronDown className={`pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 w-4 h-4 text-[#754825] transition-transform ${open ? 'rotate-180' : ''}`}/>}
              </div>;
            })}
            <button type="button" aria-expanded={customExpanded} onClick={()=>{setCustomExpanded(v=>!v);setSelectedCategory(null);}} className={`h-36 rounded-2xl border p-3 flex flex-col items-center justify-center gap-2 text-center ${customExpanded?'bg-[#F5EEDB] border-[#D99A2B]':'bg-[#FAF7F2] border-[#EBE3D5]'}`}>
              <Wrench className="w-9 h-9 text-[#A65F13]" strokeWidth={1.5}/>
              <strong className="text-xs text-[#381907]">{language==='tr'?'Özel Ürün':'Custom item'}</strong>
              <ChevronDown className={`w-4 h-4 text-[#754825] ${customExpanded?'rotate-180':''}`}/>
            </button>
          </div>
          {selectedCategory === null && !customExpanded && <p className="text-xs text-[#754825]">{language === 'tr' ? 'Ürünleri görmek için bir kategoriye dokunun.' : 'Tap a category to see its items.'}</p>}

          {customExpanded && <section className="rounded-2xl border border-[#D99A2B]/60 bg-[#FDFBF7] p-4 space-y-3">
          <div className="flex items-center gap-2"><h3 className="font-black text-[#381907]">{language === 'tr' ? 'Özel Ürün Ekle' : 'Add Custom Item'}</h3><span className="rounded bg-amber-200 px-2 py-1 text-[10px] font-black text-amber-950">CUSTOM</span></div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input aria-label="Custom item name" value={customName} onChange={e => setCustomName(e.target.value)} placeholder={language === 'tr' ? 'Ürün adı' : 'Item name'} className="rounded-xl border border-[#EBE3D5] p-3 text-sm" />
            <input aria-label="Custom item price" type="number" min="0" step="0.01" value={customPrice} onChange={e => setCustomPrice(e.target.value)} placeholder={language === 'tr' ? 'Birim fiyat (₺)' : 'Unit price (₺)'} className="rounded-xl border border-[#EBE3D5] p-3 text-sm" />
            <input aria-label="Custom item quantity" type="number" min="1" step="1" value={customQuantity} onChange={e => setCustomQuantity(Number(e.target.value))} className="rounded-xl border border-[#EBE3D5] p-3 text-sm" />
          </div>
          <button type="button" onClick={addCustomItem} className="rounded-xl gold-btn-gradient px-4 py-2 text-sm font-black text-[#381907]">{language === 'tr' ? '+ Özel Ürün Ekle' : '+ Add Custom Item'}</button>
          {customItems.map(item => <div key={item.key} className="flex items-center justify-between gap-2 rounded-xl bg-[#FAF7F2] p-3 text-sm"><span><strong>{item.menu_item}</strong> <span className="rounded bg-amber-200 px-1 text-[10px] font-black">CUSTOM</span> · {item.quantity} × {item.fiyat == null ? (language==='tr'?'Fiyat yok':'No price') : `₺${item.fiyat}`} = ₺{complimentaryCustom[item.key] ? 0 : item.total}</span>{canGrantComplimentary && <label className="flex items-center gap-1 text-xs text-emerald-800"><input type="checkbox" checked={Boolean(complimentaryCustom[item.key])} onChange={e => setComplimentaryCustom(prev=>({...prev,[item.key]:e.target.checked}))}/>{t('İkram')}</label>}<button type="button" onClick={() => setCustomItems(prev => prev.filter(i => i.key !== item.key))} className="text-rose-700 font-bold">{language === 'tr' ? 'Sil' : 'Remove'}</button></div>)}
        </section>}
          {selectedCategory !== null && <>
          {/* Search menu items */}
          <div className="relative">
            <Search className="w-4 h-4 text-[#754825] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("Yemek veya içecek adı ara...")}
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-[#EBE3D5] bg-[#FAF7F2] text-xs sm:text-sm text-[#381907] placeholder-[#754825]/50 focus:outline-none focus:ring-2 focus:ring-[#D99A2B]/30 focus:border-[#D99A2B]"
            />
          </div>

          {selectedCategory !== null && filteredMenu.length === 0 && <p className="rounded-xl border border-dashed border-[#EBE3D5] p-4 text-xs text-[#754825]">{language === 'tr' ? 'Bu kategoride henüz ürün yok.' : 'No items in this category yet.'}</p>}
          {/* Touch-to-add item cards with illustrative vector icons and quantity beneath */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {filteredMenu.map(item => {
              const qty = quantities[item.item] || 0;
              const Icon = item.category === 'drinks' ? Coffee : item.category === 'alcohol' ? Wine : item.category === 'meze' ? Salad : item.category === 'bundle' ? PackageOpen : item.category === 'service' ? ConciergeBell : item.category === 'fruit' ? Apple : UtensilsCrossed;
              const unit = item.category === 'fruit' ? (language === 'tr' ? 'kişilik' : 'people') : (language === 'tr' ? 'adet' : 'items');
              return <div key={item.itemid} className={`relative h-64 rounded-2xl border overflow-hidden flex flex-col ${qty ? 'border-[#D99A2B] bg-[#FDFBF7] ring-1 ring-[#D99A2B]/30' : 'border-[#EBE3D5] bg-[#FAF7F2]'}`}>
                <button type="button" onClick={() => handleIncrement(item.item)} aria-label={`${item.item} +1`} className="w-full flex-1 min-h-0 px-3 pt-3 pb-2 flex flex-col items-center justify-center gap-2 active:bg-[#F5EEDB] transition-colors cursor-pointer">
                  <span className="rounded-2xl bg-[#F5EEDB] p-4 shrink-0"><Icon className="w-12 h-12 text-[#A65F13]" strokeWidth={1.3}/></span>
                  <strong className="text-xs sm:text-sm text-center text-[#381907] line-clamp-2">{item.item}</strong>
                  <span className="font-bold text-[#A65F13] text-xs">{item.fiyat == null ? (language==='tr'?'Fiyat yok':'No price') : `₺${item.fiyat}`}</span>
                  {item.description && <span className="text-[10px] text-[#754825] text-center line-clamp-2">{item.description}</span>}
                </button>
                <div className="relative shrink-0 h-16 border-t border-[#EBE3D5]">
                  <span aria-live="polite" className="absolute top-2 inset-x-11 text-center whitespace-nowrap text-xs font-black text-[#381907]">{qty} {unit}</span>
                  {qty > 0 && <button type="button" onClick={() => handleDecrement(item.item)} aria-label={`Azalt ${item.item}`} className="absolute bottom-2 left-2 z-10 w-8 h-8 rounded-full bg-rose-600 text-white flex items-center justify-center hover:bg-rose-700"><Minus className="w-4 h-4" strokeWidth={3}/></button>}
                  {canGrantComplimentary && qty > 0 && <label className="absolute bottom-2 right-2 flex items-center gap-1 text-[11px] text-emerald-800"><input type="checkbox" checked={Boolean(complimentaryMenu[item.item])} onChange={e => setComplimentaryMenu(prev => ({...prev,[item.item]:e.target.checked}))}/>{t('İkram')}</label>}
                </div>
              </div>;
            })}
          </div>
          </>}
        </div>

        {/* Step D: Order Note */}
        <div className="p-5 rounded-3xl bg-white border border-[#EBE3D5] shadow-xs space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-[#754825] flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-[#D99A2B]" />
            <span>{t("D. Mutfak Notu (Opsiyonel)")}</span>
          </label>
          <textarea
            value={orderNote}
            onChange={(e) => setOrderNote(e.target.value)}
            rows={2}
            placeholder={t("Alerji, az pişmiş, sosu ayrı, hızlı servis gibi özel talepler...")}
            className="w-full px-3.5 py-2.5 rounded-2xl border border-[#EBE3D5] bg-[#FAF7F2] text-xs sm:text-sm text-[#381907] placeholder-[#754825]/50 focus:outline-none focus:ring-2 focus:ring-[#D99A2B]/30 focus:border-[#D99A2B]"
          />
        </div>

        {/* Floating/Sticky Cart Bottom Bar */}
        <div className="sticky bottom-16 md:bottom-6 z-30 p-4 rounded-3xl bg-white text-[#381907] shadow-xl border border-[#D99A2B]/35 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="w-10 h-10 rounded-2xl bg-[#F5EEDB] border border-[#D99A2B]/40 text-[#5A2E0B] flex items-center justify-center font-black text-sm shrink-0">
              {totalItemCount}
            </div>
            <div>
              <div className="text-xs text-[#754825]">
                {getTableLabel(selectedTable).replace(/^Table /, language === 'tr' ? 'Masa ' : 'Table ').replace('Takeaway', t('Paket Servis'))} • {totalItemCount} {t('ürün seçildi')}
              </div>
              <div className="text-lg font-black font-mono text-[#381907]">
                ₺{totalOrderPrice}
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting || totalItemCount === 0 || stockBlocked}
            className="w-full sm:w-auto px-6 py-3 rounded-2xl gold-btn-gradient disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-[#381907] font-black text-sm flex items-center justify-center gap-2 shadow-sm transition active:scale-95 cursor-pointer"
          >
            <span>{isSubmitting ? t('Sipariş Kaydediliyor...') : t('Siparişi Oluştur')}</span>
            <ArrowRight className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>
      </form>
    </div>
  );
};
