// SelectField.tsx
import React from 'react'

type Option = { label: string; value: string }

type Props = {
  label: string
  name: string
  value: string
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void
  options: Option[]
  required?: boolean
  icon?: React.ReactNode
}

const SelectField = ({ 
  label, 
  name, 
  value, 
  onChange, 
  options, 
  required,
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
          <select
            name={name}
            value={value}
            onChange={onChange}
            required={required}
            className={`
              block w-full rounded-lg border-gray-300 shadow-sm
              focus:border-purple-600 focus:ring focus:ring-purple-200 focus:ring-opacity-50
              transition duration-200 ease-in-out
              ${icon ? 'pl-10' : 'pl-4'}
              pr-10 py-3 text-gray-900
              border ${value ? 'border-gray-300' : 'border-gray-300'}
              hover:border-gray-400
              appearance-none bg-white
            `}
          >
            <option value="" className="text-gray-400">
              Select an option...
            </option>
            {options.map(opt => (
              <option
                key={opt.value}
                value={opt.value}
                className="text-gray-900 bg-white"
              >
                {opt.label}
              </option>
            ))}
          </select>
          <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>
      </label>
    </div>
  )
}

export default SelectField