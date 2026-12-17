// Only upload events supply percentages; other pending requests stay indeterminate.
export default function ProgressButton({ loading = false, progress = null, loadingLabel = 'Saving...',
  children, className = '', disabled, type = 'button', ...props }) {
  const known = typeof progress === 'number' && Number.isFinite(progress)
  const percent = known ? Math.round(Math.min(100, Math.max(0, progress))) : null
  const status = known ? percent === 100 ? 'Processing...' : `${loadingLabel} ${percent}%` : loadingLabel
  return <button {...props} type={type} disabled={disabled || loading} aria-busy={loading}
    className={`btn lh-progress-button ${className}`} data-loading={loading} data-indeterminate={!known}
    style={{ '--lh-upload-progress': known ? percent / 100 : 0 }}>
    <span className="lh-button-progress-track" aria-hidden="true"><span /></span>
    <span className="lh-progress-button-label">{loading ? status : children}</span>
  </button>
}
