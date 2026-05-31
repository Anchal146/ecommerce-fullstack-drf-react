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

function PrivateRoute({ children }) {
  const { userToken } = useAuth();
  return userToken ? children : <Navigate to="/login" />;
}

function Navbar() {
  const { userToken, logout } = useAuth();
  const location = useLocation();

  const isAuthPage = location.pathname === "/login" || location.pathname === "/register";

  if (isAuthPage) {
    return null;
  }

  return (
    <nav className="navbar">
      <Link className="brand" to="/products">
        ShopEase
      </Link>

      <div className="nav-links">
        <Link to="/products">Products</Link>

        {userToken && <Link to="/cart">Cart</Link>}
        {userToken && <Link to="/orders">My Orders</Link>}

        {!userToken && <Link to="/login">Login</Link>}
        {!userToken && <Link to="/register">Register</Link>}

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
            <PrivateRoute>
              <PageWrapper>
                <Cart />
              </PageWrapper>
            </PrivateRoute>
          }
        />

        <Route
          path="/checkout"
          element={
            <PrivateRoute>
              <PageWrapper>
                <Checkout />
              </PageWrapper>
            </PrivateRoute>
          }
        />

        <Route
          path="/orders"
          element={
            <PrivateRoute>
              <PageWrapper>
                <Orders />
              </PageWrapper>
            </PrivateRoute>
          }
        />

        <Route
          path="/payment-success"
          element={
            <PrivateRoute>
              <PageWrapper>
                <PaymentSuccess />
              </PageWrapper>
            </PrivateRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
