import { useEffect, useState } from "react";
import api from "../api/api";

export default function Orders() {
  const [orders, setOrders] = useState([]);

  const loadOrders = async () => {
    const response = await api.get("/orders/");
    const data = response.data.results || response.data;
    setOrders(data);
  };

  useEffect(() => {
    loadOrders();
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>My Orders</h1>
          <p className="page-subtitle">Track your order status and payment details.</p>
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="card empty-state">
          <h3>No orders found</h3>
          <p>Your placed orders will appear here.</p>
        </div>
      ) : (
        orders.map((order) => (
          <div className="card order-card" key={order.id}>
            <div className="order-top">
              <div>
                <h3>Order #{order.id}</h3>
                <p>{order.created_at}</p>
              </div>

              <span className={order.status === "PAID" ? "order-status paid" : "order-status pending"}>
                {order.status}
              </span>
            </div>

            <div className="order-summary">
              <p><strong>Total:</strong> ₹{order.total_amount}</p>
              <p><strong>Discount:</strong> ₹{order.discount_amount}</p>
              <p><strong>Final Amount:</strong> ₹{order.final_amount}</p>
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

            {order.status === "PAID" && (
              <p className="success">Payment completed successfully.</p>
            )}
          </div>
        ))
      )}
    </div>
  );
}
