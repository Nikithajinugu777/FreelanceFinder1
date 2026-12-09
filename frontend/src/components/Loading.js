import "../styles/loading.css";

function Loading({ text = "Loading..." }) {
  return (
    <div className="loading-container">
      <div className="spinner"></div>
      <p>{text}</p>
    </div>
  );
}

export function ButtonLoader() {
  return <div className="button-spinner"></div>;
}

export default Loading;
