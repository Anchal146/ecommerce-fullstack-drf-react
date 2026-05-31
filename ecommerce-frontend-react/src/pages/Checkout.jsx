import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/api";
import Toast from "../components/Toast";

export default function Checkout() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    shipping_address: "Noida, Uttar Pradesh",
    coupon_code: "",
    payment_method: "UPI",
  });

  const [toast, setToast] = useState({ type: "", message: "" });
  const [successStep, setSuccessStep] = useState("");
  const [loading, setLoading] = useState(false);

  const checkout = async (event) => {
    event.preventDefault();
    setSuccessStep("");
    setLoading(true);

    try {
      setSuccessStep("Creating your order...");

      const response = await api.post("/orders/checkout/", {
        shipping_address: form.shipping_address,
        coupon_code: form.coupon_code,
      });

      const order = response.data;

      if (form.payment_method === "COD") {
        setSuccessStep("Cash on Delivery selected. Order placed successfully.");

        setTimeout(() => {
          navigate("/payment-success", {
            state: {
              orderId: order.id,
              paymentMethod: "Cash on Delivery",
            },
          });
        }, 1000);

        return;
      }

      setSuccessStep("Opening secure payment gateway...");

      await api.post("/payments/initiate/", {
        order_id: order.id,
      });

      setSuccessStep("Processing payment...");

      await api.post("/payments/success/", {
        order_id: order.id,
      });

      setSuccessStep("Payment successful.");

      setTimeout(() => {
        navigate("/payment-success", {
          state: {
            orderId: order.id,
            paymentMethod: form.payment_method,
          },
        });
      }, 1000);
    } catch (err) {
      const apiError =
        err?.response?.data?.error ||
        err?.response?.data?.detail ||
        "Checkout failed. Please check cart and stock.";

      setToast({ type: "error", message: apiError });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="checkout-layout">
      <Toast
        type={toast.type}
        message={toast.message}
        onClose={() => setToast({ type: "", message: "" })}
      />

      <div className="checkout-card card">
        <h2>Checkout</h2>
        <p className="page-subtitle">Enter shipping address and select payment method.</p>

        {successStep && <p className="success">{successStep}</p>}

        <form onSubmit={checkout}>
          <label>Shipping Address</label>
          <textarea
            placeholder="Shipping Address"
            value={form.shipping_address}
            onChange={(e) => setForm({ ...form, shipping_address: e.target.value })}
            required
          />

          <label>Coupon Code Optional</label>
          <input
            type="text"
            placeholder="WELCOME10"
            value={form.coupon_code}
            onChange={(e) => setForm({ ...form, coupon_code: e.target.value })}
          />

          <label>Payment Method</label>

          <div className="payment-options">
            <label className={form.payment_method === "UPI" ? "payment-option active" : "payment-option"}>
              <input
                type="radio"
                name="payment_method"
                value="UPI"
                checked={form.payment_method === "UPI"}
                onChange={(e) => setForm({ ...form, payment_method: e.target.value })}
              />
              <span>📱 UPI</span>
              <small>Pay using Google Pay, PhonePe, Paytm</small>
            </label>

            <label className={form.payment_method === "CARD" ? "payment-option active" : "payment-option"}>
              <input
                type="radio"
                name="payment_method"
                value="CARD"
                checked={form.payment_method === "CARD"}
                onChange={(e) => setForm({ ...form, payment_method: e.target.value })}
              />
              <span>💳 Card</span>
              <small>Credit or Debit Card</small>
            </label>

            <label className={form.payment_method === "COD" ? "payment-option active" : "payment-option"}>
              <input
                type="radio"
                name="payment_method"
                value="COD"
                checked={form.payment_method === "COD"}
                onChange={(e) => setForm({ ...form, payment_method: e.target.value })}
              />
              <span>📦 Cash on Delivery</span>
              <small>Pay when order arrives</small>
            </label>
          </div>

          <button className="primary-btn full-width" type="submit" disabled={loading}>
            {loading ? "Processing..." : "Place Order"}
          </button>
        </form>
      </div>

      <div className="payment-preview card">
        <h3>Secure Payment</h3>
        <p>Your payment is protected using a dummy secure payment flow for demo.</p>

        <div className="payment-visual">
          <span>🔒</span>
          <h2>Safe Checkout</h2>
        </div>
      </div>
    </div>
  );
}
