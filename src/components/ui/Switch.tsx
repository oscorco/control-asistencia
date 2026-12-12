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
        <div className="relative flex items-center">
          <input
            ref={ref}
            type="checkbox"
            id={switchId}
            className="peer h-5 w-5 cursor-pointer appearance-none rounded-full border-2 border-surface-300 bg-white transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 checked:border-primary-600 checked:bg-primary-600 checked:translate-x-5 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-transform after:duration-200 peer-focus-visible:ring-2 peer-focus-visible:ring-primary-500 peer-focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
            onChange={handleChange}
            {...props}
          />
        </div>
        <div className="flex-1 min-w-0 pt-1">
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