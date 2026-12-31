import { useState, type SubmitEvent } from 'react';
import { DEFAULT_LANG, EMPTY_TEXT, pick, type Lang, type Text } from '../../lib/lang';
import { SETTINGS_LIMITS as LIMITS, type Category, type Settings } from '../../lib/settings';
import { whatsappUrl } from '../../lib/whatsapp';
import { saveSettings } from './api';
import { Cross, Field, Group, LANG_IN_ENGLISH, LanguageTabs, TextInput } from './fields';
import { useEditor } from './use-editor';

type Props = { settings: Settings; onClose: () => void; onSaved: (settings: Settings) => void };

export function SettingsForm({ settings, onClose, onSaved }: Props) {
  const [name, setName] = useState(settings.name);
  const [number, setNumber] = useState(settings.whatsappNumber && `+${settings.whatsappNumber}`);
  const [tagline, setTagline] = useState<Text>(settings.tagline);
  const [categories, setCategories] = useState<Category[]>(settings.categories);
  const [lang, setLang] = useState<Lang>(DEFAULT_LANG);
  const { errors, problem, busy, heading, form, markChanged, run, fieldProps, mayLeave } = useEditor();

  const changeCategories = (next: Category[]) => {
    setCategories(next);
    markChanged('categories');
  };

  const save = (event: SubmitEvent) => {
    event.preventDefault();
    void run('Saving', async () => onSaved(await saveSettings({ name, whatsappNumber: number, tagline, categories })));
  };

  return (
    <form className="admin editor" ref={form} onSubmit={save} noValidate>
      <header className="admin__head">
        <h1 ref={heading} tabIndex={-1}>
          Settings
        </h1>
        <button type="button" onClick={() => mayLeave() && onClose()}>
          Back to products
        </button>
      </header>

      <Field name="name" label="Shop name" error={errors.name}>
        <input
          type="text"
          dir="auto"
          maxLength={LIMITS.name}
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            markChanged('name');
          }}
          {...fieldProps('name')}
        />
      </Field>

      <Field
        name="whatsappNumber"
        label="WhatsApp number"
        hint="Orders arrive here. For a number outside Morocco, start with + and the country code."
        error={errors.whatsappNumber}
      >
        <input
          type="tel"
          autoComplete="tel"
          placeholder="06 12 34 56 78"
          value={number}
          onChange={(e) => {
            setNumber(e.target.value);
            markChanged('whatsappNumber');
          }}
          {...fieldProps('whatsappNumber')}
        />
        {settings.whatsappNumber && (
          <a className="field__link" href={whatsappUrl(settings.whatsappNumber)} target="_blank" rel="noopener">
            Open the saved number in WhatsApp
          </a>
        )}
      </Field>

      <LanguageTabs
        lang={lang}
        onChange={setLang}
        isFilled={(other) => tagline[other] !== '' && categories.every((category) => category.name[other] !== '')}
      />

      <Field name="tagline" label={`Tagline in ${LANG_IN_ENGLISH[lang]}`} error={errors.tagline}>
        <TextInput
          text={tagline}
          lang={lang}
          maxLength={LIMITS.tagline}
          onChange={(text) => {
            setTagline(text);
            markChanged('tagline');
          }}
          {...fieldProps('tagline')}
        />
      </Field>

      <Group
        name="categories"
        label={`Categories in ${LANG_IN_ENGLISH[lang]}`}
        hint="They show in this order at the top of the shop."
        error={errors.categories}
      >
        <ul className="rows">
          {categories.map((category, index) => (
            <li key={index}>
              <div className="field">
                <TextInput
                  text={category.name}
                  lang={lang}
                  maxLength={LIMITS.categoryName}
                  aria-label={`Category ${index + 1}`}
                  onChange={(text) => changeCategories(categories.map((c, i) => (i === index ? { ...c, name: text } : c)))}
                />
              </div>
              <button
                className="icon-button"
                type="button"
                aria-label={`Remove category ${pick(category.name, 'en') || index + 1}`}
                onClick={() => changeCategories(categories.filter((_, i) => i !== index))}
              >
                <Cross />
              </button>
            </li>
          ))}
        </ul>
        {categories.length < LIMITS.categories && (
          <button className="editor__add" type="button" onClick={() => changeCategories([...categories, { id: '', name: EMPTY_TEXT }])}>
            Add a category
          </button>
        )}
      </Group>

      <div className="editor__save">
        {problem && (
          <p className="admin__problem" role="alert">
            {problem}
          </p>
        )}
        <button className="button" type="submit" disabled={Boolean(busy)}>
          {busy || 'Save settings'}
        </button>
      </div>
    </form>
  );
}
