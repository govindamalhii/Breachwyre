import React from 'react';

export default function SeverityBadge({ severity }) {
  let color = 'bg-green-100 text-green-700 border-green-200';
  let label = 'Low';
  
  if (severity >= 8) { 
    color = 'bg-red-100 text-red-700 border-red-200'; 
    label = 'Critical'; 
  } else if (severity >= 5) { 
    color = 'bg-yellow-100 text-yellow-700 border-yellow-200'; 
    label = 'Medium'; 
  }

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${color}`}>
      {label} ({severity}/10)
    </span>
  );
}
