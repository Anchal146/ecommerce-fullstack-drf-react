export default function Toast({ type = "success", message, onClose }) {
  if (!message) return null;

  return (
    <div className={`toast toast-${type}`}>
      <span>{type === "success" ? "✅" : "⚠️"}</span>
      <p>{message}</p>
      <button onClick={onClose}>×</button>
    </div>
  );
}
