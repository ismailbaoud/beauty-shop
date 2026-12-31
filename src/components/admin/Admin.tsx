import { useEffect, useMemo, useState } from 'react';
import { LANGS, pick } from '../../lib/lang';
import { formatMoney } from '../../lib/money';
import type { PublicProduct } from '../../lib/product';
import { categoryName, type Settings } from '../../lib/settings';
import { fetchProducts, fetchSettings, saveProduct, signOut, toDraft } from './api';
import { ProductForm } from './ProductForm';
import { SettingsForm } from './SettingsForm';

type Editing = { product: PublicProduct | null } | 'settings' | null;

const nameOf = (product: PublicProduct): string => pick(product.name, 'en');

export default function Admin() {
  const [products, setProducts] = useState<PublicProduct[] | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [problem, setProblem] = useState('');
  const [message, setMessage] = useState('');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Editing>(null);

  const load = () => {
    setProblem('');
    Promise.all([fetchProducts(), fetchSettings()]).then(
      ([freshProducts, freshSettings]) => {
        setProducts(freshProducts);
        setSettings(freshSettings);
      },
      (error: Error) => setProblem(error.message),
    );
  };
  useEffect(load, []);

  const found = useMemo(() => {
    const words = search.trim().toLowerCase();
    return (products ?? []).filter(({ name, category }) =>
      LANGS.map((lang) => `${name[lang]} ${settings ? categoryName(settings, category, lang) : ''}`)
        .join(' ')
        .toLowerCase()
        .includes(words),
    );
  }, [products, settings, search]);

  const replace = (saved: PublicProduct) =>
    setProducts((all) => {
      const list = all ?? [];
      return list.some(({ id }) => id === saved.id) ? list.map((p) => (p.id === saved.id ? saved : p)) : [saved, ...list];
    });

  const toggleStock = async (product: PublicProduct) => {
    const changed = { ...product, soldOut: !product.soldOut };
    replace(changed);
    setProblem('');
    try {
      await saveProduct(product.id, toDraft(changed));
      setMessage(`${nameOf(product)} is now ${changed.soldOut ? 'sold out' : 'in stock'}.`);
    } catch (error) {
      replace(product);
      setProblem((error as Error).message);
    }
  };

  if (settings && editing === 'settings') {
    return (
      <SettingsForm
        settings={settings}
        onClose={() => setEditing(null)}
        onSaved={(saved) => {
          setSettings(saved);
          setMessage('Your settings are saved and live in the shop.');
          setEditing(null);
        }}
      />
    );
  }

  if (settings && editing && editing !== 'settings') {
    return (
      <ProductForm
        product={editing.product}
        categories={settings.categories}
        onClose={() => setEditing(null)}
        onSaved={(saved) => {
          replace(saved);
          setMessage(`${nameOf(saved)} is saved and live in the shop.`);
          setEditing(null);
        }}
        onDeleted={(deleted) => {
          setProducts((all) => (all ?? []).filter(({ id }) => id !== deleted.id));
          setMessage(`${nameOf(deleted)} is deleted.`);
          setEditing(null);
        }}
      />
    );
  }

  return (
    <div className="admin">
      <header className="admin__head">
        <h1>Products</h1>
        <nav aria-label="Admin">
          <a href="/">See the shop</a>
          <button type="button" onClick={() => setEditing('settings')} disabled={!settings}>
            Settings
          </button>
          <button type="button" onClick={() => signOut().then(() => location.assign('/admin/login'), load)}>
            Sign out
          </button>
        </nav>
      </header>

      {settings?.whatsappNumber === '' && (
        <p className="admin__warning">
          Orders cannot reach you yet.{' '}
          <button type="button" onClick={() => setEditing('settings')}>
            Add your shop name and WhatsApp number
          </button>
        </p>
      )}
      <p className="admin__message" role="status">
        {message}
      </p>
      {problem && (
        <p className="admin__problem" role="alert">
          {problem}{' '}
          <button type="button" onClick={load}>
            Try again
          </button>
        </p>
      )}

      <div className="admin__tools">
        <label className="field">
          <span className="visually-hidden">Search products</span>
          <input type="search" placeholder="Search products" value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
        <button className="button admin__new" type="button" disabled={!settings} onClick={() => setEditing({ product: null })}>
          Add a product
        </button>
      </div>

      {products === null && !problem && <p>Loading your products</p>}
      {products?.length === 0 && <p>No products yet. Add your first one and it appears in the shop right away.</p>}
      {products !== null && products.length > 0 && found.length === 0 && <p>No product matches "{search.trim()}".</p>}

      <ul className="admin__list">
        {found.map((product) => (
          <li key={product.id} className="item">
            <button className="item__open" type="button" onClick={() => setEditing({ product })}>
              <span className="item__photo" style={{ background: product.shade }}>
                {product.photos[0] && <img src={product.photos[0]} alt="" loading="lazy" width="56" height="70" />}
              </span>
              <span className="item__text">
                <strong>
                  <bdi>{nameOf(product)}</bdi>
                </strong>
                <span>
                  {formatMoney(product.priceCents, 'en')}, {settings && categoryName(settings, product.category, 'en')}
                </span>
              </span>
              <span className="visually-hidden">Edit</span>
            </button>
            <label className="switch">
              <input
                type="checkbox"
                role="switch"
                checked={!product.soldOut}
                onChange={() => void toggleStock(product)}
                aria-label={`${nameOf(product)} in stock`}
              />
              <span aria-hidden="true">{product.soldOut ? 'Sold out' : 'In stock'}</span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}
