import React from 'react'

interface EmptyStateProps {
  title: string
  description: string
  action?: { label: string; onClick: () => void }
}

export default function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
      {/* Pickaxe SVG */}
      <svg
        width="64"
        height="64"
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="mb-5"
        aria-hidden="true"
      >
        {/* Pickaxe handle */}
        <line
          x1="14"
          y1="50"
          x2="44"
          y2="20"
          stroke="#FCD34D"
          strokeWidth="5"
          strokeLinecap="round"
        />
        {/* Pickaxe head body */}
        <path
          d="M38 14 L50 14 L54 22 L42 26 Z"
          fill="#FCD34D"
          stroke="#F59E0B"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* Pickaxe point */}
        <path
          d="M38 14 L28 8 L34 18 Z"
          fill="#FCD34D"
          stroke="#F59E0B"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>

      <h3 className="font-display font-bold text-forest-900 text-xl mb-2">{title}</h3>
      <p className="text-earth-500 font-sans text-sm max-w-sm">{description}</p>

      {action && (
        <button onClick={action.onClick} className="btn-primary mt-6">
          {action.label}
        </button>
      )}
    </div>
  )
}
