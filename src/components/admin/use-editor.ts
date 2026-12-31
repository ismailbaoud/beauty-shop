import { useEffect, useRef, useState } from 'react';
import { FieldErrors } from './api';

/** What the product and settings forms share: errors, saving, and not losing work. */
export function useEditor() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState('');
  const [isChanged, setIsChanged] = useState(false);
  const [refusals, setRefusals] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    scrollTo(0, 0);
    heading.current?.focus();
  }, []);

  useEffect(() => {
    if (!isChanged) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    addEventListener('beforeunload', warn);
    return () => removeEventListener('beforeunload', warn);
  }, [isChanged]);

  // After the shop refuses a save, go to the first field that needs fixing.
  useEffect(() => {
    if (refusals > 0) form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [refusals]);

  const markChanged = (field: string) => {
    setErrors(({ [field]: _fixed, ...rest }) => rest);
    setIsChanged(true);
  };

  /** Runs a slow step, with its name on the save button and any failure shown above it. */
  const run = async (label: string, step: () => Promise<void>) => {
    setBusy(label);
    setProblem('');
    try {
      await step();
    } catch (error) {
      if (error instanceof FieldErrors) {
        setErrors(error.fields);
        setRefusals((count) => count + 1);
      }
      setProblem((error as Error).message);
    } finally {
      setBusy('');
    }
  };

  const fieldProps = (name: string) => ({
    id: `field-${name}`,
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby': errors[name] ? `error-${name}` : undefined,
  });

  const mayLeave = (): boolean => !isChanged || confirm('Leave without saving your changes?');

  return { errors, problem, setProblem, busy, heading, form, markChanged, run, fieldProps, mayLeave };
}
