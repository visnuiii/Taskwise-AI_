import { forwardRef, useId, useState, type InputHTMLAttributes } from 'react'
import { Eye, EyeOff } from 'lucide-react'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string | string[]
  hint?: string
  showPasswordToggle?: boolean
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, error, hint, showPasswordToggle = false, type = 'text', className = '', id, ...props },
  ref,
) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const [visible, setVisible] = useState(false)

  const isPasswordField = type === 'password' && showPasswordToggle
  const resolvedType = isPasswordField && visible ? 'text' : type
  const errorText = Array.isArray(error) ? error[0] : error

  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-medium tracking-wide text-slate-300">
          {label}
        </label>
      )}
      <div className="relative">
        <input
          ref={ref}
          id={inputId}
          type={resolvedType}
          aria-invalid={errorText ? 'true' : 'false'}
          className={`block w-full rounded-lg border bg-[#060a12] px-3.5 py-2.5 text-sm text-[#f1f5f9] placeholder:text-slate-500 transition-colors focus:outline-none ${
            errorText
              ? 'border-red-600/80 focus:border-red-500'
              : 'border-slate-800 hover:border-slate-700 focus:border-red-600'
          } ${isPasswordField ? 'pr-10' : ''} ${className}`}
          {...props}
        />
        {isPasswordField && (
          <button
            type="button"
            onClick={() => setVisible((prev) => !prev)}
            aria-label={visible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
            className="absolute inset-y-0 right-0 flex cursor-pointer items-center px-3 text-slate-400 transition-colors hover:text-slate-200"
          >
            {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </div>
      {errorText ? (
        <p className="text-xs text-red-400" role="alert">
          {errorText}
        </p>
      ) : hint ? (
        <p className="text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  )
})
