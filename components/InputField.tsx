// InputField.tsx
import React from 'react'

type Props = {
  label: string
  name: string
  value: string
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void
  required?: boolean
  placeholder?: string
  type?: string
  min?: string
  step?: string
  icon?: React.ReactNode
}

const InputField = ({ 
  label, 
  name, 
  value, 
  onChange, 
  required, 
  placeholder, 
  type = 'text',
  min,
  step,
  icon 
}: Props) => {
  return (
    <div className="space-y-2">
      <label className="block">
        <span className="text-gray-700 font-medium text-sm">
          {label}
        </span>
        <div className="relative mt-1">
          {icon && (
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              {icon}
            </div>
          )}
          <input
            name={name}
            value={value}
            onChange={onChange}
            required={required}
            placeholder={placeholder}
            type={type}
            min={min}
            step={step}
            className={`
              block w-full rounded-lg border-gray-300 shadow-sm
              focus:border-blue-500 focus:ring focus:ring-blue-200 focus:ring-opacity-50
              transition duration-200 ease-in-out
              ${icon ? 'pl-10' : 'pl-4'}
              pr-4 py-3 text-gray-900 placeholder-gray-400
              border ${value ? 'border-gray-300' : 'border-gray-300'}
              hover:border-gray-400
            `}
          />
        </div>
      </label>
    </div>
  )
}

export default InputField