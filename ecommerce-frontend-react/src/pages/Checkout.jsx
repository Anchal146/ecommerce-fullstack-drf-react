import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/api";
import Toast from "../components/Toast";

export default function Checkout() {
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [showAddressForm, setShowAddressForm] = useState(false);

  const [addressForm, setAddressForm] = useState({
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

  const [checkoutForm, setCheckoutForm] = useState({
    coupon_code: "",
    payment_method: "UPI",
  });

  const [toast, setToast] = useState({ type: "", message: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [successStep, setSuccessStep] = useState("");
  const [loading, setLoading] = useState(false);

  const loadAddresses = async () => {
    try {
      const response = await api.get("/auth/addresses/");
      const data = response.data.results || response.data;
      setAddresses(data);

      const defaultAddress = data.find((address) => address.is_default);

      if (defaultAddress) {
        setSelectedAddressId(String(defaultAddress.id));
      } else if (data.length > 0) {
        setSelectedAddressId(String(data[0].id));
      } else {
        setShowAddressForm(true);
      }
    } catch (err) {
      setToast({ type: "error", message: "Unable to load addresses." });
    }
  };

  const validateAddressForm = () => {
    const errors = {};

    if (!addressForm.full_name.trim()) {
      errors.full_name = "Full name is required.";
    } else if (addressForm.full_name.trim().length < 3) {
      errors.full_name = "Full name must be at least 3 characters.";
    }

    if (!addressForm.phone.trim()) {
      errors.phone = "Phone number is required.";
    } else if (!/^[6-9][0-9]{9}$/.test(addressForm.phone.trim())) {
      errors.phone = "Enter a valid 10 digit Indian mobile number.";
    }

    if (!addressForm.address_line_1.trim()) {
      errors.address_line_1 = "Address line 1 is required.";
    } else if (addressForm.address_line_1.trim().length < 8) {
      errors.address_line_1 = "Address line 1 is too short.";
    }

    if (!addressForm.city.trim()) {
      errors.city = "City is required.";
    }

    if (!addressForm.state.trim()) {
      errors.state = "State is required.";
    }

    if (!addressForm.pincode.trim()) {
      errors.pincode = "Pincode is required.";
    } else if (!/^[1-9][0-9]{5}$/.test(addressForm.pincode.trim())) {
      errors.pincode = "Enter a valid 6 digit pincode.";
    }

    if (!addressForm.country.trim()) {
      errors.country = "Country is required.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const createAddress = async (event) => {
    event.preventDefault();

    if (!validateAddressForm()) {
      setToast({ type: "error", message: "Please fix address form errors." });
      return;
    }

    try {
      const response = await api.post("/auth/addresses/", addressForm);

      setToast({ type: "success", message: "Address added successfully." });

      setAddressForm({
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

      setFieldErrors({});
      setShowAddressForm(false);

      await loadAddresses();
      setSelectedAddressId(String(response.data.id));
    } catch (err) {
      const apiErrors = err?.response?.data || {};
      setFieldErrors(apiErrors);

      const firstError =
        apiErrors.full_name?.[0] ||
        apiErrors.phone?.[0] ||
        apiErrors.address_line_1?.[0] ||
        apiErrors.city?.[0] ||
        apiErrors.state?.[0] ||
        apiErrors.pincode?.[0] ||
        apiErrors.country?.[0] ||
        "Unable to add address.";

      setToast({ type: "error", message: firstError });
    }
  };

  const setDefaultAddress = async (addressId) => {
    try {
      await api.patch(`/auth/addresses/${addressId}/set-default/`);
      setToast({ type: "success", message: "Default address updated." });
      await loadAddresses();
      setSelectedAddressId(String(addressId));
    } catch (err) {
      setToast({ type: "error", message: "Unable to update default address." });
    }
  };

  const deleteAddress = async (addressId) => {
    if (!window.confirm("Delete this address?")) return;

    try {
      await api.delete(`/auth/addresses/${addressId}/`);
      setToast({ type: "success", message: "Address deleted successfully." });
      await loadAddresses();
    } catch (err) {
      setToast({ type: "error", message: "Unable to delete address." });
    }
  };

  const placeOrder = async (event) => {
    event.preventDefault();

    if (!selectedAddressId) {
      setToast({
        type: "error",
        message: "Please select or add a delivery address.",
      });
      return;
    }

    setSuccessStep("");
    setLoading(true);

    try {
      setSuccessStep("Creating your order...");

      const response = await api.post("/orders/checkout/", {
        address_id: Number(selectedAddressId),
        coupon_code: checkoutForm.coupon_code,
      });

      const order = response.data;

      if (checkoutForm.payment_method === "COD") {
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
            paymentMethod: checkoutForm.payment_method,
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

  useEffect(() => {
    loadAddresses();
  }, []);

  return (
    <div className="checkout-pro-layout">
      <Toast
        type={toast.type}
        message={toast.message}
        onClose={() => setToast({ type: "", message: "" })}
      />

      <div className="checkout-main">
        <div className="checkout-step card">
          <div className="checkout-step-header">
            <span>1</span>
            <div>
              <h2>Delivery Address</h2>
              <p>Select a saved address or add a new delivery address.</p>
            </div>
          </div>

          {addresses.length > 0 && (
            <div className="checkout-address-grid">
              {addresses.map((address) => (
                <label
                  className={
                    selectedAddressId === String(address.id)
                      ? "checkout-address-card selected"
                      : "checkout-address-card"
                  }
                  key={address.id}
                >
                  <input
                    type="radio"
                    name="selected_address"
                    checked={selectedAddressId === String(address.id)}
                    onChange={() => setSelectedAddressId(String(address.id))}
                  />

                  <div className="address-card-content">
                    <div className="address-card-top">
                      <h3>{address.full_name}</h3>
                      {address.is_default && <span className="default-badge">Default</span>}
                    </div>

                    <p className="address-phone">{address.phone}</p>
                    <p>{address.full_address}</p>

                    <div className="address-actions">
                      {!address.is_default && (
                        <button
                          type="button"
                          className="secondary-btn"
                          onClick={(event) => {
                            event.preventDefault();
                            setDefaultAddress(address.id);
                          }}
                        >
                          Set Default
                        </button>
                      )}

                      <button
                        type="button"
                        className="danger-btn"
                        onClick={(event) => {
                          event.preventDefault();
                          deleteAddress(address.id);
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </label>
              ))}
            </div>
          )}

          <button
            type="button"
            className="add-address-toggle"
            onClick={() => setShowAddressForm(!showAddressForm)}
          >
            {showAddressForm ? "− Hide Address Form" : "+ Add New Address"}
          </button>

          {showAddressForm && (
            <form className="inline-address-form" onSubmit={createAddress}>
              <div className="form-grid-2">
                <div>
                  <label>Full Name</label>
                  <input
                    value={addressForm.full_name}
                    onChange={(e) =>
                      setAddressForm({ ...addressForm, full_name: e.target.value })
                    }
                    placeholder="Enter full name"
                  />
                  {fieldErrors.full_name && (
                    <small className="field-error">{fieldErrors.full_name}</small>
                  )}
                </div>

                <div>
                  <label>Phone Number</label>
                  <input
                    value={addressForm.phone}
                    onChange={(e) =>
                      setAddressForm({ ...addressForm, phone: e.target.value })
                    }
                    placeholder="10 digit mobile number"
                    maxLength="10"
                  />
                  {fieldErrors.phone && (
                    <small className="field-error">{fieldErrors.phone}</small>
                  )}
                </div>
              </div>

              <label>Address Line 1</label>
              <input
                value={addressForm.address_line_1}
                onChange={(e) =>
                  setAddressForm({
                    ...addressForm,
                    address_line_1: e.target.value,
                  })
                }
                placeholder="House no, building, street"
              />
              {fieldErrors.address_line_1 && (
                <small className="field-error">{fieldErrors.address_line_1}</small>
              )}

              <label>Address Line 2 Optional</label>
              <input
                value={addressForm.address_line_2}
                onChange={(e) =>
                  setAddressForm({
                    ...addressForm,
                    address_line_2: e.target.value,
                  })
                }
                placeholder="Landmark, area"
              />

              <div className="form-grid-2">
                <div>
                  <label>City</label>
                  <input
                    value={addressForm.city}
                    onChange={(e) =>
                      setAddressForm({ ...addressForm, city: e.target.value })
                    }
                    placeholder="City"
                  />
                  {fieldErrors.city && (
                    <small className="field-error">{fieldErrors.city}</small>
                  )}
                </div>

                <div>
                  <label>State</label>
                  <input
                    value={addressForm.state}
                    onChange={(e) =>
                      setAddressForm({ ...addressForm, state: e.target.value })
                    }
                    placeholder="State"
                  />
                  {fieldErrors.state && (
                    <small className="field-error">{fieldErrors.state}</small>
                  )}
                </div>
              </div>

              <div className="form-grid-2">
                <div>
                  <label>Pincode</label>
                  <input
                    value={addressForm.pincode}
                    onChange={(e) =>
                      setAddressForm({ ...addressForm, pincode: e.target.value })
                    }
                    placeholder="6 digit pincode"
                    maxLength="6"
                  />
                  {fieldErrors.pincode && (
                    <small className="field-error">{fieldErrors.pincode}</small>
                  )}
                </div>

                <div>
                  <label>Country</label>
                  <input
                    value={addressForm.country}
                    onChange={(e) =>
                      setAddressForm({ ...addressForm, country: e.target.value })
                    }
                    placeholder="Country"
                  />
                  {fieldErrors.country && (
                    <small className="field-error">{fieldErrors.country}</small>
                  )}
                </div>
              </div>

              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={addressForm.is_default}
                  onChange={(e) =>
                    setAddressForm({
                      ...addressForm,
                      is_default: e.target.checked,
                    })
                  }
                />
                Set as default address
              </label>

              <button className="primary-btn" type="submit">
                Save & Deliver Here
              </button>
            </form>
          )}
        </div>

        <div className="checkout-step card">
          <div className="checkout-step-header">
            <span>2</span>
            <div>
              <h2>Offers & Payment</h2>
              <p>Apply coupon and choose payment method.</p>
            </div>
          </div>

          {successStep && <p className="success">{successStep}</p>}

          <form onSubmit={placeOrder}>
            <label>Coupon Code Optional</label>
            <input
              type="text"
              placeholder="WELCOME10"
              value={checkoutForm.coupon_code}
              onChange={(e) =>
                setCheckoutForm({
                  ...checkoutForm,
                  coupon_code: e.target.value,
                })
              }
            />

            <label>Payment Method</label>

            <div className="payment-options">
              <label
                className={
                  checkoutForm.payment_method === "UPI"
                    ? "payment-option active"
                    : "payment-option"
                }
              >
                <input
                  type="radio"
                  name="payment_method"
                  value="UPI"
                  checked={checkoutForm.payment_method === "UPI"}
                  onChange={(e) =>
                    setCheckoutForm({
                      ...checkoutForm,
                      payment_method: e.target.value,
                    })
                  }
                />
                <span>📱 UPI</span>
                <small>Pay using Google Pay, PhonePe, Paytm</small>
              </label>

              <label
                className={
                  checkoutForm.payment_method === "CARD"
                    ? "payment-option active"
                    : "payment-option"
                }
              >
                <input
                  type="radio"
                  name="payment_method"
                  value="CARD"
                  checked={checkoutForm.payment_method === "CARD"}
                  onChange={(e) =>
                    setCheckoutForm({
                      ...checkoutForm,
                      payment_method: e.target.value,
                    })
                  }
                />
                <span>💳 Card</span>
                <small>Credit or Debit Card</small>
              </label>

              <label
                className={
                  checkoutForm.payment_method === "COD"
                    ? "payment-option active"
                    : "payment-option"
                }
              >
                <input
                  type="radio"
                  name="payment_method"
                  value="COD"
                  checked={checkoutForm.payment_method === "COD"}
                  onChange={(e) =>
                    setCheckoutForm({
                      ...checkoutForm,
                      payment_method: e.target.value,
                    })
                  }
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
      </div>

      <div className="checkout-side card">
        <h3>Secure Checkout</h3>
        <p>
          Your address and payment details are handled securely in this demo
          checkout flow.
        </p>

        <div className="payment-visual">
          <span>🛡️</span>
          <h2>Safe Order</h2>
        </div>
      </div>
    </div>
  );
}
