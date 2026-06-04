import { useEffect, useState } from "react";
import api from "../api/api";
import Toast from "../components/Toast";

const TIMELINE = [
  "PENDING",
  "PAID",
  "PROCESSING",
  "PACKED",
  "SHIPPED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
];

const INVOICE_STATUSES = [
  "PAID",
  "PROCESSING",
  "PACKED",
  "SHIPPED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "RETURN_REQUESTED",
  "RETURNED",
  "REFUNDED",
];

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [toast, setToast] = useState({ type: "", message: "" });
  const [loading, setLoading] = useState(false);

  const loadOrders = async () => {
    try {
      setLoading(true);
      const response = await api.get("/orders/");
      setOrders(response.data.results || response.data);
    } catch (err) {
      setToast({ type: "error", message: "Unable to load orders." });
    } finally {
      setLoading(false);
    }
  };

  const cancelOrder = async (orderId) => {
    if (!window.confirm("Cancel this order?")) return;

    try {
      await api.post(`/orders/${orderId}/cancel/`, {
        note: "Cancelled by customer from order page.",
      });

      setToast({ type: "success", message: "Order cancelled successfully." });
      loadOrders();
    } catch (err) {
      const apiError = err?.response?.data?.error || "Unable to cancel order.";
      setToast({ type: "error", message: apiError });
    }
  };

  const requestReturn = async (orderId) => {
    const note = prompt("Please enter return reason", "Product return requested.");

    if (note === null) return;

    try {
      await api.post(`/orders/${orderId}/return-request/`, {
        note,
      });

      setToast({ type: "success", message: "Return request submitted." });
      loadOrders();
    } catch (err) {
      const apiError = err?.response?.data?.error || "Unable to request return.";
      setToast({ type: "error", message: apiError });
    }
  };

  const downloadInvoice = async (orderId) => {
    try {
      const response = await api.get(`/orders/${orderId}/invoice/`, {
        responseType: "blob",
      });

      const fileURL = window.URL.createObjectURL(new Blob([response.data]));
      const fileLink = document.createElement("a");

      fileLink.href = fileURL;
      fileLink.setAttribute("download", `invoice-order-${orderId}.pdf`);
      document.body.appendChild(fileLink);
      fileLink.click();
      fileLink.remove();

      window.URL.revokeObjectURL(fileURL);

      setToast({ type: "success", message: "Invoice downloaded successfully." });
    } catch (err) {
      setToast({
        type: "error",
        message: "Invoice is not available for this order.",
      });
    }
  };

  const statusLabel = (status) => status.replaceAll("_", " ");

  const timelineIndex = (status) => {
    const index = TIMELINE.indexOf(status);
    return index === -1 ? -1 : index;
  };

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
          <h1>My Orders</h1>
          <p className="page-subtitle">Track your orders, delivery and return status.</p>
        </div>
      </div>

      {loading ? (
        <div className="card">
          <p>Loading orders...</p>
        </div>
      ) : orders.length === 0 ? (
        <div className="card empty-state">
          <h3>No orders yet</h3>
          <p>Your placed orders will appear here.</p>
        </div>
      ) : (
        orders.map((order) => {
          const currentIndex = timelineIndex(order.status);

          return (
            <div className="card order-card" key={order.id}>
              <div className="order-top">
                <div>
                  <h3>Order #{order.id}</h3>
                  <p>{new Date(order.created_at).toLocaleString()}</p>
                </div>

                <span className={`order-status status-${order.status.toLowerCase()}`}>
                  {statusLabel(order.status)}
                </span>
              </div>

              {!["CANCELLED", "RETURN_REQUESTED", "RETURNED", "REFUNDED"].includes(order.status) && (
                <div className="order-timeline">
                  {TIMELINE.map((status, index) => (
                    <div
                      className={
                        index <= currentIndex
                          ? "timeline-step completed"
                          : "timeline-step"
                      }
                      key={status}
                    >
                      <span></span>
                      <p>{statusLabel(status)}</p>
                    </div>
                  ))}
                </div>
              )}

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

              <div className="order-actions">
                {INVOICE_STATUSES.includes(order.status) && (
                  <button
                    className="secondary-btn"
                    onClick={() => downloadInvoice(order.id)}
                  >
                    Download Invoice
                  </button>
                )}

                {["PENDING", "PAID", "PROCESSING", "PACKED"].includes(order.status) && (
                  <button className="danger-btn" onClick={() => cancelOrder(order.id)}>
                    Cancel Order
                  </button>
                )}

                {order.status === "DELIVERED" && (
                  <button className="secondary-btn" onClick={() => requestReturn(order.id)}>
                    Request Return
                  </button>
                )}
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
          );
        })
      )}
    </div>
  );
}
