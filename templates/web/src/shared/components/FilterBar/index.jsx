import SearchBar from '@/shared/components/SearchBar';

export default function FilterBar({ searchFields = [], onSearch, className = '', right }) {
  return (
    <div className={['flex flex-wrap items-center justify-between gap-x-6 gap-y-4 py-5', className].join(' ')}>
      <div className="flex items-center">
        <SearchBar fields={searchFields} search={q => onSearch?.(q || {})} />
      </div>
      <div className="w-full sm:w-auto">
        <div className="ml-6 sm:ml-0 flex-none flex gap-2">{right}</div>
      </div>
    </div>
  );
}
