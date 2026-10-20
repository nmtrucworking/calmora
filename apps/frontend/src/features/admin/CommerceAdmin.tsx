import { useEffect, useState, type FormEvent } from "react";
import { Link } from "@app/router/RouterContext";
import {
  getAdminQuote, listAdminNotifications, listAdminOrders, listAdminSubmissions, retryAdminNotification, sendAdminQuote, updateAdminOrder,
  type AdminNotification, type AdminOrder, type AdminQuote,
} from "./adminApi";
import type { Submission } from "./types";

const money = (value: number) => new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(value);
const statuses: AdminOrder["status"][] = ["pending_confirmation", "confirmed", "preparing", "shipped", "delivered", "cancelled"];

function OrderRow({ order, onUpdated }: { order: AdminOrder; onUpdated: (value: AdminOrder) => void }) {
  const [status, setStatus] = useState(order.status);
  const [paymentStatus, setPaymentStatus] = useState(order.paymentStatus);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save() {
    setBusy(true);
    setError("");
    try {
      const updated = await updateAdminOrder(order.id, { status, paymentStatus, note });
      onUpdated({ ...order, ...updated });
      setNote("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Không thể cập nhật đơn.");
    } finally {
      setBusy(false);
    }
  }

  return <article className="adminCard" style={{ padding: 22, display: "grid", gap: 14 }}>
    <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}><div><strong>{order.id}</strong><p>{order.customerName} · {order.customerEmail}</p><Link href={`/admin/submissions/${order.submissionId}`}>Xem yêu cầu gốc</Link></div><div><strong>{money(order.totalAmount)}</strong><p>{order.paymentMethod} · {order.paymentStatus}</p></div></div>
    <div className="adminInfoGrid"><label className="adminField">Trạng thái<select className="adminSelect" value={status} onChange={(event) => setStatus(event.target.value as AdminOrder["status"])}>{statuses.map((value) => <option key={value} value={value}>{value}</option>)}</select></label><label className="adminField">Thanh toán<select className="adminSelect" value={paymentStatus} onChange={(event) => setPaymentStatus(event.target.value as AdminOrder["paymentStatus"])}><option value="unpaid">Chưa nhận tiền</option><option value="paid">Đã nhận tiền</option><option value="refunded">Đã hoàn tiền</option></select></label></div>
    <label className="adminField">Ghi chú vận hành<input value={note} onChange={(event) => setNote(event.target.value)} maxLength={2000} placeholder="Mã vận đơn, ghi chú xác nhận, lý do hủy..." /></label>
    {error ? <p role="alert" style={{ color: "#a33" }}>{error}</p> : null}
    <button className="adminButton adminButton--primary" type="button" disabled={busy} onClick={() => { void save(); }}>{busy ? "Đang lưu..." : "Cập nhật đơn"}</button>
  </article>;
}

export default function CommerceAdminPage() {
  const [requests, setRequests] = useState<Submission[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [quote, setQuote] = useState<AdminQuote | null>(null);
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [shipping, setShipping] = useState("0");
  const [note, setNote] = useState("");
  const [stockConfirmed, setStockConfirmed] = useState(false);
  const [expiresDays, setExpiresDays] = useState(7);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const selected = requests.find((item) => item.id === selectedId);

  useEffect(() => {
    let active = true;
    void Promise.all([listAdminSubmissions({ kind: "pre-order", pageSize: 100 }), listAdminOrders(), listAdminNotifications()])
      .then(([requestResult, orderResult, noticeResult]) => {
        if (!active) return;
        setRequests(requestResult.data);
        setOrders(orderResult);
        setNotifications(noticeResult);
        setSelectedId((current) => current || requestResult.data[0]?.id || "");
      })
      .catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : "Không thể tải dữ liệu thương mại."); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    let active = true;
    void getAdminQuote(selectedId).then((value) => {
      if (!active) return;
      setQuote(value);
      setPrices(Object.fromEntries((value?.items ?? []).map((item) => [`${item.productId}:${item.variantId}`, String(item.unitPrice)])));
      setShipping(String(value?.shippingAmount ?? 0));
    }).catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : "Không thể tải báo giá."); });
    return () => { active = false; };
  }, [selectedId]);

  async function submitQuote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const unitPrices = Object.fromEntries((selected.items ?? []).map((item) => {
        const key = `${item.productId}:${item.variantId}`;
        return [key, Number(prices[key])];
      }));
      const result = await sendAdminQuote(selected.id, {
        unitPrices,
        shippingAmount: Number(shipping),
        stockConfirmed,
        note,
        expiresDays,
      });
      setQuote(result);
      setMessage(`Đã tạo báo giá phiên bản ${result.version}. Thông báo email/Zalo được xếp hàng và hiển thị trạng thái bên dưới.`);
      setNotifications(await listAdminNotifications());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Không thể gửi báo giá.");
    } finally {
      setBusy(false);
    }
  }

  return <div style={{ display: "grid", gap: 26 }}>
    <header><p className="adminPageEyebrow">Senova Operations</p><h1>Đơn hàng & báo giá</h1><p>Kiểm tra khả dụng, gửi giá chốt và phí giao. Khách tự chấp nhận báo giá trước khi đơn hàng được tạo.</p></header>
    {error ? <p role="alert" className="adminCard" style={{ padding: 16, color: "#a33" }}>{error}</p> : null}
    {message ? <p role="status" className="adminCard" style={{ padding: 16 }}>{message}</p> : null}
    <section className="adminCard" style={{ padding: 24, display: "grid", gap: 20 }}>
      <div><h2 style={{ margin: 0 }}>Báo giá yêu cầu đặt trước</h2><p>Giá được nhập theo từng biến thể từ yêu cầu gốc. Chỉ gửi sau khi đã kiểm tra tồn thực tế.</p></div>
      <label className="adminField">Chọn yêu cầu<select className="adminSelect" value={selectedId} onChange={(event) => { setSelectedId(event.target.value); setMessage(""); }}><option value="">Chọn yêu cầu</option>{requests.map((item) => <option key={item.id} value={item.id}>{item.id} · {item.customer.name}</option>)}</select></label>
      {selected ? <><div className="adminInfoGrid"><div><strong>{selected.customer.name}</strong><p>{selected.customer.email} · {selected.customer.phone}</p></div><div><strong>Phương thức khách dự kiến</strong><p>{selected.paymentPreference || "Chưa chọn"}</p></div></div><p>Giao hàng: {selected.shippingAddress ? `${selected.shippingAddress.recipientName} · ${selected.shippingAddress.recipientPhone} · ${selected.shippingAddress.street}, ${selected.shippingAddress.ward}, ${selected.shippingAddress.district}, ${selected.shippingAddress.province}` : "Chưa có địa chỉ — cần liên hệ bổ sung trước khi báo giá"}</p><p>Hướng dẫn giao: {selected.deliveryPreference || "Chưa có"}</p>{selected.giftMessage ? <p>Lời nhắn quà: {selected.giftMessage}</p> : null}
        <form onSubmit={(event) => { void submitQuote(event); }} style={{ display: "grid", gap: 16 }}>
          {(selected.items ?? []).map((item) => { const key = `${item.productId}:${item.variantId}`; return <label className="adminField" key={key}>{item.quantity} × {item.productName} · {item.variantName}<input type="number" min="1" step="1" required value={prices[key] ?? ""} onChange={(event) => setPrices((current) => ({ ...current, [key]: event.target.value }))} placeholder="Giá mỗi đơn vị (VND)" /></label>; })}
          <div className="adminInfoGrid"><label className="adminField">Phí giao hàng (VND)<input type="number" min="0" step="1" required value={shipping} onChange={(event) => setShipping(event.target.value)} /></label><label className="adminField">Hiệu lực (ngày)<input type="number" min="1" max="30" step="1" required value={expiresDays} onChange={(event) => setExpiresDays(Number(event.target.value))} /></label></div>
          <label className="adminField">Ghi chú hiển thị cho khách<textarea value={note} onChange={(event) => setNote(event.target.value)} maxLength={2000} /></label>
          <label style={{ display: "flex", gap: 10, alignItems: "center" }}><input type="checkbox" checked={stockConfirmed} onChange={(event) => setStockConfirmed(event.target.checked)} required />Tôi đã kiểm tra khả dụng và khả năng giao hàng của toàn bộ cấu hình.</label>
          {quote ? <p>Báo giá hiện tại: phiên bản {quote.version} · {money(quote.totalAmount)} · {quote.status}{quote.expired ? " · đã hết hạn" : ""}</p> : null}
          <button className="adminButton adminButton--primary" type="submit" disabled={busy || !selected.items?.length || Boolean(quote && quote.status !== "sent")}>{busy ? "Đang gửi..." : "Gửi báo giá cho khách"}</button>
        </form>
      </> : null}
    </section>
    <section style={{ display: "grid", gap: 14 }}><h2>Đơn hàng đã được khách chấp nhận</h2>{orders.length ? orders.map((order) => <OrderRow key={order.id} order={order} onUpdated={(updated) => setOrders((current) => current.map((item) => item.id === updated.id ? updated : item))} />) : <div className="adminCard" style={{ padding: 24 }}>Chưa có đơn hàng. Đơn sẽ xuất hiện sau khi khách chấp nhận báo giá.</div>}</section>
    <section className="adminCard" style={{ padding: 22, display: "grid", gap: 12 }}><div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}><div><h2 style={{ margin: 0 }}>Thông báo khách hàng</h2><p>Email/Zalo chỉ được đánh dấu đã gửi sau khi dịch vụ gửi trả thành công.</p></div><button className="adminButton" type="button" onClick={() => { void listAdminNotifications().then(setNotifications).catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Không thể tải thông báo.")); }}>Tải lại</button></div>
      {notifications.length ? notifications.map((item) => <div key={item.id} style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 10, borderTop: "1px solid #ddd", paddingTop: 10, fontSize: 13 }}><span>{item.eventType} · {item.channel} · {item.recipient}</span><span>{item.status} · {item.attempts} lần{item.lastError ? ` · ${item.lastError}` : ""}</span>{item.status === "failed" ? <button className="adminButton" type="button" onClick={() => { void retryAdminNotification(item.id).then(() => listAdminNotifications()).then(setNotifications).catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Không thể thử lại.")); }}>Thử gửi lại</button> : null}</div>) : <p>Chưa có thông báo.</p>}
    </section>
  </div>;
}
