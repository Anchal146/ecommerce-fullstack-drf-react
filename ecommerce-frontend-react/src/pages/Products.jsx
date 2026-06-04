import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/api";
import { useAuth } from "../context/AuthContext";
import Toast from "../components/Toast";

export default function Products() {
  const { userToken, user } = useAuth();

  const [products, setProducts] = useState([]);
  const [wishlistIds, setWishlistIds] = useState([]);
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState({ type: "", message: "" });
  const [loading, setLoading] = useState(true);
  const [addingProductId, setAddingProductId] = useState(null);
  const [flyProductId, setFlyProductId] = useState(null);

  const isCustomer = user?.role === "CUSTOMER";

  const loadProducts = async () => {
    try {
      setLoading(true);
      const response = await api.get("/products/products/");
      const data = response.data.results || response.data;
      setProducts(data);
    } catch (err) {
      setToast({
        type: "error",
        message: "Unable to load products. Please check backend server.",
      });
    } finally {
      setLoading(false);
    }
  };

  const loadWishlist = async () => {
    if (!userToken || !isCustomer) return;

    try {
      const response = await api.get("/wishlist/");
      const data = response.data.results || response.data;
      setWishlistIds(data.map((item) => item.product_id));
    } catch (err) {
      console.log("Wishlist load error:", err);
    }
  };

  const addToCart = async (productId) => {
    if (!isCustomer) {
      setToast({
        type: "error",
        message: "Only customers can add products to cart.",
      });
      return;
    }

    setAddingProductId(productId);

    try {
      await api.post("/cart/add/", {
        product_id: productId,
        quantity: 1,
      });

      setFlyProductId(productId);
      setToast({
        type: "success",
        message: "Product added to cart successfully.",
      });

      setTimeout(() => setFlyProductId(null), 900);
    } catch (err) {
      const apiError =
        err?.response?.data?.error ||
        err?.response?.data?.detail ||
        "Unable to add product to cart.";

      setToast({ type: "error", message: apiError });
    } finally {
      setAddingProductId(null);
    }
  };

  const toggleWishlist = async (productId) => {
    if (!userToken) {
      setToast({ type: "error", message: "Please login to use wishlist." });
      return;
    }

    if (!isCustomer) {
      setToast({
        type: "error",
        message: "Wishlist is available only for customers.",
      });
      return;
    }

    try {
      const response = await api.post("/wishlist/toggle/", {
        product_id: productId,
      });

      if (response.data.wishlisted) {
        setWishlistIds((prev) => [...prev, productId]);
        setToast({ type: "success", message: "Product added to wishlist." });
      } else {
        setWishlistIds((prev) => prev.filter((id) => id !== productId));
        setToast({ type: "success", message: "Product removed from wishlist." });
      }
    } catch (err) {
      const apiError =
        err?.response?.data?.error ||
        err?.response?.data?.detail ||
        "Unable to update wishlist.";

      setToast({ type: "error", message: apiError });
    }
  };

  const filteredProducts = useMemo(() => {
    const value = search.toLowerCase().trim();

    if (!value) return products;

    return products.filter((product) => {
      return (
        product.name?.toLowerCase().includes(value) ||
        product.sku?.toLowerCase().includes(value) ||
        product.category_name?.toLowerCase().includes(value)
      );
    });
  }, [products, search]);

  const formatPrice = (price) => {
    return Number(price).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
    });
  };

  useEffect(() => {
    loadProducts();
  }, []);

  useEffect(() => {
    loadWishlist();
  }, [userToken, user?.role]);

  return (
    <div>
      <Toast
        type={toast.type}
        message={toast.message}
        onClose={() => setToast({ type: "", message: "" })}
      />

      <section className="hero-section">
        <div>
          <p className="eyebrow">Premium Store</p>
          <h1>Shop smart with ShopNexus Pro</h1>
          <p>
            Explore products, add them to cart, save favourites and track orders in one place.
          </p>
        </div>

        <div className="hero-basket">🛒</div>
      </section>

      <div className="page-header">
        <div>
          <h2>Products</h2>
          <p className="page-subtitle">Browse latest products available in stock.</p>
        </div>

        {isCustomer && <Link className="button-link" to="/cart">View Cart</Link>}
      </div>

      <div className="toolbar">
        <input
          type="text"
          placeholder="Search by product, SKU, or category..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <button className="secondary-btn" type="button" onClick={loadProducts}>
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="card">
          <p>Loading products...</p>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="card">
          <p>No products found.</p>
        </div>
      ) : (
        <div className="grid">
          {filteredProducts.map((product) => (
            <div className="card product-card" key={product.id}>
              <div className="product-image-wrap">
                {flyProductId === product.id && <span className="fly-cart">🛒</span>}

                {userToken && (
                  <button
                    type="button"
                    className={
                      wishlistIds.includes(product.id)
                        ? "wishlist-heart active"
                        : "wishlist-heart"
                    }
                    onClick={() => toggleWishlist(product.id)}
                    title="Add to wishlist"
                  >
                    ♥
                  </button>
                )}

                {product.image_url ? (
                  <img
                    src={product.image_url}
                    alt={product.name}
                    className="product-image"
                  />
                ) : (
                  <div className="product-placeholder">No Image</div>
                )}

                <span
                  className={
                    product.stock > 0
                      ? "stock-badge in-stock"
                      : "stock-badge out-stock"
                  }
                >
                  {product.stock > 0 ? "In Stock" : "Out of Stock"}
                </span>
              </div>

              <div className="product-content">
                <p className="category-name">{product.category_name || "Uncategorized"}</p>

                <h3>{product.name}</h3>

                <p className="product-description">
                  {product.description || "No description available."}
                </p>

                <div className="product-meta">
                  <p><strong>SKU:</strong> {product.sku}</p>
                  <p><strong>Stock:</strong> {product.stock}</p>
                </div>

                <h2 className="product-price">{formatPrice(product.price)}</h2>

                <div className="product-actions">
                  <Link className="secondary-link-btn" to={`/products/${product.id}`}>
                    View Details
                  </Link>

                  {isCustomer ? (
                    <button
                      className="primary-btn"
                      disabled={product.stock <= 0 || addingProductId === product.id}
                      onClick={() => addToCart(product.id)}
                    >
                      {addingProductId === product.id
                        ? "Adding..."
                        : product.stock > 0
                        ? "Add"
                        : "Out"}
                    </button>
                  ) : userToken ? (
                    <button
                      className="secondary-btn"
                      onClick={() =>
                        setToast({
                          type: "error",
                          message: "Only customers can purchase products.",
                        })
                      }
                    >
                      Restricted
                    </button>
                  ) : (
                    <Link className="button-link" to="/login">
                      Login
                    </Link>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
