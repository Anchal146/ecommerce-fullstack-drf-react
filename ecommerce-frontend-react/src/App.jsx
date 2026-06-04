import { BrowserRouter, Routes, Route, Link, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "./context/AuthContext";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Products from "./pages/Products";
import ProductDetail from "./pages/ProductDetail";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import Orders from "./pages/Orders";
import PaymentSuccess from "./pages/PaymentSuccess";
import SellerDashboard from "./pages/SellerDashboard";
import SupportDashboard from "./pages/SupportDashboard";
import Addresses from "./pages/Addresses";
import Wishlist from "./pages/Wishlist";

function PrivateRoute({ children }) {
  const { userToken } = useAuth();
  return userToken ? children : <Navigate to="/login" />;
}

function RoleRoute({ allowedRoles, children }) {
  const { userToken, user } = useAuth();

  if (!userToken) {
    return <Navigate to="/login" />;
  }

  if (!user) {
    return (
      <main className="container">
        <div className="card">Loading profile...</div>
      </main>
    );
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to="/products" />;
  }

  return children;
}

function Navbar() {
  const { userToken, user, logout } = useAuth();
  const location = useLocation();

  const isAuthPage = location.pathname === "/login" || location.pathname === "/register";

  if (isAuthPage) {
    return null;
  }

  const isCustomer = userToken && user?.role === "CUSTOMER";
  const isSeller = userToken && user?.role === "SELLER";
  const isSupport = userToken && user?.role === "SUPPORT_AGENT";

  return (
    <nav className="navbar">
      <Link className="brand" to="/products">
        ShopNexus Pro
      </Link>

      <div className="nav-links">
        <Link to="/products">Products</Link>

        {isCustomer && <Link to="/cart">Cart</Link>}
        {isCustomer && <Link to="/wishlist">Wishlist</Link>}
        {isCustomer && <Link to="/orders">My Orders</Link>}

        {isSeller && <Link to="/seller">Seller Dashboard</Link>}

        {isSupport && <Link to="/support">Support Dashboard</Link>}

        {!userToken && <Link to="/login">Login</Link>}
        {!userToken && <Link to="/register">Register</Link>}

        {userToken && user && (
          <span className="role-pill">{user.role}</span>
        )}

        {userToken && (
          <button className="logout-btn" onClick={logout}>
            Logout
          </button>
        )}
      </div>
    </nav>
  );
}

function PageWrapper({ children }) {
  return <main className="container">{children}</main>;
}

export default function App() {
  return (
    <BrowserRouter>
      <Navbar />

      <Routes>
        <Route path="/" element={<Navigate to="/products" />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route
          path="/products"
          element={
            <PageWrapper>
              <Products />
            </PageWrapper>
          }
        />

        <Route
          path="/products/:id"
          element={
            <PageWrapper>
              <ProductDetail />
            </PageWrapper>
          }
        />

        <Route
          path="/cart"
          element={
            <RoleRoute allowedRoles={["CUSTOMER"]}>
              <PageWrapper>
                <Cart />
              </PageWrapper>
            </RoleRoute>
          }
        />

        <Route
          path="/wishlist"
          element={
            <RoleRoute allowedRoles={["CUSTOMER"]}>
              <PageWrapper>
                <Wishlist />
              </PageWrapper>
            </RoleRoute>
          }
        />

        <Route
          path="/checkout"
          element={
            <RoleRoute allowedRoles={["CUSTOMER"]}>
              <PageWrapper>
                <Checkout />
              </PageWrapper>
            </RoleRoute>
          }
        />

        <Route
          path="/orders"
          element={
            <RoleRoute allowedRoles={["CUSTOMER"]}>
              <PageWrapper>
                <Orders />
              </PageWrapper>
            </RoleRoute>
          }
        />

        <Route
          path="/payment-success"
          element={
            <RoleRoute allowedRoles={["CUSTOMER"]}>
              <PageWrapper>
                <PaymentSuccess />
              </PageWrapper>
            </RoleRoute>
          }
        />

        <Route
          path="/addresses"
          element={
            <RoleRoute allowedRoles={["CUSTOMER"]}>
              <PageWrapper>
                <Addresses />
              </PageWrapper>
            </RoleRoute>
          }
        />

        <Route
          path="/seller"
          element={
            <RoleRoute allowedRoles={["SELLER", "ADMIN"]}>
              <PageWrapper>
                <SellerDashboard />
              </PageWrapper>
            </RoleRoute>
          }
        />

        <Route
          path="/support"
          element={
            <RoleRoute allowedRoles={["SUPPORT_AGENT", "ADMIN"]}>
              <PageWrapper>
                <SupportDashboard />
              </PageWrapper>
            </RoleRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
