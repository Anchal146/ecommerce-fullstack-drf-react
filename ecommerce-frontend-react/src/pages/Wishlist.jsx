import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/api";
import Toast from "../components/Toast";

export default function Wishlist() {
  const [wishlist, setWishlist] = useState([]);
  const [toast, setToast] = useState({ type: "", message: "" });
  const [loading, setLoading] = useState(false);
  const [movingProductId, setMovingProductId] = useState(null);

  const loadWishlist = async () => {
    try {
      setLoading(true);
      const response = await api.get("/wishlist/");
      setWishlist(response.data.results || response.data);
    } catch (err) {
      setToast({ type: "error", message: "Unable to load wishlist." });
    } finally {
      setLoading(false);
    }
  };

  const removeFromWishlist = async (productId) => {
    try {
      await api.delete(`/wishlist/${productId}/remove/`);
      setToast({ type: "success", message: "Product removed from wishlist." });
      loadWishlist();
    } catch (err) {
      setToast({ type: "error", message: "Unable to remove product." });
    }
  };

  const moveToCart = async (productId) => {
    try {
      setMovingProductId(productId);

      await api.post("/cart/add/", {
        product_id: productId,
        quantity: 1,
      });

      await api.delete(`/wishlist/${productId}/remove/`);

      setToast({
        type: "success",
        message: "Product moved to cart successfully.",
      });

      loadWishlist();
    } catch (err) {
      const apiError =
        err?.response?.data?.error ||
        err?.response?.data?.detail ||
        "Unable to move product to cart.";

      setToast({ type: "error", message: apiError });
    } finally {
      setMovingProductId(null);
    }
  };

  useEffect(() => {
    loadWishlist();
  }, []);

  return (
    <div>
      <Toast
        type={toast.type}
        message={toast.message}
        onClose={() => setToast({ type: "", message: "" })}
      />

      <section className="wishlist-hero">
        <div>
          <p className="eyebrow">Saved For Later</p>
          <h1>My Wishlist</h1>
          <p>
            Keep your favourite products saved and move them to cart whenever you are ready to buy.
          </p>
        </div>

        <div className="wishlist-hero-icon">💙</div>
      </section>

      <div className="page-header">
        <div>
          <h2>Saved Products</h2>
          <p className="page-subtitle">
            {wishlist.length} product{wishlist.length !== 1 ? "s" : ""} saved in your wishlist.
          </p>
        </div>

        <Link className="button-link" to="/products">
          Continue Shopping
        </Link>
      </div>

      {loading ? (
        <div className="card">
          <p>Loading wishlist...</p>
        </div>
      ) : wishlist.length === 0 ? (
        <div className="wishlist-empty card">
          <div className="empty-icon">🛍️</div>
          <h2>Your wishlist is empty</h2>
          <p>
            Save products you like by clicking the heart icon. Your saved products will appear here.
          </p>
          <Link className="button-link" to="/products">
            Browse Products
          </Link>
        </div>
      ) : (
        <div className="wishlist-page-grid">
          {wishlist.map((item) => (
            <div className="wishlist-pro-card" key={item.id}>
              <div className="wishlist-pro-image">
                {item.product_image_url ? (
                  <img src={item.product_image_url} alt={item.product_name} />
                ) : (
                  <div className="product-placeholder">No Image</div>
                )}

                <button
                  className="wishlist-remove-floating"
                  onClick={() => removeFromWishlist(item.product_id)}
                  title="Remove from wishlist"
                >
                  ×
                </button>

                <span
                  className={
                    item.product_stock > 0
                      ? "stock-badge in-stock"
                      : "stock-badge out-stock"
                  }
                >
                  {item.product_stock > 0 ? "In Stock" : "Out of Stock"}
                </span>
              </div>

              <div className="wishlist-pro-content">
                <p className="category-name">{item.category_name || "Uncategorized"}</p>

                <h3>{item.product_name}</h3>

                <div className="wishlist-pro-meta">
                  <span>SKU: {item.product_sku}</span>
                  <span>Stock: {item.product_stock}</span>
                </div>

                <h2>₹{item.product_price}</h2>

                <div className="wishlist-pro-actions">
                  <button
                    className="primary-btn full-width"
                    disabled={item.product_stock <= 0 || movingProductId === item.product_id}
                    onClick={() => moveToCart(item.product_id)}
                  >
                    {movingProductId === item.product_id
                      ? "Moving..."
                      : item.product_stock > 0
                      ? "Move to Cart"
                      : "Out of Stock"}
                  </button>

                  <Link
                    className="secondary-link-btn full-width"
                    to={`/products/${item.product_id}`}
                  >
                    View Details
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
