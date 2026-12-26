import type { Item } from "@/lib/strapi";
import styles from "./packing-list.module.css";

const PICTURES: Record<Item["picture"], React.ReactNode> = {
  Water: (
    <>
      <path d="M58 14h34v18H58z" fill="#16211f" />
      <path d="M50 38q0-8 8-8h34q8 0 8 8v92q0 8-8 8H58q-8 0-8-8z" fill="#1f7a8c" />
      <path d="M50 70h50v36H50z" fill="#8fd0d6" />
      <path d="M58 44v80" stroke="#fff" strokeWidth="5" opacity=".55" />
    </>
  ),
  Hat: (
    <>
      <ellipse cx="75" cy="100" rx="66" ry="20" fill="#b9853f" />
      <path d="M36 98c0-46 14-62 39-62s39 16 39 62c-22 10-56 10-78 0z" fill="#dba955" />
      <path d="M36 86c22 11 56 11 78 0v13c-22 10-56 10-78 0z" fill="#d9391a" />
    </>
  ),
  Shoes: (
    <>
      <path d="M34 24h44l4 44 40 18q12 6 12 20v10H30z" fill="#8a4a26" />
      <path d="M26 114h110v14H26z" fill="#231612" />
      <path d="M34 24h44l1 12H34z" fill="#d9a066" />
      <path d="M62 50h20M64 62h20M72 74l18-8" stroke="#ffc414" strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  Snacks: (
    <>
      <path d="M30 60h90l-8 72H38z" fill="#d9391a" />
      <path d="M30 60l10-20h70l10 20z" fill="#a82a12" />
      <circle cx="75" cy="96" r="20" fill="#ffc414" />
      <path d="M66 96a9 9 0 0118 0z" fill="#8a4a26" />
    </>
  ),
  Torch: (
    <>
      <path d="M12 74q63-44 126 0v18q-63-40-126 0z" fill="#16211f" />
      <rect x="48" y="56" width="54" height="44" rx="9" fill="#ffc414" />
      <circle cx="75" cy="78" r="15" fill="#fff" />
      <path d="M62 108l-12 30h50l-12-30z" fill="#ffe89a" />
    </>
  ),
};

export function PackingList({ items }: { items: Item[] }) {
  return (
    <ul className={styles.list}>
      {items.map(({ id, picture, name, note }) => (
        <li key={id}>
          <svg viewBox="0 0 150 150" aria-hidden="true">
            {PICTURES[picture]}
          </svg>
          <strong>{name}</strong>
          {note && <span>{note}</span>}
        </li>
      ))}
    </ul>
  );
}
