import React from 'react';

const KPICard = ({ label, value, change, trend, icon: Icon }) => {
  const isPositive = trend === 'up';
  
  return (
    <div className="bg-white rounded-lg border border-slate-200 p-5 hover:shadow-sm transition-shadow">
      <div className="flex items-start justify-between mb-3">
        <div className="p-2 bg-slate-50 rounded-md">
          <Icon className="w-5 h-5 text-slate-600" strokeWidth={1.5} />
        </div>
        <span
          className={`text-xs font-medium tabular-nums ${
            isPositive ? 'text-emerald-600' : 'text-rose-600'
          }`}
        >
          {change}
        </span>
      </div>
      <p className="text-xs text-slate-500 mb-1">{label}</p>
      <p className="text-2xl font-medium text-slate-900 tabular-nums">{value}</p>
    </div>
  );
};

export default KPICard;
