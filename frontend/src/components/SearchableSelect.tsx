import { useEffect, useRef, useState } from 'react';

export interface SearchableSelectOption {
  id: number;
  label: string;
  sublabel?: string;
}

interface SearchableSelectProps {
  options: SearchableSelectOption[];
  value: SearchableSelectOption | null;
  onChange: (option: SearchableSelectOption | null) => void;
  placeholder?: string;
  emptyText?: string;
}

export default function SearchableSelect({
  options,
  value,
  onChange,
  placeholder = 'Axtar...',
  emptyText = 'Nəticə yoxdur',
}: SearchableSelectProps) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filtered = options.filter((o) => `${o.label} ${o.sublabel ?? ''}`.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="searchable-select" ref={containerRef}>
      <input
        type="text"
        placeholder={placeholder}
        value={open ? query : (value?.label ?? '')}
        onFocus={() => setQuery('')}
        onClick={() => setOpen(true)}
        onChange={(e) => setQuery(e.target.value)}
      />
      {open && (
        <div className="searchable-select-menu">
          {filtered.length === 0 && <div className="searchable-select-empty">{emptyText}</div>}
          {filtered.map((o) => (
            <div
              key={o.id}
              className="searchable-select-option"
              onMouseDown={(e) => {
                e.preventDefault();
                onChange(o);
                setQuery('');
                setOpen(false);
              }}
            >
              <span>{o.label}</span>
              {o.sublabel && <span className="searchable-select-sublabel">{o.sublabel}</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
