import { Link, useLocation } from "react-router-dom";

export default function PaymentSuccess() {
  const location = useLocation();
  const orderId = location.state?.orderId;
  const paymentMethod = location.state?.paymentMethod || "Online Payment";

  return (
    <div className="success-page">
      <div className="success-card card">
        <div className="success-icon">✓</div>

        <h1>Order Placed Successfully</h1>

        <p>
          Your order has been placed successfully using{" "}
          <strong>{paymentMethod}</strong>.
        </p>

        {orderId && <p className="order-id">Order ID: #{orderId}</p>}

        <div className="success-actions">
          <Link className="button-link" to="/orders">
            View My Orders
          </Link>

          <Link className="secondary-link" to="/products">
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
