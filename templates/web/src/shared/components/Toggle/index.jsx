import { Switch } from '@headlessui/react';

export default function Toggle({ label, value, setValue, className = '' }) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <Switch
        checked={Boolean(value)}
        onChange={setValue}
        className={`${value ? 'bg-blue-600' : 'bg-gray-200'} relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2`}
      >
        <span className="sr-only">{label}</span>
        <span className={`${value ? 'translate-x-6' : 'translate-x-1'} inline-block h-4 w-4 rounded-full bg-white shadow transition`} />
      </Switch>
      <span className="text-sm font-medium text-gray-800">{label}</span>
    </div>
  );
}
