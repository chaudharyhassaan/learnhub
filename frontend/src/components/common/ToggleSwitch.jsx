// Keep a real checkbox so keyboard controls, labels and FormData still work normally.
export default function ToggleSwitch({ label, ...props }) {
  return <label className="lh-switch">
    <input {...props} type="checkbox" role="switch" className="lh-switch-input" />
    <span className="lh-switch-track" aria-hidden="true" />
    <span>{label}</span>
  </label>
}
