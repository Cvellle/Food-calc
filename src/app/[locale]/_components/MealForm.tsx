import {useState, type FormEvent} from 'react';
import {useTranslations} from 'next-intl';
import {ItemCombobox} from '@/components/ItemCombobox';
import {useItems} from '@/lib/features/items/use-items';
import {hasDuplicateItems, type MealInput} from '@/lib/features/meals/schemas';

type Item = {
  itemId: number | '';
  quantity: number | '';
  measurement: string;
};

type FormError = 'nameRequired' | 'itemsInvalid' | 'duplicateItem';

type Props = {
  initialMeal?: MealInput;
  submitLabel: string;
  isPending: boolean;
  onSubmit: (meal: MealInput) => void;
};

const emptyItem: Item = {itemId: '', quantity: '', measurement: 'grams'};

/** Name and items of a meal, for creating and editing. */
export function MealForm({
  initialMeal,
  submitLabel,
  isPending,
  onSubmit
}: Props) {
  const t = useTranslations('MealForm');
  const {data: selectItems = []} = useItems();
  const [name, setName] = useState(initialMeal?.name ?? '');
  const [items, setItems] = useState<Item[]>(
    () =>
      initialMeal?.items.map((item) => ({...emptyItem, ...item})) ?? [emptyItem]
  );
  const [error, setError] = useState<FormError | null>(null);

  function updateItem(index: number, changes: Partial<Item>) {
    setItems(
      items.map((item, i) => (i === index ? {...item, ...changes} : item))
    );
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const trimmedName = name.trim();
    if (!trimmedName) return setError('nameRequired');

    const validItems: MealInput['items'] = [];
    for (const {itemId, quantity, measurement} of items) {
      if (itemId === '' || quantity === '' || quantity <= 0) {
        return setError('itemsInvalid');
      }
      validItems.push({itemId, quantity, measurement});
    }
    if (hasDuplicateItems(validItems)) return setError('duplicateItem');

    setError(null);
    onSubmit({name: trimmedName, items: validItems});
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label htmlFor="name" className="block font-semibold mb-1">
          {t('name')}
        </label>
        <input
          id="name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="h-[35px] w-full border border-gray-300 rounded px-3 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          required
        />
      </div>

      <fieldset>
        <legend className="block font-semibold mb-2">{t('items')}</legend>
        {items.map((item, i) => (
          <div
            key={i}
            className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto_auto] gap-2 mb-3 items-end"
          >
            <div className="flex flex-col">
              <label htmlFor={`itemId-${i}`} className="text-sm mb-1">
                {t('item')}
              </label>
              <ItemCombobox
                id={`itemId-${i}`}
                items={selectItems}
                value={item.itemId}
                onChange={(id) => updateItem(i, {itemId: Number(id)})}
              />
            </div>
            <div className="flex flex-col">
              <label htmlFor={`quantity-${i}`} className="text-sm mb-1">
                {t('quantity')}
              </label>
              <input
                id={`quantity-${i}`}
                type="number"
                min={1}
                value={item.quantity}
                onChange={(e) =>
                  updateItem(i, {
                    quantity:
                      e.target.value === '' ? '' : Number(e.target.value)
                  })
                }
                className="border border-gray-300 rounded px-2 h-[35px]"
                required
              />
            </div>
            <div className="flex flex-col">
              <label htmlFor={`measurement-${i}`} className="text-sm mb-1">
                {t('measurement')}
              </label>
              <select
                id={`measurement-${i}`}
                value={item.measurement}
                onChange={(e) => updateItem(i, {measurement: e.target.value})}
                className="h-[35px] border border-gray-300 rounded px-2"
              >
                <option value="grams">{t('grams')}</option>
                <option value="unit">{t('unit')}</option>
              </select>
            </div>
            <button
              disabled={items.length === 1}
              type="button"
              onClick={() => setItems(items.filter((_, index) => index !== i))}
              className={`self-end h-[35px] w-[35px] flex items-center justify-center rounded font-bold text-lg ${
                items.length === 1
                  ? 'text-gray-300 cursor-not-allowed'
                  : 'text-red-500 hover:bg-red-50 cursor-pointer'
              }`}
              aria-label={t('removeItem')}
            >
              &times;
            </button>
          </div>
        ))}

        <button
          type="button"
          onClick={() => setItems([...items, emptyItem])}
          className="w-full md:w-auto mt-2 px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700"
        >
          {t('addItem')}
        </button>
      </fieldset>

      {error && (
        <p role="alert" className="text-red-600">
          {t(error)}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="w-full bg-emerald-600 text-white py-2 rounded hover:bg-emerald-700 disabled:opacity-50"
      >
        {isPending ? t('saving') : submitLabel}
      </button>
    </form>
  );
}
