"use client";
import React, { useState } from "react";
import {
  Users,
  FileText,
  PackageCheck,
  Plus,
  Truck,
  Wallet,
  Printer,
  Phone,
  MapPin,
  Search,
  X,
  Trash2,
  UserPlus,
  Calendar,
  CheckCircle2,
  Clock,
} from "lucide-react";
import {
  Client,
  ClientOrderCollection,
  ClientOrderItem,
  ClientSpecialOrder,
  InventoryItem,
  NurseryId,
  Shipment,
  TreasuryTransaction,
} from "../types";

interface ClientsTabProps {
  selectedNursery: NurseryId;
  inventory: InventoryItem[];
  clients: Client[];
  shipments: Shipment[];
  transactions: TreasuryTransaction[];
  specialOrders: ClientSpecialOrder[];
  varieties: string[];
  types: string[];
  onAddClient: (client: Omit<Client, "id">) => void;
  onCreateShipment: (data: Omit<Shipment, "id" | "total">) => boolean;
  onReceivePayment: (clientId: number, amount: number, notes: string) => void;
  onAddSpecialOrder: (order: Omit<ClientSpecialOrder, "id">) => void;
  onAddOrderItem: (orderId: number, item: Omit<ClientOrderItem, "id">) => void;
  onAddOrderCollection: (
    orderId: number,
    collection: Omit<ClientOrderCollection, "id">
  ) => void;
  onDeleteOrderCollection: (orderId: number, collectionId: string) => void;
  onDeleteSpecialOrder: (orderId: number) => void;
}

export default function ClientsTab({
  selectedNursery,
  inventory,
  clients,
  shipments,
  transactions,
  specialOrders,
  varieties,
  types,
  onAddClient,
  onCreateShipment,
  onReceivePayment,
  onAddSpecialOrder,
  onAddOrderItem,
  onAddOrderCollection,
  onDeleteOrderCollection,
  onDeleteSpecialOrder,
}: ClientsTabProps) {
  const today = new Date().toISOString().split("T")[0];

  // التبويب الداخلي: العملاء والتحميل | المستخلصات والطباعة | طلبيات العملاء الخاصة
  const [subTab, setSubTab] = useState<"clients" | "statements" | "orders">(
    "clients"
  );
  const [clientSearch, setClientSearch] = useState("");
  const [selectedClientId, setSelectedClientId] = useState<number>(
    clients[0]?.id || 0
  );

  // حقول إضافة عميل جديد
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newAddress, setNewAddress] = useState("");

  // حقول إصدار إذن تحميل
  const [shipClientId, setShipClientId] = useState<string>(
    clients[0] ? String(clients[0].id) : ""
  );
  const [shipInventoryId, setShipInventoryId] = useState<string>("");
  const [shipQty, setShipQty] = useState("");
  const [shipPrice, setShipPrice] = useState("");
  const [shipDate, setShipDate] = useState(today);
  const [shipNotes, setShipNotes] = useState("");

  // نافذة تحصيل دفعة من عميل
  const [paymentClient, setPaymentClient] = useState<Client | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payNotes, setPayNotes] = useState("");

  // حقول إنشاء طلبية خاصة جديدة لعميل
  const [orderClientId, setOrderClientId] = useState<string>(
    clients[0] ? String(clients[0].id) : ""
  );
  const [orderTitle, setOrderTitle] = useState("");
  const [orderDate, setOrderDate] = useState(today);
  const [orderNotes, setOrderNotes] = useState("");
  const [draftItems, setDraftItems] = useState<ClientOrderItem[]>([]);
  const [draftVariety, setDraftVariety] = useState(varieties[0] || "برحي");
  const [draftType, setDraftType] = useState(types[0] || "بنت جورة");
  const [draftReqQty, setDraftReqQty] = useState("");

  // فلترة الطلبيات حسب العميل
  const [orderClientFilter, setOrderClientFilter] = useState<string>("all");

  // نافذة تسجيل تجميع من مصدر/شخص لطلبية معينة
  const [collectingOrder, setCollectingOrder] = useState<ClientSpecialOrder | null>(
    null
  );
  const [colItemId, setColItemId] = useState<string>("");
  const [colSourceName, setColSourceName] = useState<string>("");
  const [colQty, setColQty] = useState<string>("");
  const [colDate, setColDate] = useState<string>(today);
  const [colNotes, setColNotes] = useState<string>("");

  // نافذة إضافة بند مطلوب جديد لطلبية قائمة
  const [addingItemToOrder, setAddingItemToOrder] =
    useState<ClientSpecialOrder | null>(null);
  const [extraVariety, setExtraVariety] = useState(varieties[0] || "برحي");
  const [extraType, setExtraType] = useState(types[0] || "بنت جورة");
  const [extraReqQty, setExtraReqQty] = useState("");

  // تجميع كل أسماء المصادر/الأشخاص السابقة لسهولة الاختيار السريع
  const knownSources = Array.from(
    new Set(
      specialOrders.flatMap((o) =>
        o.collections.map((c) => c.sourceName.trim()).filter(Boolean)
      )
    )
  );

  // حساب إجماليات أي عميل في المستخلص
  const getClientSummary = (clientId: number) => {
    const clientShipments = shipments.filter((s) => s.clientId === clientId);
    const clientPayments = transactions.filter(
      (tx) => tx.type === "income" && tx.category === "دفعة عميل #" + clientId
    );
    const totalBilled = clientShipments.reduce((sum, s) => sum + s.total, 0);
    const totalPaid = clientPayments.reduce((sum, tx) => sum + tx.amount, 0);
    const remaining = totalBilled - totalPaid;
    return {
      clientShipments,
      clientPayments,
      totalBilled,
      totalPaid,
      remaining,
    };
  };

  const availableStock = inventory.filter(
    (item) => item.nursery === selectedNursery && item.available > 0
  );

  const handleAddClientSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onAddClient({
      name: newName.trim(),
      phone: newPhone.trim(),
      address: newAddress.trim(),
    });
    setNewName("");
    setNewPhone("");
    setNewAddress("");
  };

  const handleShipmentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cId = Number(shipClientId || clients[0]?.id);
    const invId = Number(shipInventoryId || availableStock[0]?.id);
    const targetItem = availableStock.find((i) => i.id === invId);

    if (!cId || !targetItem || !shipQty || !shipPrice) {
      alert("تأكد من اختيار العميل والصنف وإدخال الكمية والسعر.");
      return;
    }

    const ok = onCreateShipment({
      date: shipDate || today,
      clientId: cId,
      nursery: selectedNursery,
      inventoryId: targetItem.id,
      variety: targetItem.variety,
      type: targetItem.type,
      quantity: Number(shipQty),
      unitPrice: Number(shipPrice),
      notes: shipNotes.trim(),
    });

    if (ok) {
      setShipQty("");
      setShipPrice("");
      setShipNotes("");
    }
  };

  const handlePaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentClient || !payAmount) return;
    onReceivePayment(paymentClient.id, Number(payAmount), payNotes.trim());
    setPaymentClient(null);
    setPayAmount("");
    setPayNotes("");
  };

  const openStatementForClient = (clientId: number) => {
    setSelectedClientId(clientId);
    setSubTab("statements");
  };

  const openOrdersForClient = (clientId: number) => {
    setOrderClientFilter(String(clientId));
    setSubTab("orders");
  };

  // إضافة بند مؤقت ضمن الطلبية الجديدة قبل حفظها
  const handleAddDraftItem = () => {
    if (!draftVariety || !draftType || !draftReqQty || Number(draftReqQty) <= 0) {
      alert("أدخل الصنف والنوع والعدد المطلوب بشكل صحيح.");
      return;
    }
    const newItem: ClientOrderItem = {
      id: "item_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
      variety: draftVariety,
      type: draftType,
      requiredQty: Number(draftReqQty),
    };
    setDraftItems(draftItems.concat([newItem]));
    setDraftReqQty("");
  };

  const handleRemoveDraftItem = (itemId: string) => {
    setDraftItems(draftItems.filter((i) => i.id !== itemId));
  };

  // حفظ الطلبية الخاصة بالعميل
  const handleCreateSpecialOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const cId = Number(orderClientId || clients[0]?.id);
    if (!cId) {
      alert("اختر العميل صاحب الطلبية أولاً.");
      return;
    }

    // لو المستخدم كتب بنداً ولم يضغط "إضافة بند" نضيفه تلقائياً
    let finalItems = [...draftItems];
    if (draftReqQty && Number(draftReqQty) > 0) {
      finalItems.push({
        id: "item_" + Date.now(),
        variety: draftVariety,
        type: draftType,
        requiredQty: Number(draftReqQty),
      });
    }

    if (finalItems.length === 0) {
      alert("أضف بنداً واحداً على الأقل (الصنف، النوع، والعدد المطلوب) للطلبية.");
      return;
    }

    const clientObj = clients.find((c) => c.id === cId);
    onAddSpecialOrder({
      clientId: cId,
      title:
        orderTitle.trim() ||
        "طلبية خاصة — " + (clientObj?.name || "عميل"),
      date: orderDate || today,
      notes: orderNotes.trim(),
      items: finalItems,
      collections: [],
    });

    setOrderTitle("");
    setOrderNotes("");
    setDraftItems([]);
    setDraftReqQty("");
  };

  // فتح نافذة تسجيل تجميع من مصدر على طلبية
  const openCollectionModal = (order: ClientSpecialOrder) => {
    setCollectingOrder(order);
    setColItemId(order.items[0]?.id || "");
    setColSourceName("");
    setColQty("");
    setColDate(today);
    setColNotes("");
  };

  const handleSaveCollection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!collectingOrder) return;
    const targetItemId = colItemId || collectingOrder.items[0]?.id;
    if (!targetItemId || !colSourceName.trim() || !colQty || Number(colQty) <= 0) {
      alert("اختر البند، واكتب اسم الشخص/المصدر، وأدخل العدد المجمّع.");
      return;
    }

    onAddOrderCollection(collectingOrder.id, {
      orderItemId: targetItemId,
      sourceName: colSourceName.trim(),
      quantity: Number(colQty),
      date: colDate || today,
      notes: colNotes.trim(),
    });

    setCollectingOrder(null);
    setColSourceName("");
    setColQty("");
    setColNotes("");
  };

  const handleSaveExtraItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addingItemToOrder || !extraReqQty || Number(extraReqQty) <= 0) return;
    onAddOrderItem(addingItemToOrder.id, {
      variety: extraVariety,
      type: extraType,
      requiredQty: Number(extraReqQty),
    });
    setAddingItemToOrder(null);
    setExtraReqQty("");
  };

  const filteredClients = clients.filter(
    (c) =>
      c.name.includes(clientSearch) ||
      c.phone.includes(clientSearch) ||
      c.address.includes(clientSearch)
  );

  const activeStatementClient =
    clients.find((c) => c.id === selectedClientId) || clients[0] || null;
  const activeSummary = activeStatementClient
    ? getClientSummary(activeStatementClient.id)
    : null;

  const visibleOrders = specialOrders.filter((o) =>
    orderClientFilter === "all" ? true : String(o.clientId) === orderClientFilter
  );

  return (
    <div className="space-y-5">
      {/* شريط الفصل بين (العملاء والتحميل) و (المستخلصات والطباعة) و (طلبيات العملاء الخاصة) */}
      <div className="grid grid-cols-3 bg-white p-1.5 rounded-2xl border border-stone-200 shadow-xs gap-1 print:hidden">
        <button
          type="button"
          onClick={() => setSubTab("clients")}
          className={
            "py-2.5 px-2 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer " +
            (subTab === "clients"
              ? "bg-[#122b22] text-white shadow-xs"
              : "text-stone-600 hover:bg-stone-100")
          }
        >
          <Users size={15} className="shrink-0" />
          <span className="truncate">العملاء والتحميل</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab("statements")}
          className={
            "py-2.5 px-2 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer " +
            (subTab === "statements"
              ? "bg-[#122b22] text-white shadow-xs"
              : "text-stone-600 hover:bg-stone-100")
          }
        >
          <FileText size={15} className="shrink-0" />
          <span className="truncate">المستخلصات</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab("orders")}
          className={
            "py-2.5 px-2 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer " +
            (subTab === "orders"
              ? "bg-[#122b22] text-white shadow-xs"
              : "text-stone-600 hover:bg-stone-100")
          }
        >
          <PackageCheck size={15} className="shrink-0" />
          <span className="truncate">طلبيات خاصة ({specialOrders.length})</span>
        </button>
      </div>

      {/* ========================================================= */}
      {/* القسم الأول: إدارة العملاء والتحميل */}
      {/* ========================================================= */}
      {subTab === "clients" && (
        <div className="space-y-5">
          {/* 1. إضافة عميل جديد */}
          <div className="bg-white rounded-2xl border border-stone-200 shadow-xs p-4 md:p-5 space-y-3">
            <h2 className="text-sm md:text-base font-extrabold text-stone-800">
              إضافة عميل جديد
            </h2>
            <form
              onSubmit={handleAddClientSubmit}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5"
            >
              <input
                type="text"
                placeholder="اسم العميل أو المزرعة"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="border border-stone-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-emerald-700"
                required
              />
              <input
                type="text"
                placeholder="رقم الهاتف"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                className="border border-stone-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-emerald-700"
              />
              <input
                type="text"
                placeholder="العنوان / الموقع"
                value={newAddress}
                onChange={(e) => setNewAddress(e.target.value)}
                className="border border-stone-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-emerald-700"
              />
              <button
                type="submit"
                className="bg-[#122b22] hover:bg-[#1b4033] text-white px-4 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus size={16} /> إضافة عميل
              </button>
            </form>
          </div>

          {/* 2. إصدار إذن تحميل شحنة من المشتل النشط */}
          <div className="bg-white rounded-2xl border border-stone-200 shadow-xs p-4 md:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm md:text-base font-extrabold text-stone-800 flex items-center gap-2">
                <Truck size={18} className="text-emerald-700" />
                <span>
                  إصدار إذن تحميل (
                  {selectedNursery === "main"
                    ? "المشتل الرئيسي"
                    : "مشتل على البير"}
                  )
                </span>
              </h2>
              {shipQty && shipPrice && (
                <span className="text-xs font-extrabold bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-1 rounded-full">
                  الإجمالي:{" "}
                  {(Number(shipQty) * Number(shipPrice)).toLocaleString("en-US")}{" "}
                  ج.م
                </span>
              )}
            </div>

            {availableStock.length === 0 ? (
              <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-3 font-bold">
                لا يوجد رصيد متاح للتحميل في هذا المشتل حالياً.
              </p>
            ) : (
              <form
                onSubmit={handleShipmentSubmit}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5"
              >
                <select
                  value={shipClientId || (clients[0] ? String(clients[0].id) : "")}
                  onChange={(e) => setShipClientId(e.target.value)}
                  className="border border-stone-300 rounded-xl px-3 py-2.5 text-sm bg-white"
                  required
                >
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>

                <select
                  value={
                    shipInventoryId ||
                    (availableStock[0] ? String(availableStock[0].id) : "")
                  }
                  onChange={(e) => setShipInventoryId(e.target.value)}
                  className="border border-stone-300 rounded-xl px-3 py-2.5 text-sm bg-white"
                  required
                >
                  {availableStock.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.variety} ({item.type}) - متاح: {item.available}
                    </option>
                  ))}
                </select>

                <input
                  type="number"
                  min="1"
                  placeholder="العدد (فسيلة)"
                  value={shipQty}
                  onChange={(e) => setShipQty(e.target.value)}
                  className="border border-stone-300 rounded-xl px-3 py-2.5 text-sm"
                  required
                />

                <input
                  type="number"
                  min="1"
                  placeholder="سعر الفسيلة (ج.م)"
                  value={shipPrice}
                  onChange={(e) => setShipPrice(e.target.value)}
                  className="border border-stone-300 rounded-xl px-3 py-2.5 text-sm"
                  required
                />

                <input
                  type="date"
                  value={shipDate}
                  onChange={(e) => setShipDate(e.target.value)}
                  className="border border-stone-300 rounded-xl px-3 py-2.5 text-sm bg-white"
                  required
                />

                <button
                  type="submit"
                  className="bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Truck size={16} /> تأكيد التحميل
                </button>

                <input
                  type="text"
                  placeholder="ملاحظات الشحنة (اختياري)..."
                  value={shipNotes}
                  onChange={(e) => setShipNotes(e.target.value)}
                  className="sm:col-span-2 lg:col-span-6 border border-stone-200 rounded-xl px-3.5 py-2 text-xs bg-stone-50"
                />
              </form>
            )}
          </div>

          {/* 3. قائمة العملاء وملخص الحسابات */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm md:text-base font-extrabold text-stone-800">
                قائمة العملاء ({filteredClients.length})
              </h2>
              <div className="relative w-full sm:w-64">
                <Search
                  size={15}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400"
                />
                <input
                  type="text"
                  placeholder="بحث عن عميل..."
                  value={clientSearch}
                  onChange={(e) => setClientSearch(e.target.value)}
                  className="w-full bg-white border border-stone-200 rounded-xl pr-9 pl-3 py-2 text-xs focus:outline-none focus:border-emerald-700"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredClients.map((client) => {
                const summary = getClientSummary(client.id);
                const clientOrdersCount = specialOrders.filter(
                  (o) => o.clientId === client.id
                ).length;
                return (
                  <div
                    key={client.id}
                    className="bg-white rounded-2xl border border-stone-200 p-4 shadow-xs flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-base font-extrabold text-stone-900">
                          {client.name}
                        </h3>
                        {clientOrdersCount > 0 && (
                          <button
                            type="button"
                            onClick={() => openOrdersForClient(client.id)}
                            className="text-[11px] font-extrabold bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-0.5 rounded-full cursor-pointer"
                          >
                            {clientOrdersCount} طلبية خاصة
                          </button>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-3 text-xs text-stone-500">
                        {client.phone && (
                          <span className="flex items-center gap-1">
                            <Phone size={12} /> {client.phone}
                          </span>
                        )}
                        {client.address && (
                          <span className="flex items-center gap-1">
                            <MapPin size={12} /> {client.address}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 bg-stone-50 rounded-xl p-2.5 text-center border border-stone-100">
                      <div>
                        <p className="text-[10px] text-stone-500 font-bold">
                          المسحوبات
                        </p>
                        <p className="text-xs sm:text-sm font-extrabold text-stone-800">
                          {summary.totalBilled.toLocaleString("en-US")}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-stone-500 font-bold">
                          المسدد
                        </p>
                        <p className="text-xs sm:text-sm font-extrabold text-emerald-700">
                          {summary.totalPaid.toLocaleString("en-US")}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-stone-500 font-bold">
                          المتبقي
                        </p>
                        <p className="text-xs sm:text-sm font-extrabold text-amber-700">
                          {summary.remaining.toLocaleString("en-US")}
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => openStatementForClient(client.id)}
                        className="flex-1 bg-[#122b22] hover:bg-[#1b4033] text-white py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <FileText size={14} /> المستخلص
                      </button>
                      <button
                        type="button"
                        onClick={() => openOrdersForClient(client.id)}
                        className="flex-1 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <PackageCheck size={14} /> طلبياته
                      </button>
                      <button
                        type="button"
                        onClick={() => setPaymentClient(client)}
                        className="flex-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Wallet size={14} /> تحصيل
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* القسم الثاني: مستخلصات العملاء والطباعة */}
      {/* ========================================================= */}
      {subTab === "statements" && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
            <div className="flex items-center gap-2.5 flex-1 min-w-[220px]">
              <label className="text-xs font-extrabold text-stone-700 shrink-0">
                اختر العميل:
              </label>
              <select
                value={activeStatementClient?.id || ""}
                onChange={(e) => setSelectedClientId(Number(e.target.value))}
                className="flex-1 border border-stone-300 rounded-xl px-3.5 py-2.5 text-sm font-bold bg-white focus:outline-none focus:border-emerald-700"
              >
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {activeStatementClient && (
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => setPaymentClient(activeStatementClient)}
                  className="flex-1 sm:flex-none bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Wallet size={15} /> تحصيل دفعة
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex-1 sm:flex-none bg-[#122b22] hover:bg-[#1b4033] text-white px-5 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Printer size={15} /> طباعة المستخلص
                </button>
              </div>
            )}
          </div>

          {activeStatementClient && activeSummary ? (
            <div className="bg-white rounded-2xl border border-stone-200 p-5 md:p-8 shadow-xs space-y-6 print:border-none print:shadow-none print:p-0">
              <div className="flex items-center justify-between gap-4 border-b-2 border-[#122b22] pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 rounded-xl bg-white border border-stone-200 p-1 flex items-center justify-center shrink-0">
                    <img
                      src="/logo.png"
                      alt="بشاير الواحة للإستثمار الزراعي"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div>
                    <h2 className="text-lg md:text-xl font-black text-[#122b22]">
                      بشاير الواحة للإستثمار الزراعي
                    </h2>
                    <p className="text-xs text-stone-500 font-bold mt-0.5">
                      مستخلص حساب عميل رسمي — إدارة مشاتل النخيل
                    </p>
                  </div>
                </div>

                <div className="text-left text-xs text-stone-600 space-y-1 shrink-0">
                  <p className="font-extrabold text-stone-900">
                    تاريخ الإصدار: {new Date().toLocaleDateString("ar-EG")}
                  </p>
                  <p className="font-semibold">
                    كود العميل: #{activeStatementClient.id}
                  </p>
                </div>
              </div>

              <div className="bg-stone-50 rounded-xl p-4 border border-stone-200/80 flex flex-wrap justify-between gap-3 text-sm">
                <div>
                  <span className="text-xs text-stone-500 font-bold block">
                    اسم العميل
                  </span>
                  <span className="font-extrabold text-stone-900">
                    {activeStatementClient.name}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-stone-500 font-bold block">
                    الهاتف
                  </span>
                  <span className="font-bold text-stone-800">
                    {activeStatementClient.phone || "—"}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-stone-500 font-bold block">
                    العنوان
                  </span>
                  <span className="font-bold text-stone-800">
                    {activeStatementClient.address || "—"}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="bg-[#122b22] text-white rounded-2xl p-3.5">
                  <p className="text-[11px] text-emerald-200 font-bold">
                    إجمالي المسحوبات
                  </p>
                  <p className="text-base md:text-xl font-black mt-1">
                    {activeSummary.totalBilled.toLocaleString("en-US")}{" "}
                    <span className="text-xs font-normal">ج.م</span>
                  </p>
                </div>
                <div className="bg-emerald-700 text-white rounded-2xl p-3.5">
                  <p className="text-[11px] text-emerald-100 font-bold">
                    إجمالي المسدد
                  </p>
                  <p className="text-base md:text-xl font-black mt-1">
                    {activeSummary.totalPaid.toLocaleString("en-US")}{" "}
                    <span className="text-xs font-normal">ج.م</span>
                  </p>
                </div>
                <div className="bg-amber-500 text-stone-950 rounded-2xl p-3.5">
                  <p className="text-[11px] font-extrabold">صافي المتبقي</p>
                  <p className="text-base md:text-xl font-black mt-1">
                    {activeSummary.remaining.toLocaleString("en-US")}{" "}
                    <span className="text-xs font-bold">ج.م</span>
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-sm font-extrabold text-stone-800">
                  تفاصيل الشحنات والمسحوبات (
                  {activeSummary.clientShipments.length})
                </h3>
                <div className="overflow-x-auto border border-stone-200 rounded-xl">
                  <table className="w-full text-right border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-[#122b22] text-white">
                        <th className="p-3">التاريخ</th>
                        <th className="p-3">المشتل</th>
                        <th className="p-3">الصنف والنوع</th>
                        <th className="p-3">العدد</th>
                        <th className="p-3">السعر</th>
                        <th className="p-3">الإجمالي</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {activeSummary.clientShipments.length === 0 ? (
                        <tr>
                          <td
                            colSpan={6}
                            className="p-5 text-center text-stone-400 text-xs"
                          >
                            لا توجد شحنات مسجلة لهذا العميل حتى الآن
                          </td>
                        </tr>
                      ) : (
                        activeSummary.clientShipments.map((s) => (
                          <tr key={s.id} className="hover:bg-stone-50">
                            <td className="p-3 font-semibold text-stone-600">
                              {s.date}
                            </td>
                            <td className="p-3 text-xs font-bold">
                              {s.nursery === "main"
                                ? "المشتل الرئيسي"
                                : "مشتل على البير"}
                            </td>
                            <td className="p-3 font-bold text-stone-900">
                              {s.variety}{" "}
                              <span className="text-xs text-stone-500">
                                ({s.type})
                              </span>
                            </td>
                            <td className="p-3 font-bold">{s.quantity}</td>
                            <td className="p-3">
                              {s.unitPrice.toLocaleString("en-US")}
                            </td>
                            <td className="p-3 font-extrabold text-emerald-800">
                              {s.total.toLocaleString("en-US")} ج.م
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-sm font-extrabold text-stone-800">
                  سجل الدفعات المسددة ({activeSummary.clientPayments.length})
                </h3>
                <div className="overflow-x-auto border border-stone-200 rounded-xl">
                  <table className="w-full text-right border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-stone-100 text-stone-700 border-b border-stone-200">
                        <th className="p-3">التاريخ</th>
                        <th className="p-3">البيان</th>
                        <th className="p-3">المبلغ المسدد</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {activeSummary.clientPayments.length === 0 ? (
                        <tr>
                          <td
                            colSpan={3}
                            className="p-5 text-center text-stone-400 text-xs"
                          >
                            لا توجد دفعات مسددة لهذا العميل حتى الآن
                          </td>
                        </tr>
                      ) : (
                        activeSummary.clientPayments.map((p) => (
                          <tr key={p.id}>
                            <td className="p-3 font-semibold text-stone-600">
                              {p.date}
                            </td>
                            <td className="p-3 text-stone-800">
                              {p.description}
                            </td>
                            <td className="p-3 font-extrabold text-emerald-700">
                              {p.amount.toLocaleString("en-US")} ج.م
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="hidden print:grid grid-cols-2 gap-8 pt-10 text-center text-xs font-bold text-stone-700">
                <div>
                  <p>توقيع إدارة المشتل</p>
                  <div className="border-b border-stone-400 w-44 mx-auto mt-8" />
                </div>
                <div>
                  <p>توقيع العميل بالاستلام والمطابقة</p>
                  <div className="border-b border-stone-400 w-44 mx-auto mt-8" />
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center text-sm text-stone-400 font-bold">
              أضف عميلاً أولاً لعرض المستخلص الخاص به
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* القسم الثالث: طلبيات العملاء الخاصة وتجميع الكميات من المصادر */}
      {/* ========================================================= */}
      {subTab === "orders" && (
        <div className="space-y-5">
          {/* 1. نموذج إنشاء طلبية خاصة بعميل */}
          <div className="bg-white rounded-2xl border border-stone-200 shadow-xs p-4 md:p-5 space-y-4">
            <div>
              <h2 className="text-sm md:text-base font-extrabold text-stone-900 flex items-center gap-2">
                <PackageCheck size={18} className="text-emerald-700" />
                <span>إنشاء طلبية خاصة بعميل</span>
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                حدّد العميل والأصناف والأنواع المطلوبة له، ثم سجّل ما تم تجميعه من كل شخص أو مصدر
              </p>
            </div>

            <form onSubmit={handleCreateSpecialOrder} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-stone-600 block">
                    العميل
                  </label>
                  <select
                    value={
                      orderClientId || (clients[0] ? String(clients[0].id) : "")
                    }
                    onChange={(e) => setOrderClientId(e.target.value)}
                    className="w-full border border-stone-300 rounded-xl px-3 py-2.5 text-sm bg-white font-bold"
                    required
                  >
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-stone-600 block">
                    اسم / عنوان الطلبية
                  </label>
                  <input
                    type="text"
                    placeholder="مثلاً: طلبية زراعة المرحلة الأولى"
                    value={orderTitle}
                    onChange={(e) => setOrderTitle(e.target.value)}
                    className="w-full border border-stone-300 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-stone-600 flex items-center gap-1">
                    <Calendar size={13} className="text-emerald-700" />
                    <span>تاريخ الطلبية</span>
                  </label>
                  <input
                    type="date"
                    value={orderDate}
                    onChange={(e) => setOrderDate(e.target.value)}
                    className="w-full border border-stone-300 rounded-xl px-3 py-2.5 text-sm bg-white"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-stone-600 block">
                    ملاحظات (اختياري)
                  </label>
                  <input
                    type="text"
                    placeholder="أي ملاحظات تخص الطلبية..."
                    value={orderNotes}
                    onChange={(e) => setOrderNotes(e.target.value)}
                    className="w-full border border-stone-300 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              {/* إضافة بنود الأصناف المطلوبة داخل الطلبية */}
              <div className="bg-stone-50 border border-stone-200/80 rounded-2xl p-3.5 space-y-3">
                <p className="text-xs font-extrabold text-stone-700">
                  بنود الأصناف المطلوبة في هذه الطلبية:
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                  <select
                    value={draftVariety}
                    onChange={(e) => setDraftVariety(e.target.value)}
                    className="border border-stone-300 rounded-xl px-3 py-2 text-sm bg-white"
                  >
                    {varieties.map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>

                  <select
                    value={draftType}
                    onChange={(e) => setDraftType(e.target.value)}
                    className="border border-stone-300 rounded-xl px-3 py-2 text-sm bg-white"
                  >
                    {types.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>

                  <input
                    type="number"
                    min="1"
                    placeholder="العدد المطلوب"
                    value={draftReqQty}
                    onChange={(e) => setDraftReqQty(e.target.value)}
                    className="border border-stone-300 rounded-xl px-3 py-2 text-sm bg-white"
                  />

                  <button
                    type="button"
                    onClick={handleAddDraftItem}
                    className="bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 px-3 py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Plus size={15} /> إضافة بند للطلبية
                  </button>
                </div>

                {draftItems.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {draftItems.map((it) => (
                      <span
                        key={it.id}
                        className="inline-flex items-center gap-2 bg-white border border-stone-200 px-3 py-1.5 rounded-xl text-xs font-bold text-stone-800 shadow-2xs"
                      >
                        <span>
                          {it.variety} ({it.type}) — المطلوب:{" "}
                          <strong className="text-emerald-700">
                            {it.requiredQty.toLocaleString("en-US")}
                          </strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveDraftItem(it.id)}
                          className="text-red-500 hover:text-red-700 cursor-pointer"
                          title="حذف البند"
                        >
                          <X size={14} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="submit"
                className="bg-[#122b22] hover:bg-[#1b4033] text-white px-6 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus size={16} /> حفظ الطلبية الخاصة بالعميل
              </button>
            </form>
          </div>

          {/* 2. تصفية الطلبيات حسب العميل */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-stone-200">
            <span className="text-xs font-extrabold text-stone-700">
              الطلبيات المسجلة ({visibleOrders.length})
            </span>
            <select
              value={orderClientFilter}
              onChange={(e) => setOrderClientFilter(e.target.value)}
              className="border border-stone-300 rounded-xl px-3 py-2 text-xs font-bold bg-stone-50"
            >
              <option value="all">كل العملاء</option>
              {clients.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* 3. عرض الطلبيات وحالة التجميع من كل مصدر */}
          {visibleOrders.length === 0 ? (
            <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center text-xs text-stone-400 font-bold">
              لا توجد طلبيات خاصة مسجلة حتى الآن
            </div>
          ) : (
            <div className="space-y-4">
              {visibleOrders.map((order) => {
                const clientName =
                  clients.find((c) => c.id === order.clientId)?.name ||
                  "عميل";
                const totalRequired = order.items.reduce(
                  (sum, i) => sum + i.requiredQty,
                  0
                );
                const totalCollected = order.collections.reduce(
                  (sum, col) => sum + col.quantity,
                  0
                );
                const totalRemaining = Math.max(
                  0,
                  totalRequired - totalCollected
                );
                const progressPct =
                  totalRequired > 0
                    ? Math.min(
                        100,
                        Math.round((totalCollected / totalRequired) * 100)
                      )
                    : 0;

                return (
                  <div
                    key={order.id}
                    className="bg-white rounded-2xl border border-stone-200 shadow-xs p-4 md:p-5 space-y-4"
                  >
                    {/* رأس الطلبية */}
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-100 pb-3.5">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="bg-[#122b22] text-white text-xs font-extrabold px-3 py-1 rounded-full">
                            {clientName}
                          </span>
                          <h3 className="text-base font-extrabold text-stone-900">
                            {order.title}
                          </h3>
                        </div>
                        <p className="text-xs text-stone-500 font-semibold">
                          تاريخ الطلبية: {order.date}
                          {order.notes ? " • " + order.notes : ""}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openCollectionModal(order)}
                          className="bg-emerald-700 hover:bg-emerald-800 text-white px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                        >
                          <UserPlus size={14} /> تسجيل تجميع من مصدر
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAddingItemToOrder(order);
                            setExtraVariety(varieties[0] || "برحي");
                            setExtraType(types[0] || "بنت جورة");
                            setExtraReqQty("");
                          }}
                          className="bg-stone-100 hover:bg-stone-200 text-stone-800 px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Plus size={14} /> بند جديد
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (
                              window.confirm(
                                "هل أنت متأكد من حذف هذه الطلبية بالكامل؟"
                              )
                            ) {
                              onDeleteSpecialOrder(order.id);
                            }
                          }}
                          title="حذف الطلبية"
                          className="p-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 cursor-pointer"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>

                    {/* ملخص إجمالي الطلبية */}
                    <div className="grid grid-cols-3 gap-2.5 bg-stone-50 rounded-2xl p-3 text-center border border-stone-200/70">
                      <div>
                        <p className="text-[11px] text-stone-500 font-bold">
                          إجمالي المطلوب
                        </p>
                        <p className="text-sm sm:text-base font-black text-stone-900 mt-0.5">
                          {totalRequired.toLocaleString("en-US")}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-emerald-700 font-bold">
                          إجمالي ما تم تجميعه
                        </p>
                        <p className="text-sm sm:text-base font-black text-emerald-700 mt-0.5">
                          {totalCollected.toLocaleString("en-US")}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-amber-700 font-bold">
                          المتبقي للطلبية
                        </p>
                        <p className="text-sm sm:text-base font-black text-amber-700 mt-0.5">
                          {totalRemaining.toLocaleString("en-US")}
                        </p>
                      </div>
                    </div>

                    {/* شريط نسبة التجميع */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] font-bold text-stone-500">
                        <span>نسبة إنجاز التجميع</span>
                        <span>{progressPct}%</span>
                      </div>
                      <div className="w-full bg-stone-200 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-emerald-600 h-full transition-all rounded-full"
                          style={{ width: progressPct + "%" }}
                        />
                      </div>
                    </div>

                    {/* تفصيل كل بند مطلوب ومن أين تم التجميع */}
                    <div className="space-y-3">
                      {order.items.map((item) => {
                        const itemCols = order.collections.filter(
                          (c) => c.orderItemId === item.id
                        );
                        const collectedForItem = itemCols.reduce(
                          (sum, c) => sum + c.quantity,
                          0
                        );
                        const remForItem = Math.max(
                          0,
                          item.requiredQty - collectedForItem
                        );
                        const isCompleted = collectedForItem >= item.requiredQty;

                        return (
                          <div
                            key={item.id}
                            className="border border-stone-200 rounded-2xl p-3.5 space-y-2.5 bg-white"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                {isCompleted ? (
                                  <CheckCircle2
                                    size={17}
                                    className="text-emerald-600 shrink-0"
                                  />
                                ) : (
                                  <Clock
                                    size={17}
                                    className="text-amber-500 shrink-0"
                                  />
                                )}
                                <span className="font-extrabold text-sm text-stone-900">
                                  {item.variety}
                                </span>
                                <span className="text-xs font-bold bg-stone-100 text-stone-700 px-2.5 py-0.5 rounded-full">
                                  {item.type}
                                </span>
                              </div>

                              <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
                                <span className="bg-stone-100 text-stone-800 px-2.5 py-1 rounded-lg">
                                  المطلوب: {item.requiredQty.toLocaleString("en-US")}
                                </span>
                                <span className="bg-emerald-50 text-emerald-800 px-2.5 py-1 rounded-lg">
                                  تم تجميعه:{" "}
                                  {collectedForItem.toLocaleString("en-US")}
                                </span>
                                <span className="bg-amber-50 text-amber-800 px-2.5 py-1 rounded-lg">
                                  باقي: {remForItem.toLocaleString("en-US")}
                                </span>
                              </div>
                            </div>

                            {/* قائمة الأشخاص/المصادر اللي جابوا لهذا البند */}
                            {itemCols.length === 0 ? (
                              <p className="text-xs text-stone-400 pr-6">
                                لم يتم تسجيل تجميع لهذا البند من أي مصدر بعد.
                              </p>
                            ) : (
                              <div className="pr-2 sm:pr-6 space-y-1.5">
                                <p className="text-[11px] font-bold text-stone-500">
                                  المصادر والأشخاص المسجّلون لهذا البند:
                                </p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  {itemCols.map((col) => (
                                    <div
                                      key={col.id}
                                      className="flex items-center justify-between gap-2 bg-stone-50 border border-stone-200/70 rounded-xl px-3 py-2 text-xs"
                                    >
                                      <div className="min-w-0">
                                        <p className="font-extrabold text-stone-800 truncate">
                                          {col.sourceName}
                                        </p>
                                        <p className="text-[11px] text-stone-500">
                                          {col.date}
                                          {col.notes ? " • " + col.notes : ""}
                                        </p>
                                      </div>

                                      <div className="flex items-center gap-2 shrink-0">
                                        <span className="font-black text-emerald-700">
                                          {col.quantity.toLocaleString("en-US")}{" "}
                                          فسيلة
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            onDeleteOrderCollection(
                                              order.id,
                                              col.id
                                            )
                                          }
                                          title="حذف سطر التجميع"
                                          className="text-red-500 hover:bg-red-50 p-1 rounded-lg cursor-pointer"
                                        >
                                          <Trash2 size={13} />
                                        </button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* نافذة تحصيل دفعة من العميل */}
      {/* ========================================================= */}
      {paymentClient && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 print:hidden">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-stone-200">
            <div className="bg-[#122b22] text-white px-5 py-4 flex items-center justify-between">
              <h3 className="text-base font-extrabold">
                تحصيل دفعة — {paymentClient.name}
              </h3>
              <button
                type="button"
                onClick={() => setPaymentClient(null)}
                className="p-1 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handlePaymentSubmit} className="p-5 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-stone-600 block">
                  المبلغ المحصّل (ج.م)
                </label>
                <input
                  type="number"
                  min="1"
                  placeholder="أدخل المبلغ..."
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="w-full border border-stone-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-emerald-700"
                  required
                  autoFocus
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-stone-600 block">
                  ملاحظات (نقدي / تحويل / رقم إيصال)
                </label>
                <input
                  type="text"
                  placeholder="اختياري..."
                  value={payNotes}
                  onChange={(e) => setPayNotes(e.target.value)}
                  className="w-full border border-stone-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-emerald-700"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 bg-emerald-700 hover:bg-emerald-800 text-white py-2.5 rounded-xl text-sm font-bold cursor-pointer"
                >
                  تأكيد التحصيل وإضافة للخزينة
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentClient(null)}
                  className="px-5 bg-stone-100 hover:bg-stone-200 text-stone-700 py-2.5 rounded-xl text-sm font-bold cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* نافذة تسجيل تجميع كمية من شخص / مصدر */}
      {/* ========================================================= */}
      {collectingOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 print:hidden">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-stone-200">
            <div className="bg-[#122b22] text-white px-5 py-4 flex items-center justify-between">
              <h3 className="text-base font-extrabold">
                تسجيل تجميع — {collectingOrder.title}
              </h3>
              <button
                type="button"
                onClick={() => setCollectingOrder(null)}
                className="p-1 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveCollection} className="p-5 space-y-3.5">
              <div className="space-y-1">
                <label className="text-xs font-bold text-stone-600 block">
                  البند المطلوب في الطلبية
                </label>
                <select
                  value={colItemId || collectingOrder.items[0]?.id || ""}
                  onChange={(e) => setColItemId(e.target.value)}
                  className="w-full border border-stone-300 rounded-xl px-3 py-2.5 text-sm bg-white font-bold"
                  required
                >
                  {collectingOrder.items.map((it) => {
                    const done = collectingOrder.collections
                      .filter((c) => c.orderItemId === it.id)
                      .reduce((s, c) => s + c.quantity, 0);
                    return (
                      <option key={it.id} value={it.id}>
                        {it.variety} ({it.type}) — المطلوب: {it.requiredQty} | جمّعت:{" "}
                        {done}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-stone-600 block">
                  اسم الشخص / المصدر (منين جبت؟)
                </label>
                <input
                  type="text"
                  list="known-sources-list"
                  placeholder="اكتب اسم الشخص أو المزرعة..."
                  value={colSourceName}
                  onChange={(e) => setColSourceName(e.target.value)}
                  className="w-full border border-stone-300 rounded-xl px-3.5 py-2.5 text-sm"
                  required
                  autoFocus
                />
                {knownSources.length > 0 && (
                  <datalist id="known-sources-list">
                    {knownSources.map((src) => (
                      <option key={src} value={src} />
                    ))}
                  </datalist>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-stone-600 block">
                    العدد المجمّع
                  </label>
                  <input
                    type="number"
                    min="1"
                    placeholder="0"
                    value={colQty}
                    onChange={(e) => setColQty(e.target.value)}
                    className="w-full border border-stone-300 rounded-xl px-3 py-2.5 text-sm"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-stone-600 block">
                    التاريخ
                  </label>
                  <input
                    type="date"
                    value={colDate}
                    onChange={(e) => setColDate(e.target.value)}
                    className="w-full border border-stone-300 rounded-xl px-3 py-2.5 text-sm bg-white"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-stone-600 block">
                  ملاحظات (اختياري)
                </label>
                <input
                  type="text"
                  placeholder="مثلاً: دفعة أولى / تم الاستلام..."
                  value={colNotes}
                  onChange={(e) => setColNotes(e.target.value)}
                  className="w-full border border-stone-300 rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 bg-emerald-700 hover:bg-emerald-800 text-white py-2.5 rounded-xl text-sm font-bold cursor-pointer"
                >
                  حفظ التجميع
                </button>
                <button
                  type="button"
                  onClick={() => setCollectingOrder(null)}
                  className="px-5 bg-stone-100 hover:bg-stone-200 text-stone-700 py-2.5 rounded-xl text-sm font-bold cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* نافذة إضافة بند مطلوب جديد لطلبية قائمة */}
      {/* ========================================================= */}
      {addingItemToOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 print:hidden">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-stone-200">
            <div className="bg-[#122b22] text-white px-5 py-4 flex items-center justify-between">
              <h3 className="text-base font-extrabold">
                إضافة بند جديد — {addingItemToOrder.title}
              </h3>
              <button
                type="button"
                onClick={() => setAddingItemToOrder(null)}
                className="p-1 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveExtraItem} className="p-5 space-y-3.5">
              <div className="space-y-1">
                <label className="text-xs font-bold text-stone-600 block">
                  الصنف
                </label>
                <select
                  value={extraVariety}
                  onChange={(e) => setExtraVariety(e.target.value)}
                  className="w-full border border-stone-300 rounded-xl px-3 py-2.5 text-sm bg-white"
                >
                  {varieties.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-stone-600 block">
                  النوع
                </label>
                <select
                  value={extraType}
                  onChange={(e) => setExtraType(e.target.value)}
                  className="w-full border border-stone-300 rounded-xl px-3 py-2.5 text-sm bg-white"
                >
                  {types.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-stone-600 block">
                  العدد المطلوب
                </label>
                <input
                  type="number"
                  min="1"
                  placeholder="0"
                  value={extraReqQty}
                  onChange={(e) => setExtraReqQty(e.target.value)}
                  className="w-full border border-stone-300 rounded-xl px-3.5 py-2.5 text-sm"
                  required
                  autoFocus
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 bg-[#122b22] hover:bg-[#1b4033] text-white py-2.5 rounded-xl text-sm font-bold cursor-pointer"
                >
                  إضافة البند
                </button>
                <button
                  type="button"
                  onClick={() => setAddingItemToOrder(null)}
                  className="px-5 bg-stone-100 hover:bg-stone-200 text-stone-700 py-2.5 rounded-xl text-sm font-bold cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}