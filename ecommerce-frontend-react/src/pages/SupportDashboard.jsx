import { useEffect, useState } from "react";
import api from "../api/api";
import Toast from "../components/Toast";

const STATUSES = [
  "PENDING",
  "PAID",
  "PROCESSING",
  "PACKED",
  "SHIPPED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
  "RETURN_REQUESTED",
  "RETURNED",
  "REFUNDED",
];

export default function SupportDashboard() {
  const [orders, setOrders] = useState([]);
  const [toast, setToast] = useState({ type: "", message: "" });
  const [loading, setLoading] = useState(false);
  const [note, setNote] = useState("");

  const loadOrders = async () => {
    try {
      setLoading(true);
      const response = await api.get("/orders/support/all/");
      setOrders(response.data.results || response.data);
    } catch (err) {
      setToast({ type: "error", message: "Unable to load support orders." });
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (orderId, status) => {
    try {
      await api.patch(`/orders/support/${orderId}/status/`, {
        status,
        note: note || `Status updated to ${status}`,
      });

      setToast({ type: "success", message: "Order status updated successfully." });
      setNote("");
      loadOrders();
    } catch (err) {
      const apiError =
        err?.response?.data?.error ||
        err?.response?.data?.detail ||
        "Unable to update order status.";

      setToast({ type: "error", message: apiError });
    }
  };

  const statusLabel = (status) => status.replaceAll("_", " ");

  useEffect(() => {
    loadOrders();
  }, []);

  return (
    <div>
      <Toast
        type={toast.type}
        message={toast.message}
        onClose={() => setToast({ type: "", message: "" })}
      />

      <div className="page-header">
        <div>
          <h1>Support Dashboard</h1>
          <p className="page-subtitle">
            Manage order lifecycle from payment to delivery, return and refund.
          </p>
        </div>

        <button className="secondary-btn" onClick={loadOrders}>
          Refresh
        </button>
      </div>

      <div className="support-note card">
        <label>Status Update Note Optional</label>
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Example: Order packed and handed over to courier."
        />
      </div>

      {loading ? (
        <div className="card">
          <p>Loading orders...</p>
        </div>
      ) : orders.length === 0 ? (
        <div className="card empty-state">
          <h3>No orders found</h3>
          <p>Orders will appear here after customers place them.</p>
        </div>
      ) : (
        orders.map((order) => (
          <div className="card order-card" key={order.id}>
            <div className="order-top">
              <div>
                <h3>Order #{order.id}</h3>
                <p>User ID: {order.user}</p>
                <p>{new Date(order.created_at).toLocaleString()}</p>
              </div>

              <span className={`order-status status-${order.status.toLowerCase()}`}>
                {statusLabel(order.status)}
              </span>
            </div>

            <div className="order-summary">
              <p><strong>Total:</strong> ₹{order.total_amount}</p>
              <p><strong>Discount:</strong> ₹{order.discount_amount}</p>
              <p><strong>Final:</strong> ₹{order.final_amount}</p>
            </div>

            <p><strong>Address:</strong> {order.shipping_address}</p>

            <h4>Items</h4>
            {order.items.map((item) => (
              <div className="order-item" key={item.id}>
                <span>{item.product_name}</span>
                <span>Qty: {item.quantity}</span>
                <span>₹{item.subtotal}</span>
              </div>
            ))}

            <div className="support-status-box">
              <label>Update Status</label>
              <select
                value={order.status}
                onChange={(e) => updateStatus(order.id, e.target.value)}
              >
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {statusLabel(status)}
                  </option>
                ))}
              </select>
            </div>

            {order.status_history?.length > 0 && (
              <div className="status-history">
                <h4>Status History</h4>
                {order.status_history.map((history) => (
                  <div className="history-row" key={history.id}>
                    <span>{statusLabel(history.old_status || "CREATED")}</span>
                    <strong>→</strong>
                    <span>{statusLabel(history.new_status)}</span>
                    <small>{new Date(history.created_at).toLocaleString()}</small>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
}
