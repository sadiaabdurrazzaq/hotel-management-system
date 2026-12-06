/* ============================================================
   src/components/Field.jsx
   Labelled input / select / textarea with inline validation text.
   ============================================================ */

export default function Field({
  label,
  name,
  type = 'text',
  value,
  onChange,
  error,
  hint,
  required = false,
  disabled = false,
  placeholder,
  options,
  children,
  ...rest
}) {
  const inputId = 'f-' + name;
  const describedBy = error ? inputId + '-err' : hint ? inputId + '-hint' : undefined;
  const className = error ? 'invalid' : undefined;

  return (
    <div className="field">
      <label htmlFor={inputId}>
        {label}
        {required ? <span className="req"> *</span> : null}
      </label>

      {options ? (
        <select
          id={inputId}
          name={name}
          value={value}
          onChange={onChange}
          disabled={disabled}
          className={className}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          {...rest}
        >
          {options.map((option) => (
            <option key={String(option.value)} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      ) : type === 'textarea' ? (
        <textarea
          id={inputId}
          name={name}
          value={value}
          onChange={onChange}
          disabled={disabled}
          placeholder={placeholder}
          className={className}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          {...rest}
        />
      ) : (
        <input
          id={inputId}
          name={name}
          type={type}
          value={value}
          onChange={onChange}
          disabled={disabled}
          placeholder={placeholder}
          className={className}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          {...rest}
        />
      )}

      {children}

      {error ? (
        <div className="field-error" id={inputId + '-err'}>
          {error}
        </div>
      ) : hint ? (
        <div className="field-hint" id={inputId + '-hint'}>
          {hint}
        </div>
      ) : null}
    </div>
  );
}
