import { forwardRef, InputHTMLAttributes, ChangeEvent } from 'react'
import { cn } from '@/utils/cn'

interface SwitchProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string
  description?: string
  onCheckedChange?: (checked: boolean) => void
}

export const Switch = forwardRef<HTMLInputElement, SwitchProps>(
  ({ className, label, description, id, onCheckedChange, ...props }, ref) => {
    const switchId = id || label.toLowerCase().replace(/\s+/g, '-')

    const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
      const checked = e.target.checked
      onCheckedChange?.(checked)
      props.onChange?.(e)
    }

    return (
      <div className={cn('flex items-start gap-3', className)}>
        <label htmlFor={switchId} className="relative inline-flex shrink-0 cursor-pointer items-center mt-0.5">
          <input
            ref={ref}
            type="checkbox"
            id={switchId}
            className="peer sr-only"
            onChange={handleChange}
            {...props}
          />
          <span className="h-6 w-11 rounded-full bg-surface-300 transition-colors duration-200 peer-checked:bg-primary-600 peer-focus-visible:ring-2 peer-focus-visible:ring-primary-500 peer-focus-visible:ring-offset-2 peer-disabled:opacity-50 peer-disabled:cursor-not-allowed" />
          <span className="pointer-events-none absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 peer-checked:translate-x-5" />
        </label>
        <div className="flex-1 min-w-0">
          <label htmlFor={switchId} className="font-medium text-surface-900 cursor-pointer">
            {label}
          </label>
          {description && (
            <p className="text-sm text-surface-500 mt-0.5">{description}</p>
          )}
        </div>
      </div>
    )
  }
)

Switch.displayName = 'Switch'