import * as React from "react"
import { cn } from "../../lib/utils"

export interface NumberInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange'> {
  value?: number | string
  onChange?: (value: number | undefined) => void
  onInputChange?: (value: string) => void
  min?: number
  max?: number
  step?: number
  placeholder?: string
  className?: string
  disabled?: boolean
  required?: boolean
  id?: string
  name?: string
}

const NumberInput = React.forwardRef<HTMLInputElement, NumberInputProps>(({ 
  className, 
  value, 
  onChange, 
  onInputChange,
  min, 
  max, 
  step = 1,
  placeholder,
  disabled,
  required,
  id,
  name,
  ...props 
}, ref) => {
  const [inputValue, setInputValue] = React.useState<string>("")
  
  // Initialize input value when component mounts or value prop changes
  React.useEffect(() => {
    if (value !== undefined && value !== null && value !== "") {
      setInputValue(value.toString())
    } else {
      setInputValue("")
    }
  }, [value])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value
    setInputValue(newValue)
    
    // Call onInputChange if provided (for immediate string updates)
    if (onInputChange) {
      onInputChange(newValue)
    }
    
    // Call onChange with parsed number if provided
    if (onChange) {
      if (newValue === "" || newValue === "-") {
        onChange(undefined)
      } else {
        const numValue = parseFloat(newValue)
        if (!isNaN(numValue)) {
          onChange(numValue)
        } else {
          onChange(undefined)
        }
      }
    }
  }

  const handleBlur = () => {
    // Validate and format on blur
    if (inputValue === "" || inputValue === "-") {
      setInputValue("")
      if (onChange) onChange(undefined)
      return
    }
    
    const numValue = parseFloat(inputValue)
    if (isNaN(numValue)) {
      setInputValue("")
      if (onChange) onChange(undefined)
      return
    }
    
    // Apply min/max constraints
    let finalValue = numValue
    if (min !== undefined && finalValue < min) {
      finalValue = min
    }
    if (max !== undefined && finalValue > max) {
      finalValue = max
    }
    
    // Format to appropriate decimal places based on step
    const stepDecimalPlaces = step.toString().includes('.') 
      ? step.toString().split('.')[1].length 
      : 0
    finalValue = Number(finalValue.toFixed(stepDecimalPlaces))
    
    setInputValue(finalValue.toString())
    if (onChange) onChange(finalValue)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Allow: backspace, delete, tab, escape, enter, and navigation keys
    if ([8, 9, 27, 13, 46, 37, 38, 39, 40].includes(e.keyCode) ||
        // Allow: Ctrl+A, Ctrl+C, Ctrl+V, Ctrl+X
        (e.keyCode === 65 && e.ctrlKey === true) ||
        (e.keyCode === 67 && e.ctrlKey === true) ||
        (e.keyCode === 86 && e.ctrlKey === true) ||
        (e.keyCode === 88 && e.ctrlKey === true)) {
      return
    }
    
    // Allow: numbers, decimal point, minus sign
    if ((e.keyCode >= 48 && e.keyCode <= 57) || e.keyCode === 46 || e.keyCode === 45) {
      // Prevent multiple decimal points
      if (e.keyCode === 46 && inputValue.includes('.')) {
        e.preventDefault()
        return
      }
      // Prevent minus sign in middle or after decimal
      if (e.keyCode === 45 && (inputValue.length > 0 || inputValue.includes('.'))) {
        e.preventDefault()
        return
      }
      return
    }
    
    e.preventDefault()
  }

  return (
    <input
      ref={ref}
      type="text"
      inputMode="decimal"
      value={inputValue}
      onChange={handleInputChange}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      min={min}
      max={max}
      step={step}
      placeholder={placeholder}
      disabled={disabled}
      required={required}
      id={id}
      name={name}
      className={cn(
        "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  )
})

NumberInput.displayName = "NumberInput"

export { NumberInput }
