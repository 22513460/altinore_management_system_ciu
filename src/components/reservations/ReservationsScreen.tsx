import { useTranslation } from '../../context/LanguageContext';
import React, { useState, useMemo } from 'react';
import {
  Calendar,
  Clock,
  User,
  Phone,
  Search,
  Plus,
  Edit2,
  Trash2,
  UtensilsCrossed,
  X,
  AlertTriangle,
  Users,
  MapPin,
} from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext';
import { Reservation } from '../../types/database';
import { TABLE_OPTIONS, getTableLabel, getTableCode } from '../../utils/tableMapping';

export const ReservationsScreen: React.FC = () => {
  const { t } = useTranslation();
  const {
    reservations,
    createReservation,
    updateReservation,
    deleteReservation,
    startOrderForReservation,
  } = useRestaurant();

  const [searchQuery, setSearchQuery] = useState('');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingReservation, setEditingReservation] = useState<Reservation | null>(null);
  const [deletingCode, setDeletingCode] = useState<string | null>(null);

  // Form State for Create/Edit: tableNumber holds canonical code (e.g. 'm4')
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [dateStr, setDateStr] = useState(new Date().toISOString().slice(0, 10));
  const [timeStr, setTimeStr] = useState('19:00');
  const [tableNumber, setTableNumber] = useState('m4');
  const [partySize, setPartySize] = useState(2);
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Filter reservations
  const filteredReservations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return reservations;
    return reservations.filter(
      (r) =>
        r.customer_name.toLowerCase().includes(q) ||
        r.phone.toLowerCase().includes(q) ||
        r.reservation_code.toLowerCase().includes(q)
    );
  }, [reservations, searchQuery]);

  const openCreateModal = () => {
    setCustomerName('');
    setPhone('');
    setDateStr(new Date().toISOString().slice(0, 10));
    setTimeStr('19:00');
    setTableNumber('m4');
    setPartySize(2);
    setNotes('');
    setFormError(null);
    setIsCreateModalOpen(true);
  };

  const openEditModal = (r: Reservation) => {
    setEditingReservation(r);
    setCustomerName(r.customer_name);
    setPhone(r.phone);
    const d = new Date(r.reservation_time);
    setDateStr(d.toISOString().slice(0, 10));
    setTimeStr(d.toTimeString().slice(0, 5));
    setTableNumber((r.table_number && getTableCode(r.table_number)) || 'm4');
    setPartySize(r.party_size || 2);
    setNotes(r.notes || '');
    setFormError(null);
  };

  const handleSaveReservation = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!customerName.trim()) {
      setFormError(t('Müşteri adı zorunludur.'));
      return;
    }
    if (!phone.trim()) {
      setFormError(t('Telefon numarası zorunludur.'));
      return;
    }

    try {
      const reservationTime = new Date(`${dateStr}T${timeStr}:00`).toISOString();

      if (editingReservation) {
        await updateReservation(editingReservation.reservation_code, {
          customer_name: customerName.trim(),
          phone: phone.trim(),
          reservation_time: reservationTime,
          table_number: tableNumber,
          party_size: Number(partySize),
          notes: notes.trim() || undefined,
        });
        setEditingReservation(null);
      } else {
        await createReservation({
          customer_name: customerName.trim(),
          phone: phone.trim(),
          reservation_time: reservationTime,
          table_number: tableNumber,
          party_size: Number(partySize),
          notes: notes.trim() || undefined,
        });
        setIsCreateModalOpen(false);
      }
    } catch (err: unknown) {
      console.error(err);
    }
  };

  const confirmDelete = async () => {
    if (!deletingCode) return;
    await deleteReservation(deletingCode);
    setDeletingCode(null);
  };

  return (
    <div className="pb-28 pt-4 px-4 sm:px-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-[#F5EEDB] border border-[#D99A2B]/40 text-[#5A2E0B] shadow-xs">
              <Calendar className="w-5 h-5 text-[#D99A2B]" />
            </span>
            <div>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-[#381907] font-display">
                {t('Masa Rezervasyonları')}
              </h2>
              <p className="text-xs text-[#754825]">
                {t('Konuk rezervasyonları, masa yerleşimi ve misafir ağırlama yönetimi')}
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={openCreateModal}
          className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl gold-btn-gradient text-[#381907] text-xs sm:text-sm font-black shadow-xs transition active:scale-95 cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[3]" />
          <span>{t("Yeni Rezervasyon")}</span>
        </button>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 text-[#754825] absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={t("Müşteri adı, telefon veya rezervasyon kodu ile ara...")}
          className="w-full pl-10 pr-16 py-2.5 rounded-2xl border border-[#EBE3D5] bg-white text-xs sm:text-sm text-[#381907] placeholder-[#754825]/50 focus:outline-none focus:ring-2 focus:ring-[#D99A2B]/30 focus:border-[#D99A2B] shadow-xs transition"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-[#D99A2B] hover:text-[#C6871F] font-bold"
          >
            Temizle
          </button>
        )}
      </div>

      {/* Reservations List */}
      {filteredReservations.length === 0 ? (
        <div className="text-center py-16 px-4 rounded-3xl bg-white border border-dashed border-[#EBE3D5] space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-[#FAF7F2] border border-[#EBE3D5] text-[#D99A2B] flex items-center justify-center mx-auto shadow-xs">
            <Calendar className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-[#381907] font-display">{t("Rezervasyon Bulunamadı")}</h3>
          <p className="text-xs text-[#754825] max-w-sm mx-auto">
            {searchQuery
              ? t('Arama kriterlerinize uygun kayıt bulunamadı.')
              : 'Yeni misafir kaydı oluşturmak için yukarıdaki "Yeni Rezervasyon" butonunu kullanın.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredReservations.map((res) => {
            const dateObj = new Date(res.reservation_time);
            return (
              <div
                key={res.reservation_code}
                className="p-5 rounded-3xl bg-white border border-[#EBE3D5] hover:border-[#D99A2B]/40 shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-4"
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-2 border-b border-[#EBE3D5] pb-3">
                  <div>
                    <span className="font-mono text-xs font-bold text-[#5A2E0B] bg-[#F5EEDB] border border-[#D99A2B]/30 px-2.5 py-0.5 rounded-lg shadow-xs">
                      {res.reservation_code}
                    </span>
                    <h3 className="font-black text-base text-[#381907] mt-2 leading-snug font-display">
                      {res.customer_name}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEditModal(res)}
                      className="p-2 rounded-xl text-[#754825] hover:text-[#381907] hover:bg-[#FAF7F2] border border-transparent hover:border-[#EBE3D5] transition cursor-pointer"
                      title={t("Rezervasyonu Düzenle")}
                      aria-label={`Düzenle ${res.reservation_code}`}
                    >
                      <Edit2 className="w-4 h-4 text-[#754825]" />
                    </button>
                    <button
                      onClick={() => setDeletingCode(res.reservation_code)}
                      className="p-2 rounded-xl text-rose-500 hover:text-rose-700 hover:bg-rose-50 transition cursor-pointer"
                      title={t("Rezervasyonu Sil")}
                      aria-label={`Sil ${res.reservation_code}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Details */}
                <div className="space-y-2.5 text-xs text-[#381907]">
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-[#D99A2B] shrink-0" />
                    <a
                      href={`tel:${res.phone}`}
                      className="font-bold hover:underline text-[#381907] font-mono"
                    >
                      {res.phone}
                    </a>
                  </div>

                  <div className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-[#D99A2B] shrink-0" />
                    <span>
                      {dateObj.toLocaleDateString('tr-TR')} •{' '}
                      <strong className="text-[#381907] font-mono">
                        {dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </strong>
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    {res.table_number && (
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#D99A2B] shrink-0" />
                        <span className="text-[#754825]">{t("Masa:")}</span>
                        <strong className="text-[#5A2E0B] bg-[#F5EEDB] px-2 py-0.5 rounded-md border border-[#D99A2B]/30 font-mono">
                          {getTableLabel(res.table_number)}
                        </strong>
                      </div>
                    )}
                    {res.party_size && (
                      <div className="flex items-center gap-1 text-[#754825]">
                        <Users className="w-3.5 h-3.5 text-[#D99A2B]" />
                        <span>{res.party_size} Kişi</span>
                      </div>
                    )}
                  </div>

                  {res.notes && (
                    <div className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#EBE3D5] text-[11px] text-[#754825] italic">
                      "{res.notes}"
                    </div>
                  )}
                </div>

                {/* Quick Action: Start Order */}
                <button
                  onClick={() => startOrderForReservation(res)}
                  className="w-full py-2.5 px-3 rounded-xl bg-[#FAF7F2] hover:bg-[#F5EEDB] text-[#5A2E0B] border border-[#D99A2B]/30 font-bold text-xs flex items-center justify-center gap-2 transition active:scale-95 shadow-xs cursor-pointer"
                >
                  <UtensilsCrossed className="w-3.5 h-3.5 text-[#D99A2B]" />
                  <span>{t("Misafir İçin Sipariş Başlat")}</span>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Reservation Modal */}
      {(isCreateModalOpen || editingReservation) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-md rounded-3xl bg-white shadow-2xl border border-[#EBE3D5] overflow-hidden flex flex-col">
            <div className="p-5 border-b border-[#EBE3D5] flex items-center justify-between bg-[#FDFBF7]">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-[#F5EEDB] border border-[#D99A2B]/30 text-[#5A2E0B]">
                  <Calendar className="w-4 h-4" />
                </span>
                <h3 className="font-black text-base text-[#381907] font-display">
                  {editingReservation ? 'Rezervasyonu Düzenle' : t('Yeni Rezervasyon Girişi')}
                </h3>
              </div>
              <button
                onClick={() => {
                  setIsCreateModalOpen(false);
                  setEditingReservation(null);
                }}
                className="p-1 rounded-full text-[#754825] hover:text-[#381907] hover:bg-[#FAF7F2] transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveReservation} className="p-5 space-y-4 text-xs">
              {formError && (
                <div className="p-2.5 rounded-xl bg-rose-50 text-rose-800 font-semibold border border-rose-200">
                  {formError}
                </div>
              )}

              <div>
                <label className="font-bold text-[#381907] block mb-1">{t("Müşteri Adı Soyadı")}</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder={t("Örn: Ahmet Yılmaz")}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#EBE3D5] bg-[#FAF7F2] text-sm text-[#381907] placeholder-[#754825]/50 focus:outline-none focus:ring-2 focus:ring-[#D99A2B]/30 focus:border-[#D99A2B]"
                />
              </div>

              <div>
                <label className="font-bold text-[#381907] block mb-1">{t("Telefon Numarası")}</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={t("Örn: 0532 123 45 67")}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#EBE3D5] bg-[#FAF7F2] text-sm text-[#381907] placeholder-[#754825]/50 focus:outline-none focus:ring-2 focus:ring-[#D99A2B]/30 focus:border-[#D99A2B]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#381907] block mb-1">{t("Tarih")}</label>
                  <input
                    type="date"
                    required
                    value={dateStr}
                    onChange={(e) => setDateStr(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#EBE3D5] bg-[#FAF7F2] text-xs text-[#381907] focus:outline-none focus:ring-2 focus:ring-[#D99A2B]/30 focus:border-[#D99A2B]"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#381907] block mb-1">{t("Saat")}</label>
                  <input
                    type="time"
                    required
                    value={timeStr}
                    onChange={(e) => setTimeStr(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#EBE3D5] bg-[#FAF7F2] text-xs text-[#381907] focus:outline-none focus:ring-2 focus:ring-[#D99A2B]/30 focus:border-[#D99A2B]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#381907] block mb-1">{t("Masa Seçimi")}</label>
                  <select
                    value={tableNumber}
                    onChange={(e) => setTableNumber(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#EBE3D5] bg-[#FAF7F2] text-xs text-[#381907] focus:outline-none focus:ring-2 focus:ring-[#D99A2B]/30 focus:border-[#D99A2B]"
                  >
                    {TABLE_OPTIONS.filter((t) => t.value !== 'TW').map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-bold text-[#381907] block mb-1">{t("Kişi Sayısı")}</label>
                  <input
                    type="number"
                    min="1"
                    max="30"
                    value={partySize}
                    onChange={(e) => setPartySize(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-[#EBE3D5] bg-[#FAF7F2] text-xs text-[#381907] focus:outline-none focus:ring-2 focus:ring-[#D99A2B]/30 focus:border-[#D99A2B]"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-[#381907] block mb-1">{t("Özel İstek / Not (İsteğe bağlı)")}</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  placeholder={t("Pencere kenarı, doğum günü kutlaması, özel ikram...")}
                  className="w-full px-3 py-2 rounded-xl border border-[#EBE3D5] bg-[#FAF7F2] text-xs text-[#381907] placeholder-[#754825]/50 focus:outline-none focus:ring-2 focus:ring-[#D99A2B]/30 focus:border-[#D99A2B]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsCreateModalOpen(false);
                    setEditingReservation(null);
                  }}
                  className="px-4 py-2.5 rounded-xl border border-[#EBE3D5] bg-[#FAF7F2] text-[#754825] hover:text-[#381907] hover:bg-[#F5EEDB] font-bold cursor-pointer transition"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl gold-btn-gradient text-[#381907] font-black shadow-xs cursor-pointer transition active:scale-95"
                >
                  {editingReservation ? t('Değişiklikleri Kaydet') : t('Rezervasyonu Onayla')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingCode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl border border-[#EBE3D5] space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto shadow-xs">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="text-center">
              <h3 className="font-black text-base text-[#381907] font-display">{t("Rezervasyonu Sil?")}</h3>
              <p className="text-xs text-[#754825] mt-1.5 leading-relaxed">
                <strong className="text-[#381907] font-mono">{deletingCode}</strong> kodlu rezervasyonu silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                onClick={() => setDeletingCode(null)}
                className="py-2.5 px-4 rounded-xl border border-[#EBE3D5] bg-[#FAF7F2] text-[#754825] text-xs font-bold hover:bg-[#F5EEDB] transition cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                onClick={confirmDelete}
                className="py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black shadow-xs transition cursor-pointer"
              >
                Sil
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
