import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/api";
import Toast from "../components/Toast";

export default function Cart() {
  const [cart, setCart] = useState(null);
  const [toast, setToast] = useState({ type: "", message: "" });
  const [loading, setLoading] = useState(true);

  const loadCart = async () => {
    try {
      setLoading(true);
      const response = await api.get("/cart/");
      setCart(response.data);
    } catch (err) {
      setToast({ type: "error", message: "Unable to load cart." });
    } finally {
      setLoading(false);
    }
  };

  const updateQuantity = async (itemId, quantity) => {
    if (quantity <= 0) {
      removeItem(itemId);
      return;
    }

    try {
      await api.patch(`/cart/items/${itemId}/update/`, {
        quantity,
      });

      setToast({ type: "success", message: "Cart updated successfully." });
      loadCart();
    } catch (err) {
      const apiError =
        err?.response?.data?.error ||
        err?.response?.data?.detail ||
        "Unable to update cart.";

      setToast({ type: "error", message: apiError });
    }
  };

  const removeItem = async (itemId) => {
    try {
      await api.delete(`/cart/items/${itemId}/remove/`);
      setToast({ type: "success", message: "Item removed from cart." });
      loadCart();
    } catch (err) {
      setToast({ type: "error", message: "Unable to remove item." });
    }
  };

  const clearCart = async () => {
    try {
      await api.delete("/cart/clear/");
      setToast({ type: "success", message: "Cart cleared successfully." });
      loadCart();
    } catch (err) {
      setToast({ type: "error", message: "Unable to clear cart." });
    }
  };

  useEffect(() => {
    loadCart();
  }, []);

  if (loading) {
    return (
      <div className="card">
        <p>Loading cart...</p>
      </div>
    );
  }

  if (!cart) {
    return (
      <div className="card">
        <p>Cart not found.</p>
      </div>
    );
  }

  return (
    <div>
      <Toast
        type={toast.type}
        message={toast.message}
        onClose={() => setToast({ type: "", message: "" })}
      />

      <div className="page-header">
        <div>
          <h1>My Cart</h1>
          <p className="page-subtitle">Review your selected products before checkout.</p>
        </div>

        <Link className="button-link" to="/products">
          Continue Shopping
        </Link>
      </div>

      {cart.items.length === 0 ? (
        <div className="card empty-state">
          <h3>Your cart is empty</h3>
          <p>Add products to your cart and come back here.</p>
          <Link className="button-link" to="/products">
            Browse Products
          </Link>
        </div>
      ) : (
        <div className="cart-layout">
          <div className="card">
            {cart.items.map((item) => (
              <div className="cart-row" key={item.id}>
                <div>
                  <h3>{item.product_name}</h3>
                  <p>Price: ₹{item.price}</p>
                  <p>Subtotal: ₹{item.subtotal}</p>
                </div>

                <div className="quantity-control">
                  <button onClick={() => updateQuantity(item.id, item.quantity - 1)}>
                    −
                  </button>

                  <span>{item.quantity}</span>

                  <button onClick={() => updateQuantity(item.id, item.quantity + 1)}>
                    +
                  </button>
                </div>

                <button className="danger-btn" onClick={() => removeItem(item.id)}>
                  Remove
                </button>
              </div>
            ))}
          </div>

          <div className="card cart-summary">
            <h2>Order Summary</h2>
            <p>Total Items: {cart.items.length}</p>
            <h1>₹{cart.total_amount}</h1>

            <Link className="button-link full-width" to="/checkout">
              Proceed to Checkout
            </Link>

            <button className="secondary-btn full-width" onClick={clearCart}>
              Clear Cart
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
