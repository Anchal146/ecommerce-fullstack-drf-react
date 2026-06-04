import { useEffect, useState } from "react";
import api from "../api/api";
import Toast from "../components/Toast";

export default function SellerDashboard() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [toast, setToast] = useState({ type: "", message: "" });
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    category: "",
    name: "",
    slug: "",
    sku: "",
    description: "",
    price: "",
    stock: "",
    image_url: "",
    is_active: true,
  });

  const loadCategories = async () => {
    const response = await api.get("/products/categories/");
    setCategories(response.data.results || response.data);
  };

  const loadSellerProducts = async () => {
    try {
      setLoading(true);
      const response = await api.get("/products/products/?mine=true");
      setProducts(response.data.results || response.data);
    } catch (err) {
      setToast({ type: "error", message: "Unable to load seller products." });
    } finally {
      setLoading(false);
    }
  };

  const createProduct = async (event) => {
    event.preventDefault();

    try {
      await api.post("/products/products/", {
        ...form,
        price: String(form.price),
        stock: Number(form.stock),
      });

      setToast({ type: "success", message: "Product created successfully." });

      setForm({
        category: "",
        name: "",
        slug: "",
        sku: "",
        description: "",
        price: "",
        stock: "",
        image_url: "",
        is_active: true,
      });

      loadSellerProducts();
    } catch (err) {
      const apiError =
        err?.response?.data?.detail ||
        err?.response?.data?.error ||
        "Unable to create product. Please check unique SKU/slug.";
      setToast({ type: "error", message: apiError });
    }
  };

  const updateStock = async (product) => {
    const newStock = prompt("Enter new stock", product.stock);

    if (newStock === null) return;

    try {
      await api.patch(`/products/products/${product.id}/`, {
        stock: Number(newStock),
      });

      setToast({ type: "success", message: "Stock updated successfully." });
      loadSellerProducts();
    } catch (err) {
      setToast({ type: "error", message: "Unable to update stock." });
    }
  };

  const updatePrice = async (product) => {
    const newPrice = prompt("Enter new price", product.price);

    if (newPrice === null) return;

    try {
      await api.patch(`/products/products/${product.id}/`, {
        price: String(newPrice),
      });

      setToast({ type: "success", message: "Price updated successfully." });
      loadSellerProducts();
    } catch (err) {
      setToast({ type: "error", message: "Unable to update price." });
    }
  };

  const deleteProduct = async (product) => {
    if (!window.confirm(`Delete ${product.name}?`)) return;

    try {
      await api.delete(`/products/products/${product.id}/`);
      setToast({ type: "success", message: "Product deleted successfully." });
      loadSellerProducts();
    } catch (err) {
      setToast({ type: "error", message: "Unable to delete product." });
    }
  };

  useEffect(() => {
    loadCategories();
    loadSellerProducts();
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
          <h1>Seller Dashboard</h1>
          <p className="page-subtitle">
            Manage your own products, stock and pricing.
          </p>
        </div>
      </div>

      <div className="seller-layout">
        <div className="card">
          <h2>Add Product</h2>

          <form onSubmit={createProduct}>
            <label>Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              required
            >
              <option value="">Select category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>

            <label>Product Name</label>
            <input
              value={form.name}
              onChange={(e) => {
                const name = e.target.value;
                setForm({
                  ...form,
                  name,
                  slug: name.toLowerCase().replaceAll(" ", "-"),
                });
              }}
              required
            />

            <label>Slug</label>
            <input
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
              required
            />

            <label>SKU</label>
            <input
              value={form.sku}
              onChange={(e) => setForm({ ...form, sku: e.target.value })}
              required
            />

            <label>Description</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />

            <label>Price</label>
            <input
              type="number"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              required
            />

            <label>Stock</label>
            <input
              type="number"
              value={form.stock}
              onChange={(e) => setForm({ ...form, stock: e.target.value })}
              required
            />

            <label>Image URL</label>
            <input
              value={form.image_url}
              onChange={(e) => setForm({ ...form, image_url: e.target.value })}
            />

            <button className="primary-btn full-width" type="submit">
              Create Product
            </button>
          </form>
        </div>

        <div className="card">
          <h2>My Products</h2>

          {loading ? (
            <p>Loading...</p>
          ) : products.length === 0 ? (
            <p>No seller products found.</p>
          ) : (
            <div className="seller-product-list">
              {products.map((product) => (
                <div className="seller-product-card" key={product.id}>
                  <div>
                    <h3>{product.name}</h3>
                    <p>SKU: {product.sku}</p>
                    <p>Price: ₹{product.price}</p>
                    <p>Stock: {product.stock}</p>
                    <p>Category: {product.category_name}</p>
                  </div>

                  <div className="seller-actions">
                    <button className="secondary-btn" onClick={() => updateStock(product)}>
                      Update Stock
                    </button>
                    <button className="secondary-btn" onClick={() => updatePrice(product)}>
                      Update Price
                    </button>
                    <button className="danger-btn" onClick={() => deleteProduct(product)}>
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
