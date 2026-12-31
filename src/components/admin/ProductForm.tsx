import { useState, type SubmitEvent } from 'react';
import { DEFAULT_LANG, EMPTY_TEXT, LANGS, pick, type Lang } from '../../lib/lang';
import { LIMITS, type PublicProduct } from '../../lib/product';
import type { Category } from '../../lib/settings';
import { removeProduct, saveProduct, toDraft, uploadPhoto, type Draft } from './api';
import { Cross, Field, Group, LANG_IN_ENGLISH, LanguageTabs, TextInput } from './fields';
import { shrinkPhoto } from './shrink-photo';
import { useEditor } from './use-editor';

const BACKGROUNDS = ['#F6C3CD', '#FBE3E8', '#F6CFC2', '#F3DAC6', '#F1DDB4', '#D9E6D3', '#D3E1EC', '#E3C6DA'];

const NEW_DRAFT: Draft = {
  name: EMPTY_TEXT,
  description: EMPTY_TEXT,
  category: '',
  price: '',
  shade: BACKGROUNDS[0]!,
  options: [],
  photos: [],
  soldOut: false,
};

/** A photo already online has a URL. A new one waits here until the product is saved. */
type Photo = { key: string; preview: string; file?: Blob };

type Props = {
  product: PublicProduct | null;
  categories: Category[];
  onClose: () => void;
  onSaved: (product: PublicProduct) => void;
  onDeleted: (product: PublicProduct) => void;
};

export function ProductForm({ product, categories, onClose, onSaved, onDeleted }: Props) {
  const [draft, setDraft] = useState<Draft>(() => (product ? toDraft(product) : { ...NEW_DRAFT, category: categories[0]?.id ?? '' }));
  const [photos, setPhotos] = useState<Photo[]>(() => (product?.photos ?? []).map((url) => ({ key: url, preview: url })));
  const [lang, setLang] = useState<Lang>(() => LANGS.find((other) => draft.name[other]) ?? DEFAULT_LANG);
  const [isAskingDelete, setIsAskingDelete] = useState(false);
  const { errors, problem, setProblem, busy, heading, form, markChanged, run, fieldProps, mayLeave } = useEditor();

  const set = <K extends keyof Draft>(field: K, value: Draft[K]) => {
    setDraft((current) => ({ ...current, [field]: value }));
    markChanged(field);
  };

  const changePhotos = (next: Photo[]) => {
    setPhotos(next);
    markChanged('photos');
  };

  const pickPhotos = (files: FileList | null) => {
    if (!files?.length) return;
    const picked = [...files];
    const room = LIMITS.photos - photos.length;
    void run('Preparing photos', async () => {
      const added: Photo[] = [];
      for (const file of picked.slice(0, room)) {
        const small = await shrinkPhoto(file);
        added.push({ key: crypto.randomUUID(), preview: URL.createObjectURL(small), file: small });
      }
      changePhotos([...photos, ...added]);
      if (picked.length > room) setProblem(`Only ${LIMITS.photos} photos fit. The extra ones were left out.`);
    });
  };

  const save = (event: SubmitEvent) => {
    event.preventDefault();
    void run('Saving', async () => {
      const uploaded: Photo[] = [];
      for (const photo of photos) {
        const url = photo.file ? await uploadPhoto(photo.file) : photo.preview;
        uploaded.push({ key: url, preview: url });
      }
      // Kept as uploaded, so trying again after a mistake does not send them twice.
      setPhotos(uploaded);
      onSaved(await saveProduct(product?.id ?? null, { ...draft, photos: uploaded.map(({ preview }) => preview) }));
    });
  };

  const remove = () => {
    if (!product) return;
    void run('Deleting', async () => {
      await removeProduct(product.id);
      onDeleted(product);
    });
  };

  return (
    <form className="admin editor" ref={form} onSubmit={save} noValidate>
      <header className="admin__head">
        <h1 ref={heading} tabIndex={-1}>
          {product ? 'Edit product' : 'New product'}
        </h1>
        <button type="button" onClick={() => mayLeave() && onClose()}>
          Back to products
        </button>
      </header>

      <Group name="photos" label="Photos" error={errors.photos} hint={`Up to ${LIMITS.photos}. The first one shows in the shop.`}>
        <ul className="photos">
          {photos.map((photo, index) => (
            <li key={photo.key} className="photos__item" style={{ background: draft.shade }}>
              <img src={photo.preview} alt={`Photo ${index + 1}`} />
              {index > 0 && (
                <button type="button" className="photos__first" onClick={() => changePhotos([photo, ...photos.filter((p) => p !== photo)])}>
                  Put first
                </button>
              )}
              <button
                type="button"
                className="photos__remove"
                aria-label={`Remove photo ${index + 1}`}
                onClick={() => changePhotos(photos.filter((p) => p !== photo))}
              >
                <Cross />
              </button>
            </li>
          ))}
          {photos.length < LIMITS.photos && (
            <li>
              <label className="photos__add">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  disabled={Boolean(busy)}
                  onChange={(e) => {
                    pickPhotos(e.target.files);
                    e.target.value = '';
                  }}
                />
                <span>{busy === 'Preparing photos' ? 'Preparing' : 'Add photos'}</span>
              </label>
            </li>
          )}
        </ul>
      </Group>

      <LanguageTabs lang={lang} onChange={setLang} isFilled={(other) => draft.name[other] !== ''} />

      <Field name="name" label={`Name in ${LANG_IN_ENGLISH[lang]}`} error={errors.name}>
        <TextInput text={draft.name} lang={lang} maxLength={LIMITS.name} onChange={(text) => set('name', text)} {...fieldProps('name')} />
      </Field>

      <div className="editor__pair">
        <Field name="price" label="Price in DH" error={errors.price}>
          <input type="text" inputMode="decimal" autoComplete="off" value={draft.price} onChange={(e) => set('price', e.target.value)} {...fieldProps('price')} />
        </Field>
        <Field name="category" label="Category" error={errors.category}>
          <select value={draft.category} onChange={(e) => set('category', e.target.value)} {...fieldProps('category')}>
            {categories.map(({ id, name }) => (
              <option key={id} value={id}>
                {pick(name, 'en')}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <Field name="description" label={`Description in ${LANG_IN_ENGLISH[lang]}`} error={errors.description}>
        <TextInput
          rows={3}
          text={draft.description}
          lang={lang}
          maxLength={LIMITS.description}
          onChange={(text) => set('description', text)}
          {...fieldProps('description')}
        />
      </Field>

      <Group name="options" label={`Shades in ${LANG_IN_ENGLISH[lang]}`} error={errors.options} hint="Leave empty if it comes in one colour.">
        <ul className="rows">
          {draft.options.map((option, index) => {
            const change = (part: Partial<typeof option>) =>
              set('options', draft.options.map((o, i) => (i === index ? { ...o, ...part } : o)));
            return (
              <li key={index}>
                <input type="color" value={option.hex} aria-label={`Colour of shade ${index + 1}`} onChange={(e) => change({ hex: e.target.value })} />
                <div className="field">
                  <TextInput
                    text={option.name}
                    lang={lang}
                    maxLength={LIMITS.optionName}
                    aria-label={`Name of shade ${index + 1}`}
                    onChange={(name) => change({ name })}
                  />
                </div>
                <button
                  className="icon-button"
                  type="button"
                  aria-label={`Remove shade ${pick(option.name, 'en') || index + 1}`}
                  onClick={() => set('options', draft.options.filter((_, i) => i !== index))}
                >
                  <Cross />
                </button>
              </li>
            );
          })}
        </ul>
        {draft.options.length < LIMITS.options && (
          <button className="editor__add" type="button" onClick={() => set('options', [...draft.options, { id: '', name: EMPTY_TEXT, hex: '#C4123F' }])}>
            Add a shade
          </button>
        )}
      </Group>

      <Group name="shade" label="Background" error={errors.shade} hint="Shows behind the photo while it loads, and around cut-out photos.">
        <div className="backgrounds">
          {BACKGROUNDS.map((hex, index) => (
            <label key={hex} style={{ background: hex }}>
              <input
                type="radio"
                name="background"
                checked={draft.shade.toUpperCase() === hex}
                onChange={() => set('shade', hex)}
                aria-label={`Background ${index + 1}`}
              />
            </label>
          ))}
          <input type="color" value={draft.shade} onChange={(e) => set('shade', e.target.value)} aria-label="Your own background colour" />
        </div>
      </Group>

      <label className="switch switch--row">
        <input type="checkbox" role="switch" checked={!draft.soldOut} onChange={(e) => set('soldOut', !e.target.checked)} />
        <span>In stock</span>
      </label>

      {product && (
        <div className="editor__delete">
          {isAskingDelete ? (
            <>
              <p>Delete {pick(product.name, 'en')} and its photos? This cannot be undone.</p>
              <button type="button" className="button button--danger" onClick={remove} disabled={Boolean(busy)}>
                Yes, delete it
              </button>
              <button type="button" className="button button--quiet" onClick={() => setIsAskingDelete(false)}>
                Keep it
              </button>
            </>
          ) : (
            <button type="button" className="editor__ask-delete" onClick={() => setIsAskingDelete(true)}>
              Delete this product
            </button>
          )}
        </div>
      )}

      <div className="editor__save">
        {problem && (
          <p className="admin__problem" role="alert">
            {problem}
          </p>
        )}
        <button className="button" type="submit" disabled={Boolean(busy)}>
          {busy || 'Save product'}
        </button>
      </div>
    </form>
  );
}
