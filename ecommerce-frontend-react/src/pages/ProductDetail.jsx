import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../api/api";
import { useAuth } from "../context/AuthContext";
import Toast from "../components/Toast";

export default function ProductDetail() {
  const { id } = useParams();
  const { userToken, user } = useAuth();

  const [product, setProduct] = useState(null);
  const [reviewsData, setReviewsData] = useState({
    average_rating: 0,
    review_count: 0,
    results: [],
  });
  const [myReview, setMyReview] = useState(null);
  const [reviewForm, setReviewForm] = useState({
    rating: 5,
    comment: "",
  });
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [toast, setToast] = useState({ type: "", message: "" });
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);

  const isCustomer = user?.role === "CUSTOMER";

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

  const loadReviews = async () => {
    try {
      const response = await api.get(`/reviews/products/${id}/`);
      setReviewsData(response.data);
    } catch (err) {
      setToast({ type: "error", message: "Unable to load reviews." });
    }
  };

  const loadMyReview = async () => {
    if (!userToken || !isCustomer) return;

    try {
      const response = await api.get(`/reviews/products/${id}/my-review/`);
      setMyReview(response.data.review);
      if (response.data.review) {
        setReviewForm({
          rating: response.data.review.rating,
          comment: response.data.review.comment || "",
        });
      }
    } catch (err) {
      // silent
    }
  };

  const loadWishlist = async () => {
    if (!userToken || !isCustomer) return;

    try {
      const response = await api.get("/wishlist/");
      const data = response.data.results || response.data;
      setIsWishlisted(data.some((item) => item.product_id === Number(id)));
    } catch (err) {
      // silent
    }
  };

  const addToCart = async () => {
    if (!isCustomer) {
      setToast({ type: "error", message: "Only customers can add products to cart." });
      return;
    }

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

  const toggleWishlist = async () => {
    if (!userToken) {
      setToast({ type: "error", message: "Please login to use wishlist." });
      return;
    }

    if (!isCustomer) {
      setToast({ type: "error", message: "Wishlist is available only for customers." });
      return;
    }

    try {
      const response = await api.post("/wishlist/toggle/", {
        product_id: product.id,
      });

      setIsWishlisted(response.data.wishlisted);

      setToast({
        type: "success",
        message: response.data.message,
      });
    } catch (err) {
      setToast({ type: "error", message: "Unable to update wishlist." });
    }
  };

  const submitReview = async (event) => {
    event.preventDefault();

    if (!reviewForm.comment.trim() || reviewForm.comment.trim().length < 5) {
      setToast({
        type: "error",
        message: "Please enter a review comment with at least 5 characters.",
      });
      return;
    }

    try {
      if (myReview) {
        await api.patch(`/reviews/${myReview.id}/`, reviewForm);
        setToast({ type: "success", message: "Review updated successfully." });
      } else {
        await api.post(`/reviews/products/${id}/`, reviewForm);
        setToast({ type: "success", message: "Review submitted successfully." });
      }

      await loadReviews();
      await loadMyReview();
    } catch (err) {
      const apiError =
        err?.response?.data?.error ||
        err?.response?.data?.rating?.[0] ||
        err?.response?.data?.comment?.[0] ||
        "Unable to submit review.";

      setToast({ type: "error", message: apiError });
    }
  };

  const deleteReview = async () => {
    if (!myReview) return;
    if (!window.confirm("Delete your review?")) return;

    try {
      await api.delete(`/reviews/${myReview.id}/`);
      setToast({ type: "success", message: "Review deleted successfully." });
      setMyReview(null);
      setReviewForm({ rating: 5, comment: "" });
      await loadReviews();
    } catch (err) {
      setToast({ type: "error", message: "Unable to delete review." });
    }
  };

  const formatPrice = (price) => {
    return Number(price).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
    });
  };

  const stars = (rating) => {
    const rounded = Math.round(Number(rating || 0));
    return "★".repeat(rounded) + "☆".repeat(5 - rounded);
  };

  useEffect(() => {
    loadProduct();
    loadReviews();
  }, [id]);

  useEffect(() => {
    loadWishlist();
    loadMyReview();
  }, [id, userToken, user?.role]);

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
          {isCustomer && (
            <button
              className={isWishlisted ? "wishlist-heart detail active" : "wishlist-heart detail"}
              onClick={toggleWishlist}
            >
              ♥
            </button>
          )}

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

          <div className="rating-summary">
            <span className="stars">{stars(reviewsData.average_rating)}</span>
            <strong>{reviewsData.average_rating}</strong>
            <span>({reviewsData.review_count} reviews)</span>
          </div>

          <p className="detail-description">
            {product.description || "No description available."}
          </p>

          <div className="detail-meta">
            <span>SKU: {product.sku}</span>
            <span>{product.stock > 0 ? "In Stock" : "Out of Stock"}</span>
          </div>

          <h2>{formatPrice(product.price)}</h2>

          {isCustomer ? (
            <div className="detail-actions">
              <button
                className="primary-btn"
                disabled={product.stock <= 0 || adding}
                onClick={addToCart}
              >
                {adding ? "Adding..." : "Add to Cart"}
              </button>

              <button className="secondary-btn" onClick={toggleWishlist}>
                {isWishlisted ? "Remove Wishlist" : "Add Wishlist"}
              </button>
            </div>
          ) : (
            <Link className="button-link" to="/login">
              Login as Customer to Buy
            </Link>
          )}
        </div>
      </div>

      <div className="reviews-section card">
        <div className="reviews-header">
          <div>
            <h2>Customer Reviews</h2>
            <p className="page-subtitle">
              Verified customers can review purchased products.
            </p>
          </div>

          <div className="review-score-box">
            <span>{reviewsData.average_rating}</span>
            <small>{reviewsData.review_count} reviews</small>
          </div>
        </div>

        {isCustomer && (
          <form className="review-form" onSubmit={submitReview}>
            <h3>{myReview ? "Update Your Review" : "Write a Review"}</h3>

            <label>Rating</label>
            <select
              value={reviewForm.rating}
              onChange={(e) =>
                setReviewForm({ ...reviewForm, rating: Number(e.target.value) })
              }
            >
              <option value={5}>5 - Excellent</option>
              <option value={4}>4 - Very Good</option>
              <option value={3}>3 - Good</option>
              <option value={2}>2 - Average</option>
              <option value={1}>1 - Poor</option>
            </select>

            <label>Review Comment</label>
            <textarea
              placeholder="Share your experience with this product..."
              value={reviewForm.comment}
              onChange={(e) =>
                setReviewForm({ ...reviewForm, comment: e.target.value })
              }
            />

            <div className="review-form-actions">
              <button className="primary-btn" type="submit">
                {myReview ? "Update Review" : "Submit Review"}
              </button>

              {myReview && (
                <button className="danger-btn" type="button" onClick={deleteReview}>
                  Delete Review
                </button>
              )}
            </div>
          </form>
        )}

        <div className="review-list">
          {reviewsData.results.length === 0 ? (
            <div className="empty-state">
              <h3>No reviews yet</h3>
              <p>Reviews from verified customers will appear here.</p>
            </div>
          ) : (
            reviewsData.results.map((review) => (
              <div className="review-card" key={review.id}>
                <div className="review-top">
                  <div>
                    <h3>{review.user_name}</h3>
                    <span className="stars">{stars(review.rating)}</span>
                  </div>

                  <small>{new Date(review.created_at).toLocaleDateString()}</small>
                </div>

                <p>{review.comment}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
