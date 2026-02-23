import React, { useState } from 'react';
import NfTypeSelector from '../components/NfTypeSelector';

const NfTypeSelectorExample: React.FC = () => {
  const [selectedNfType, setSelectedNfType] = useState<string>('');

  return (
    <div className="container mx-auto p-8 max-w-2xl">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">
        NF Type Selector Example
      </h1>
      
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold text-gray-800 mb-4">
          Dynamic Network Function Type Selector
        </h2>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select NF Type
            </label>
            <NfTypeSelector
              value={selectedNfType}
              onChange={setSelectedNfType}
            />
          </div>
          
          <div className="mt-6 p-4 bg-gray-50 rounded-md">
            <h3 className="text-sm font-medium text-gray-700 mb-2">
              Selected Value:
            </h3>
            <p className="text-gray-900">
              {selectedNfType || 'No NF type selected'}
            </p>
          </div>
        </div>
        
        <div className="mt-8 p-4 bg-blue-50 rounded-md">
          <h3 className="text-sm font-medium text-blue-800 mb-2">
            How it works:
          </h3>
          <ul className="text-sm text-blue-700 space-y-1">
            <li>• Loads NF types from <code>/public/nf-types.json</code></li>
            <li>• Allows selection from predefined list</li>
            <li>• Enables adding new NF types at runtime</li>
            <li>• New types are immediately available in dropdown</li>
            <li>• Prevents duplicate entries</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default NfTypeSelectorExample; 