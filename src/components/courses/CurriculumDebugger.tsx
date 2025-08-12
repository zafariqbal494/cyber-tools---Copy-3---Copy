import React from 'react';

interface CurriculumDebuggerProps {
  rawCurriculum?: string;
  parsedCurriculum?: any;
}

const CurriculumDebugger: React.FC<CurriculumDebuggerProps> = ({ 
  rawCurriculum, 
  parsedCurriculum 
}) => {
  return (
    <div className="bg-red-900/20 border border-red-500 rounded-lg p-4 mb-6">
      <h3 className="text-red-400 font-bold mb-2">Curriculum Debugger</h3>
      
      <div className="mb-4">
        <h4 className="text-red-300 text-sm font-semibold mb-1">Raw Curriculum Data:</h4>
        <pre className="bg-black/50 p-2 rounded text-xs overflow-auto max-h-40">
          {rawCurriculum ? rawCurriculum : 'No raw curriculum data available'}
        </pre>
      </div>
      
      <div>
        <h4 className="text-red-300 text-sm font-semibold mb-1">Parsed Curriculum Data:</h4>
        <pre className="bg-black/50 p-2 rounded text-xs overflow-auto max-h-40">
          {parsedCurriculum ? JSON.stringify(parsedCurriculum, null, 2) : 'No parsed curriculum data available'}
        </pre>
      </div>
      
      <div className="mt-4">
        <h4 className="text-red-300 text-sm font-semibold mb-1">Type Information:</h4>
        <ul className="text-xs text-red-200">
          <li>Raw Type: {typeof rawCurriculum}</li>
          <li>Parsed Type: {typeof parsedCurriculum}</li>
          <li>Is Array: {parsedCurriculum ? (Array.isArray(parsedCurriculum) ? 'Yes' : 'No') : 'N/A'}</li>
          <li>Array Length: {parsedCurriculum && Array.isArray(parsedCurriculum) ? parsedCurriculum.length : 'N/A'}</li>
        </ul>
      </div>
    </div>
  );
};

export default CurriculumDebugger; 