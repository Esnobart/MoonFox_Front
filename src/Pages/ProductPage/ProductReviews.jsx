import { useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { useDispatch } from "react-redux";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import api from "../../../redux/api.js";
import { ratingUpdated } from "../../../redux/products/slice.js";
import { getUserImage } from "../../../redux/users/selectors.js";
import AuthModal from "../../Components/Modals/Auth/AuthModal.jsx";
import modal from "../../Components/Modals/Auth/Modals.module.css";
import motion from "../../Components/Modals/DialogMotion.module.css";
import css from "./ProductReviews.module.css";

function DeleteReviewDialog({ username, disabled, onConfirm }) {
  return (
    <Dialog.Root>
      <Dialog.Trigger className={css.deleteTrigger} disabled={disabled}>
        Delete review
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className={`${modal.DialogOverlay} ${motion.overlay}`} />
        <Dialog.Content className={`${modal.DialogContent} ${motion.panel} ${css.confirmDialog}`} role="alertdialog">
          <Dialog.Title className={modal.title}>
            {username ? "Delete this review?" : "Delete your review?"}
          </Dialog.Title>
          <Dialog.Description className={modal.description}>
            {username
              ? <>This will permanently remove the review and rating by <strong>{username}</strong>.</>
              : "This will permanently remove your review and rating."}
          </Dialog.Description>
          <div className={css.confirmActions}>
            <Dialog.Close>Cancel</Dialog.Close>
            <Dialog.Close disabled={disabled} onClick={onConfirm}>Delete review</Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function CommentField({ comment, onChange }) {
  return (
    <>
      <label>
        Comment (optional)
        <textarea maxLength={1000} rows={4} value={comment}
          onChange={(event) => onChange(event.target.value)} />
      </label>
      <small>{comment.length} / 1000</small>
    </>
  );
}

function ReviewEditor({ path, onChange, isAdmin }) {
  const [review, setReview] = useState();
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState(false);
  const [rate, setRate] = useState(0);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (failed) return;
    const controller = new AbortController();
    const { signal } = controller;
    api.get(path + "/me", { signal })
      .then(({ data }) => {
        if (!signal.aborted) setReview(data.review);
      })
      .catch(() => {
        if (!signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [path, failed]);

  async function save(remove) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const url = review && "reviews/" + review._id;
      const body = { rate, comment: comment.trim() };
      let response;
      if (remove) response = await api.delete(url);
      else if (review) response = await api.patch(url, body);
      else response = await api.post(path, body);
      const { data } = response;
      setReview(remove ? null : data.review);
      setRate(0);
      setComment("");
      setEditing(false);
      onChange(data);
      toast.success(remove ? "Review deleted." : "Review saved.");
    } catch (err) {
      const status = err.response?.status;
      if (status === 409 || (status === 404 && review)) {
        setEditing(false);
        setFailed(true);
        toast.info("Your review has changed. Reload it to continue.");
      } else {
        setError(status === 403 && !review && !isAdmin
          ? "You can review this product once your order has been delivered."
          : err.response?.data?.message || "Could not update your review. Please try again.");
      }
    } finally {
      setBusy(false);
    }
  }

  if (failed) return <button onClick={() => setFailed(false)}>Reload your review</button>;
  if (review === undefined) return <p role="status">Checking your review…</p>;

  return (
    <>
      {editing || !review ? (
        <form onSubmit={(event) => { event.preventDefault(); save(false); }}>
          <fieldset disabled={busy}>
            <legend>Your rating</legend>
            <div className={css.stars}>
              {[1, 2, 3, 4, 5].map((value) => (
                <label key={value}>
                  <input type="radio" name="rate" required value={value}
                    aria-label={value + " out of 5"} checked={rate === value}
                    onChange={() => setRate(value)} />
                  <span aria-hidden="true">{value <= rate ? "★" : "☆"}</span>
                </label>
              ))}
            </div>
            <CommentField comment={comment} onChange={setComment} />
            <div className={css.row}>
              <button type="submit" disabled={!rate}>{busy ? "Saving…" : review ? "Save changes" : "Post review"}</button>
              {review && <button type="button" onClick={() => { setEditing(false); setError(""); }}>Cancel</button>}
            </div>
          </fieldset>
        </form>
      ) : (
        <>
          <p>Your rating <strong>★ {review.rate} / 5</strong></p>
          <div className={css.row}>
            <button disabled={busy} onClick={() => {
              setRate(review.rate);
              setComment(review.comment ?? "");
              setError("");
              setEditing(true);
            }}>Edit review</button>
            <DeleteReviewDialog disabled={busy} onConfirm={() => save(true)} />
          </div>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </>
  );
}

function ReviewAuthor({ user }) {
  const [failedPhoto, setFailedPhoto] = useState(null);
  if (!user?.username) return <strong>Deleted user</strong>;

  const photo = getUserImage(user.avatar);
  return (
    <Link className={css.author} to={`/profile/${encodeURIComponent(user.username)}`}>
      <span className={css.avatar} aria-hidden="true">
        {photo && photo !== failedPhoto ? (
          <img src={photo} alt="" loading="lazy" onError={() => setFailedPhoto(photo)} />
        ) : user.username.charAt(0).toUpperCase()}
      </span>
      <strong>{user.username}</strong>
    </Link>
  );
}

function ReviewList({ productId, page, sort, onPage, adminId, onChange }) {
  const [data, setData] = useState(null);
  const [deleting, setDeleting] = useState(false);

  async function deleteReview(id) {
    if (deleting) return;
    setDeleting(true);
    try {
      const { data } = await api.delete("reviews/" + id);
      onChange(data);
      toast.success("Review deleted.");
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not delete this review. Please try again.");
    } finally {
      setDeleting(false);
    }
  }
  const [failed, setFailed] = useState(false);
  const dispatch = useDispatch();

  useEffect(() => {
    if (failed) return;
    const controller = new AbortController();
    const { signal } = controller;
    api.get(`products/${productId}/reviews`, { signal, params: { page, sort } })
      .then(({ data }) => {
        if (signal.aborted) return;
        setData(data);
        dispatch(ratingUpdated({
          productId,
          averageRating: data.averageRating,
          reviewsCount: data.reviewsCount,
        }));
      })
      .catch(() => {
        if (!signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [dispatch, productId, page, sort, failed]);

  if (failed) return <p>Could not load reviews. <button onClick={() => setFailed(false)}>Try again</button></p>;
  if (!data) return <p role="status">Loading reviews…</p>;
  return (
    <>
      {!data.reviews.length && <p>No reviews yet.</p>}
      {data.reviews.map(({ _id, userId, rate, comment, createdAt }) => (
        <article key={_id}>
          <div className={css.row}>
            <ReviewAuthor user={userId} />
            <b aria-label={rate + " out of 5"}>{"★".repeat(rate)}{"☆".repeat(5 - rate)}</b>
            <time dateTime={createdAt}>{new Date(createdAt).toLocaleDateString("en-GB", { dateStyle: "medium" })}</time>
          </div>
          {comment && <p>{comment}</p>}
          {adminId && adminId !== userId?._id && (
            <DeleteReviewDialog
              username={userId?.username || "Deleted user"}
              disabled={deleting}
              onConfirm={() => deleteReview(_id)}
            />
          )}
        </article>
      ))}
      {(data.totalPages > 1 || page > 1) && (
        <div className={css.row}>
          <button disabled={page === 1} onClick={() => onPage(page - 1)}>Previous</button>
          {page} / {data.totalPages}
          <button disabled={page >= data.totalPages} onClick={() => onPage(page + 1)}>Next</button>
        </div>
      )}
    </>
  );
}

export default function ProductReviews({ product, viewer, refreshing }) {
  const dispatch = useDispatch();
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState("newest");
  const [revision, setRevision] = useState(0);
  const isAdmin = viewer?.role === "Admin";
  const canReview = viewer && viewer._id !== product.author._id;

  function refresh({ averageRating, reviewsCount }) {
    dispatch(ratingUpdated({ productId: product._id, averageRating, reviewsCount }));
    setPage(1);
    setRevision((value) => value + 1);
  }

  return (
    <section id="reviews" className={css.reviews} aria-label="Customer reviews">
      <div>
        <div className={css.heading}>
          <h2>Customer reviews</h2>
          {product.reviewsCount > 0 && (
            <span className={css.average}>★ {product.averageRating.toFixed(1)} / 5</span>
          )}
          {product.reviewsCount > 1 && (
            <select aria-label="Sort reviews" value={sort} onChange={(event) => {
              setSort(event.target.value);
              setPage(1);
            }}>
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="highest">Highest rating</option>
              <option value="lowest">Lowest rating</option>
            </select>
          )}
        </div>
        <ReviewList key={[page, sort, revision].join("-")} productId={product._id}
          page={page} sort={sort} onPage={setPage}
          adminId={isAdmin ? viewer._id : null} onChange={refresh} />
      </div>
      <aside className={css.panel}>
        {!refreshing && !viewer && (
          <>
            <h3>Write a review</h3>
            <p>Sign in to rate this product after delivery.</p>
            <div className={css.row}>
              <AuthModal><button>Sign in</button></AuthModal>
              <AuthModal initialMode="signup"><button>Create account</button></AuthModal>
            </div>
          </>
        )}
        {canReview && (
          <div>
            <h3>Your review</h3>
            <ReviewEditor path={"products/" + product._id + "/reviews"}
              isAdmin={isAdmin} onChange={refresh} />
          </div>
        )}
      </aside>
    </section>
  );
}
