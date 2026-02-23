import React, { useState, useEffect } from 'react';

interface NfTypeSelectorProps {
  value: string;
  onChange: (value: string) => void;
}

const NfTypeSelector: React.FC<NfTypeSelectorProps> = ({ value, onChange }) => {
  const [nfTypes, setNfTypes] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const loadNfTypes = async () => {
      try {
        const response = await fetch('/nf-types.json');
        const data = await response.json();
        setNfTypes(data);
      } catch (error) {
        console.error('Error loading NF types:', error);
        // Fallback to basic types if loading fails
        setNfTypes(['AMF', 'SMF', 'UPF', 'PCF']);
      } finally {
        setLoading(false);
      }
    };

    loadNfTypes();
  }, []);



  if (loading) {
    return <div className="text-sm text-gray-500">Loading NF types...</div>;
  }

  return (
    <select
      value={value || ''}
      onChange={(e) => onChange(e.target.value)}
      className="w-full h-11 border-2 border-gray-200 rounded-md px-3 py-2 focus:border-purple-500 focus:outline-none"
    >
      <option value="">— Select NF Type —</option>
      {nfTypes.map((nfType) => (
        <option key={nfType} value={nfType}>
          {nfType}
        </option>
      ))}
    </select>
  );
};

export default NfTypeSelector; 