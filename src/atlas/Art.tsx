import art from './art.svg?raw';

/** The illustration set (symbols), added to the page once. Static, from this repository. */
export function ArtSprite() {
  return <div hidden aria-hidden="true" className="art-sprite" dangerouslySetInnerHTML={{ __html: art }} />;
}

export function Pic({ id, label }: { id: string; label: string }) {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" role="img" aria-label={label}>
      <use href={`#s-${id}`} />
    </svg>
  );
}
