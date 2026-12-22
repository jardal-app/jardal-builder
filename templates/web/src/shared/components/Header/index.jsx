import BackButton from '../BackButton';

export default function PageHeader({ title, backTo }) {
  return (
    <div className="px-1 py-0.5 sm:py-0.5 2xl:py-1 sm:flex flex flex-wrap-reverse sm:items-center w-full rounded-lg">
      <div className="flex items-center">
        {backTo && <BackButton to={backTo}></BackButton>}
        <h1 className="text-balance 2xl:text-xl sm:text-lg text-sm mt-2 sm:mt-0 font-semibold text-gray-900">
          {title}
        </h1>
      </div>
    </div>
  );
}
