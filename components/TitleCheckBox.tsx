import React from 'react';

interface TitleCheckBoxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  title: string;
  className?: string;
}

const TitleCheckBox: React.FC<TitleCheckBoxProps> = ({ checked, onChange, title, className }) => {
  return (
    <label className={`flex items-center gap-2 cursor-pointer select-none ${className || ''}`}>
      <input
        type="checkbox"
        checked={checked}
        onChange={e => onChange(e.target.checked)}
        className="form-checkbox h-4 w-4 text-indigo-600 transition duration-150 ease-in-out"
      />
      <span className="text-sm font-medium text-gray-800">{title}</span>
    </label>
  );
};

export default TitleCheckBox;