import { Fragment, useRef, useState, useEffect } from 'react';
import { Menu, Transition } from '@headlessui/react';
import { EllipsisVerticalIcon } from '@heroicons/react/20/solid';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import Icon from '@/shared/components/Icon';
import ReactDOM from 'react-dom';

function classNames(...classes) {
  return classes.filter(Boolean).join(' ');
}

export default function OptionsRUD({ id, model, permissions }) {
  const { t } = useTranslation();
  const [menuPosition, setMenuPosition] = useState(null);
  const buttonRef = useRef();

  const calculatePosition = () => {
    if (buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      setMenuPosition({
        top: rect.bottom + window.scrollY,
        left: rect.right - 130 + window.scrollX, // Ajusta para alinear el dropdown
      });
    }
  };

  useEffect(() => {
    window.addEventListener('resize', calculatePosition);
    window.addEventListener('scroll', calculatePosition);
    return () => {
      window.removeEventListener('resize', calculatePosition);
      window.removeEventListener('scroll', calculatePosition);
    };
  }, []);

  return (
    <Menu as="div" className="relative inline-block text-left">
      <div>
        <Menu.Button
          ref={buttonRef}
          onClick={calculatePosition}
          className="flex items-center rounded-full text-gray-400 hover:text-gray-600 focus:outline-none"
        >
          <span className="sr-only">Open options</span>
          <EllipsisVerticalIcon className="h-5 w-5" aria-hidden="true" />
        </Menu.Button>
      </div>

      <Transition
        as="div"
        enter="transition ease-out duration-100"
        enterFrom="transform opacity-0 scale-95"
        enterTo="transform opacity-100 scale-100"
        leave="transition ease-in duration-75"
        leaveFrom="transform opacity-100 scale-100"
        leaveTo="transform opacity-0 scale-95"
      >
        {menuPosition &&
          ReactDOM.createPortal(
            <Menu.Items
              className="absolute z-[99999] w-32 rounded-md bg-white shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none"
              style={{
                position: 'absolute',
                top: `${menuPosition.top}px`,
                left: `${menuPosition.left}px`,
              }}
            >
              <div className="py-1">
                {permissions.read && (
                  <Menu.Item>
                    {({ active }) => (
                      <Link
                        to={`../${model}/detail/${id}`}
                        className={classNames(
                          active ? 'bg-gray-100 text-gray-900' : 'text-gray-700',
                          'group flex items-center px-4 py-2 text-sm'
                        )}
                      >
                        <Icon
                          name="EyeIcon"
                          outline={true}
                          className="mr-3 h-5 w-5 text-gray-400 group-hover:text-gray-500"
                          aria-hidden="true"
                        />
                        {t('Common.Table.View')}
                      </Link>
                    )}
                  </Menu.Item>
                )}
                {permissions.update && (
                  <Menu.Item>
                    {({ active }) => (
                      <Link
                        to={`../${model}/update/${id}`}
                        className={classNames(
                          active ? 'bg-gray-100 text-gray-900' : 'text-gray-700',
                          'group flex items-center px-4 py-2 text-sm'
                        )}
                      >
                        <Icon
                          name="PencilSquareIcon"
                          outline={true}
                          className="mr-3 h-5 w-5 text-gray-400 group-hover:text-gray-500"
                          aria-hidden="true"
                        />
                        {t('Common.Table.Edit')}
                      </Link>
                    )}
                  </Menu.Item>
                )}
                {permissions.delete && (
                  <Menu.Item>
                    {({ active }) => (
                      <Link
                        to={`../${model}/delete/${id}`}
                        className={classNames(
                          active ? 'bg-gray-100 text-red-900' : 'text-red-700',
                          'group flex items-center px-4 py-2 text-sm'
                        )}
                      >
                        <Icon
                          name="TrashIcon"
                          outline={true}
                          className="mr-3 h-5 w-5 text-red-400 group-hover:text-red-500"
                          aria-hidden="true"
                        />
                        {t('Common.Table.Delete')}
                      </Link>
                    )}
                  </Menu.Item>
                )}
              </div>
            </Menu.Items>,
            document.getElementById('portal-root') //  Aquí lo renderiza fuera del flujo
          )}
      </Transition>
    </Menu>
  );
}
