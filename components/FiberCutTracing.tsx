import React, { useState } from 'react'
import InputField from './InputField'
import SelectField from './SelectField'

const FiberCutTracing = () => {
  const [form, setForm] = useState<{
    equipmentId: string
    portCore: string
    ofcEnd: string
    direction: string
    distance: string
  }>({
    equipmentId: '',
    portCore: '',
    ofcEnd: '',
    direction: '',
    distance: ''
  })

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))
  }

  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    console.log('Form submitted:', form)
    // Add form submission logic here
  }

  return (
    <div >
      <div className="max-w-4xl mx-auto">

        {/* Form Card */}
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-200">

          <form onSubmit={handleSubmit} className="p-6 sm:p-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Equipment/Cable ID */}
              <div className="md:col-span-2">
                <InputField
                  label="Equipment/Cable ID*"
                  name="equipmentId"
                  value={form.equipmentId}
                  onChange={handleInputChange}
                  required
                  placeholder="e.g., FOC-12345-XYZ"
                  icon={
                    <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                    </svg>
                  }
                />
              </div>

              {/* Port/Core */}
              <div>
                <SelectField
                  label="Port/Core*"
                  name="portCore"
                  value={form.portCore}
                  onChange={handleSelectChange}
                  required
                  options={[
                    { label: 'P1 / Core 1', value: 'P1-C1' },
                    { label: 'P2 / Core 2', value: 'P2-C2' },
                    { label: 'P3 / Core 3', value: 'P3-C3' },
                    { label: 'P4 / Core 4', value: 'P4-C4' },
                    { label: 'P5 / Core 5', value: 'P5-C5' },
                    { label: 'P6 / Core 6', value: 'P6-C6' },
                  ]}
                  icon={
                    <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                  }
                />
              </div>

              {/* OFC End */}
              <div>
                <SelectField
                  label="OFC End*"
                  name="ofcEnd"
                  value={form.ofcEnd}
                  onChange={handleSelectChange}
                  required
                  options={[
                    { label: 'End A', value: 'A' },
                    { label: 'End B', value: 'B' },
                    { label: 'End C', value: 'C' },
                    { label: 'End D', value: 'D' },
                  ]}
                  icon={
                    <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                    </svg>
                  }
                />
              </div>

              {/* Direction */}
              <div>
                <SelectField
                  label="Direction*"
                  name="direction"
                  value={form.direction}
                  onChange={handleSelectChange}
                  required
                  options={[
                    { label: 'North', value: 'north' },
                    { label: 'South', value: 'south' },
                    { label: 'East', value: 'east' },
                    { label: 'West', value: 'west' },
                    { label: 'Northeast', value: 'northeast' },
                    { label: 'Northwest', value: 'northwest' },
                    { label: 'Southeast', value: 'southeast' },
                    { label: 'Southwest', value: 'southwest' },
                  ]}
                  icon={
                    <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  }
                />
              </div>

              {/* Distance */}
             <div className="md:col-span-2">
                <InputField
                  label="Distance(meter)*"
                  name="distance"
                  value={form.distance}
                  onChange={handleInputChange}
                  type='number'
                  required
                  placeholder="e.g., 1500"
                  icon={
                    <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                    </svg>
                  }
                />
              </div>

              {/* Submit Button */}
              <div className="md:col-span-2 pt-6 mt-2 border-t border-gray-100">
                <div className="flex flex-col sm:flex-row gap-4 justify-end">
                  <button
                    type="button"
                    className="px-6 py-3 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-gray-300"
                    onClick={() => setForm({
                      equipmentId: '',
                      portCore: '',
                      ofcEnd: '',
                      direction: '',
                      distance: ''
                    })}
                  >
                    Reset
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-medium rounded-lg hover:from-blue-700 hover:to-indigo-700 transition duration-200 ease-in-out transform hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 shadow-md"
                  >
                    <span className="flex items-center justify-center">
                      <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                      </svg>
                      Apply
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

export default FiberCutTracing