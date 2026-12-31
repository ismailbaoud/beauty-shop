import type { ReactNode } from 'react';
import { direction, LANG_NAMES, LANGS, pick, type Lang, type Text } from '../../lib/lang';

export const LANG_IN_ENGLISH: Text = { fr: 'French', ar: 'Arabic', en: 'English' };

type FieldProps = { name: string; label: string; hint?: string; error?: string; children: ReactNode };

/** The error sits outside the label, so the field keeps its short name for screen readers. */
export function Field({ name, label, hint, error, children }: FieldProps) {
  return (
    <div className="field">
      <label htmlFor={`field-${name}`}>{label}</label>
      {hint && (
        <p className="field__hint" id={`hint-${name}`}>
          {hint}
        </p>
      )}
      {children}
      <ErrorText name={name} text={error} />
    </div>
  );
}

export function Group({ name, label, hint, error, children }: FieldProps) {
  return (
    <fieldset className="group" aria-describedby={`hint-${name}${error ? ` error-${name}` : ''}`}>
      <legend>{label}</legend>
      <p className="group__hint" id={`hint-${name}`}>
        {hint}
      </p>
      {children}
      <ErrorText name={name} text={error} />
    </fieldset>
  );
}

function ErrorText({ name, text }: { name: string; text?: string }) {
  if (!text) return null;
  return (
    <span className="error" id={`error-${name}`}>
      {text}
    </span>
  );
}

type TabsProps = { lang: Lang; onChange: (lang: Lang) => void; isFilled: (lang: Lang) => boolean };

/** Every translated field on the page shows the language picked here. */
export function LanguageTabs({ lang, onChange, isFilled }: TabsProps) {
  return (
    <Group name="lang" label="Writing in" hint="One language is enough. Customers see it wherever a translation is missing.">
      <div className="tabs">
        {LANGS.map((other) => (
          <label key={other}>
            <input type="radio" name="writing-lang" checked={other === lang} onChange={() => onChange(other)} />
            <span lang={other}>{LANG_NAMES[other]}</span>
            <span className="visually-hidden">{isFilled(other) ? 'filled in' : 'empty'}</span>
            {isFilled(other) && <i aria-hidden="true" />}
          </label>
        ))}
      </div>
    </Group>
  );
}

type TextProps = {
  text: Text;
  lang: Lang;
  maxLength: number;
  onChange: (text: Text) => void;
  rows?: number;
  id?: string;
  'aria-label'?: string;
};

/** Shows the text in one language, with the other language as a faint hint of what to translate. */
export function TextInput({ text, lang, onChange, rows, ...rest }: TextProps) {
  const props = {
    ...rest,
    lang,
    dir: direction(lang),
    value: text[lang],
    placeholder: pick(text, lang),
    onChange: (event: { target: { value: string } }) => onChange({ ...text, [lang]: event.target.value }),
  };
  return rows ? <textarea rows={rows} {...props} /> : <input type="text" {...props} />;
}

export const Cross = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);
