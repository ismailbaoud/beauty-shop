import { useStore } from '@nanostores/react';
import { useCallback, useEffect, useState } from 'react';
import { bagTotal, MAX_QUANTITY, setQuantity, type BagLine, type Change } from '../../lib/bag';
import { bag, refreshBag } from '../../lib/bag-store';
import { pick } from '../../lib/lang';
import { formatMoney } from '../../lib/money';
import { buildOrderMessage, NOBODY, type Customer } from '../../lib/order';
import { whatsappUrl } from '../../lib/whatsapp';
import { pageData } from '../../scripts/page-data';
import { lang, t } from '../../scripts/page-lang';

const CUSTOMER_KEY = 'customer';

const lineLabel = ({ name, optionName }: BagLine): string =>
  optionName ? t.inShade(pick(name, lang), pick(optionName, lang)) : pick(name, lang);

function changeText({ kind, line }: Change): string {
  if (kind === 'price') return t.newPrice(pick(line.name, lang), formatMoney(line.priceCents, lang));
  return kind === 'gone' ? t.gone(lineLabel(line)) : t.nowSoldOut(pick(line.name, lang));
}

function readCustomer(): Customer {
  try {
    const saved = JSON.parse(localStorage.getItem(CUSTOMER_KEY) ?? '{}') as Partial<Customer>;
    return { name: String(saved.name ?? ''), address: String(saved.address ?? ''), note: '' };
  } catch {
    return NOBODY;
  }
}

function saveCustomer({ name, address }: Customer): void {
  try {
    localStorage.setItem(CUSTOMER_KEY, JSON.stringify({ name, address }));
  } catch {
    // They can type it again next time.
  }
}

export function Bag({ dialog }: { dialog: HTMLDialogElement }) {
  const lines = useStore(bag);
  const [customer, setCustomer] = useState(readCustomer);
  const [changes, setChanges] = useState<Change[]>([]);
  const [isSent, setIsSent] = useState(false);

  const checkWithShop = useCallback(() => {
    setIsSent(false);
    setChanges([]);
    // Offline: the shop confirms prices in the chat anyway, so the bag stays usable.
    refreshBag().then(setChanges, () => {});
  }, []);

  useEffect(() => {
    checkWithShop();
    dialog.addEventListener('bag-open', checkWithShop);
    return () => dialog.removeEventListener('bag-open', checkWithShop);
  }, [dialog, checkWithShop]);

  const change = (field: keyof Customer, value: string) => {
    const next = { ...customer, [field]: value };
    setCustomer(next);
    saveCustomer(next);
  };

  return (
    <div className="bag">
      <div className="panel__head">
        <h2 id="bag-title">{isSent ? t.lastStep : t.yourBag}</h2>
        <button className="icon-button" type="button" data-close aria-label={t.closeBag}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </div>

      <div role="status">
        {changes.length > 0 && (
          <ul className="notice">
            {changes.map((change) => (
              <li key={`${change.line.productId}/${change.line.option}`}>{changeText(change)}</li>
            ))}
          </ul>
        )}
      </div>

      {lines.length === 0 ? (
        <EmptyBag onClose={() => dialog.close()} />
      ) : isSent ? (
        <Sent
          onDone={() => {
            bag.set([]);
            dialog.close();
          }}
          onBack={() => setIsSent(false)}
        />
      ) : (
        <>
          <div className="bag__scroll">
            <ul className="bag__lines">
              {lines.map((line) => (
                <Line key={`${line.productId}/${line.option}`} line={line} />
              ))}
            </ul>
            <Details customer={customer} onChange={change} />
          </div>
          <div className="bag__foot">
            <p className="bag__total">
              <span>{t.total}</span>
              <strong>{formatMoney(bagTotal(lines), lang)}</strong>
            </p>
            {pageData.whatsappNumber ? (
              <>
                <a
                  className="button button--whatsapp"
                  href={whatsappUrl(pageData.whatsappNumber, buildOrderMessage(lines, customer, lang))}
                  target="_blank"
                  rel="noopener"
                  onClick={() => setIsSent(true)}
                >
                  {t.order}
                </a>
                <p className="bag__hint">{t.orderHint}</p>
              </>
            ) : (
              <p className="notice bag__closed">{t.notOpen}</p>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function Line({ line }: { line: BagLine }) {
  const { productId, option, optionName, priceCents, quantity, photo } = line;
  const label = lineLabel(line);
  const address = `/${lang}/p/${productId}`;
  const setTo = (next: number) => bag.set(setQuantity(bag.get(), productId, option, next));

  return (
    <li className="line">
      <a className="line__photo" href={address} tabIndex={-1} aria-hidden="true">
        {photo && <img src={photo} alt="" width="64" height="80" />}
      </a>
      <div className="line__text">
        <a href={address}>
          <bdi>{pick(line.name, lang)}</bdi>
        </a>
        {optionName && <span>{pick(optionName, lang)}</span>}
        <strong>{formatMoney(priceCents * quantity, lang)}</strong>
      </div>
      <div className="line__side">
        <div className="stepper" role="group" aria-label={t.quantityOf(label)}>
          <button type="button" onClick={() => setTo(quantity - 1)} aria-label={quantity === 1 ? t.remove(label) : t.oneLess}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              {quantity === 1 ? <path d="M5 7h14M10 7V4.5h4V7M7 7l1 12.5h8L17 7" /> : <path d="M5 12h14" />}
            </svg>
          </button>
          <output>{quantity}</output>
          <button type="button" onClick={() => setTo(quantity + 1)} aria-label={t.oneMore} disabled={quantity >= MAX_QUANTITY}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
        </div>
      </div>
    </li>
  );
}

/** None of these questions blocks the order. */
function Details({ customer, onChange }: { customer: Customer; onChange: (field: keyof Customer, value: string) => void }) {
  return (
    <details className="bag__details">
      <summary>{t.addDetails}</summary>
      <p>{t.detailsHint}</p>
      <label className="field">
        <span>{t.name}</span>
        <input
          type="text"
          dir="auto"
          autoComplete="name"
          maxLength={80}
          value={customer.name}
          onChange={(e) => onChange('name', e.target.value)}
        />
      </label>
      <label className="field">
        <span>{t.addressField}</span>
        <input
          type="text"
          dir="auto"
          autoComplete="street-address"
          maxLength={200}
          value={customer.address}
          onChange={(e) => onChange('address', e.target.value)}
        />
      </label>
      <label className="field">
        <span>{t.note}</span>
        <textarea rows={2} dir="auto" maxLength={300} value={customer.note} onChange={(e) => onChange('note', e.target.value)} />
      </label>
    </details>
  );
}

function EmptyBag({ onClose }: { onClose: () => void }) {
  return (
    <div className="bag__message">
      <p>{t.emptyBag}</p>
      <button className="button" type="button" onClick={onClose}>
        {t.keepLooking}
      </button>
    </div>
  );
}

function Sent({ onDone, onBack }: { onDone: () => void; onBack: () => void }) {
  return (
    <div className="bag__message">
      <p>{t.pressSend(pageData.shopName)}</p>
      <button className="button" type="button" onClick={onDone}>
        {t.sentIt}
      </button>
      <button className="button button--quiet" type="button" onClick={onBack}>
        {t.backToBag}
      </button>
    </div>
  );
}
