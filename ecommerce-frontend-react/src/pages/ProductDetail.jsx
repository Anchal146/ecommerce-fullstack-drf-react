import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../api/api";
import { useAuth } from "../context/AuthContext";
import Toast from "../components/Toast";

export default function ProductDetail() {
  const { id } = useParams();
  const { userToken } = useAuth();

  const [product, setProduct] = useState(null);
  const [toast, setToast] = useState({ type: "", message: "" });
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);

  const loadProduct = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/products/products/${id}/`);
      setProduct(response.data);
    } catch (err) {
      setToast({ type: "error", message: "Unable to load product details." });
    } finally {
      setLoading(false);
    }
  };

  const addToCart = async () => {
    try {
      setAdding(true);

      await api.post("/cart/add/", {
        product_id: product.id,
        quantity: 1,
      });

      setToast({
        type: "success",
        message: "Product added to cart successfully.",
      });
    } catch (err) {
      const apiError =
        err?.response?.data?.error ||
        err?.response?.data?.detail ||
        "Unable to add product to cart.";

      setToast({ type: "error", message: apiError });
    } finally {
      setAdding(false);
    }
  };

  const formatPrice = (price) => {
    return Number(price).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
    });
  };

  useEffect(() => {
    loadProduct();
  }, [id]);

  if (loading) {
    return (
      <div className="card">
        <p>Loading product details...</p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="card">
        <p>Product not found.</p>
        <Link to="/products">Back to Products</Link>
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

      <Link className="back-link" to="/products">
        ← Back to Products
      </Link>

      <div className="product-detail-layout">
        <div className="product-detail-image card">
          {product.image_url ? (
            <img src={product.image_url} alt={product.name} />
          ) : (
            <div className="detail-placeholder">No Image</div>
          )}
        </div>

        <div className="product-detail-info card">
          <p className="category-name">
            {product.category_name || "Uncategorized"}
          </p>

          <h1>{product.name}</h1>

          <p className="detail-description">
            {product.description || "No description available."}
          </p>

          <div className="detail-meta">
            <span>SKU: {product.sku}</span>
            <span>{product.stock > 0 ? "In Stock" : "Out of Stock"}</span>
          </div>

          <h2>{formatPrice(product.price)}</h2>

          {userToken ? (
            <button
              className="primary-btn"
              disabled={product.stock <= 0 || adding}
              onClick={addToCart}
            >
              {adding ? "Adding..." : "Add to Cart"}
            </button>
          ) : (
            <Link className="button-link" to="/login">
              Login to Add to Cart
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
