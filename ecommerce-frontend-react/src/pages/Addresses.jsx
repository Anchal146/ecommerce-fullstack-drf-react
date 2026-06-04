import { useEffect, useState } from "react";
import api from "../api/api";
import Toast from "../components/Toast";

export default function Addresses() {
  const [addresses, setAddresses] = useState([]);
  const [toast, setToast] = useState({ type: "", message: "" });
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    full_name: "",
    phone: "",
    address_line_1: "",
    address_line_2: "",
    city: "",
    state: "",
    pincode: "",
    country: "India",
    is_default: false,
  });

  const loadAddresses = async () => {
    try {
      setLoading(true);
      const response = await api.get("/auth/addresses/");
      setAddresses(response.data.results || response.data);
    } catch (err) {
      setToast({ type: "error", message: "Unable to load addresses." });
    } finally {
      setLoading(false);
    }
  };

  const createAddress = async (event) => {
    event.preventDefault();

    try {
      await api.post("/auth/addresses/", form);

      setToast({ type: "success", message: "Address added successfully." });

      setForm({
        full_name: "",
        phone: "",
        address_line_1: "",
        address_line_2: "",
        city: "",
        state: "",
        pincode: "",
        country: "India",
        is_default: false,
      });

      loadAddresses();
    } catch (err) {
      const apiError =
        err?.response?.data?.phone?.[0] ||
        err?.response?.data?.pincode?.[0] ||
        err?.response?.data?.detail ||
        "Unable to add address.";
      setToast({ type: "error", message: apiError });
    }
  };

  const setDefaultAddress = async (addressId) => {
    try {
      await api.patch(`/auth/addresses/${addressId}/set-default/`);
      setToast({ type: "success", message: "Default address updated." });
      loadAddresses();
    } catch (err) {
      setToast({ type: "error", message: "Unable to update default address." });
    }
  };

  const deleteAddress = async (addressId) => {
    if (!window.confirm("Delete this address?")) return;

    try {
      await api.delete(`/auth/addresses/${addressId}/`);
      setToast({ type: "success", message: "Address deleted successfully." });
      loadAddresses();
    } catch (err) {
      setToast({ type: "error", message: "Unable to delete address." });
    }
  };

  useEffect(() => {
    loadAddresses();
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
          <h1>My Addresses</h1>
          <p className="page-subtitle">
            Manage your delivery addresses for faster checkout.
          </p>
        </div>
      </div>

      <div className="address-layout">
        <div className="card">
          <h2>Add New Address</h2>

          <form onSubmit={createAddress}>
            <label>Full Name</label>
            <input
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              required
            />

            <label>Phone</label>
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              required
            />

            <label>Address Line 1</label>
            <input
              value={form.address_line_1}
              onChange={(e) => setForm({ ...form, address_line_1: e.target.value })}
              required
            />

            <label>Address Line 2</label>
            <input
              value={form.address_line_2}
              onChange={(e) => setForm({ ...form, address_line_2: e.target.value })}
            />

            <div className="form-grid-2">
              <div>
                <label>City</label>
                <input
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  required
                />
              </div>

              <div>
                <label>State</label>
                <input
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div>
                <label>Pincode</label>
                <input
                  value={form.pincode}
                  onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                  required
                />
              </div>

              <div>
                <label>Country</label>
                <input
                  value={form.country}
                  onChange={(e) => setForm({ ...form, country: e.target.value })}
                  required
                />
              </div>
            </div>

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={form.is_default}
                onChange={(e) => setForm({ ...form, is_default: e.target.checked })}
              />
              Set as default address
            </label>

            <button className="primary-btn full-width" type="submit">
              Save Address
            </button>
          </form>
        </div>

        <div className="card">
          <h2>Saved Addresses</h2>

          {loading ? (
            <p>Loading addresses...</p>
          ) : addresses.length === 0 ? (
            <div className="empty-state">
              <h3>No addresses found</h3>
              <p>Add your first delivery address.</p>
            </div>
          ) : (
            <div className="address-list">
              {addresses.map((address) => (
                <div className="address-card" key={address.id}>
                  <div className="address-top">
                    <h3>{address.full_name}</h3>
                    {address.is_default && <span className="default-badge">Default</span>}
                  </div>

                  <p>{address.phone}</p>
                  <p>{address.full_address}</p>

                  <div className="address-actions">
                    {!address.is_default && (
                      <button
                        className="secondary-btn"
                        onClick={() => setDefaultAddress(address.id)}
                      >
                        Set Default
                      </button>
                    )}

                    <button
                      className="danger-btn"
                      onClick={() => deleteAddress(address.id)}
                    >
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
