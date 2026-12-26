import { useState } from 'react';
import { ArrowLeft, ArrowUp, Check } from 'lucide-react';
import { buyUpgrade, ownsSkin, takeSkin, upgradeLevel, wornSkin } from './bag';
import type { BagConfig, BagSave } from './bag';

/** La moneda del juego. */
export function Coin({ color }: { color: string }) {
  return (
    <svg className="kit-coin" viewBox="0 0 24 24" width="22" height="22" aria-hidden>
      <circle cx="12" cy="12" r="10.5" fill={color} stroke="rgb(0 0 0 / .45)" strokeWidth="2" />
      <circle cx="12" cy="12" r="6" fill="none" stroke="rgb(255 255 255 / .75)" strokeWidth="2.4" />
    </svg>
  );
}

interface Props {
  config: BagConfig;
  bag: BagSave;
  /** Enseña un aspecto en la escena de detrás. `null`: el que se lleva puesto. */
  onPreview: (skin: string | null) => void;
  onChange: (bag: BagSave) => void;
  onClose: () => void;
}

/** Tienda del juego, con el personaje a la vista detrás. Aquí nada se paga con dinero. */
export function ShopScreen({ config, bag, onPreview, onChange, onClose }: Props) {
  const [tab, setTab] = useState<'skins' | 'upgrades'>('skins');
  const worn = wornSkin(config, bag);
  const [picked, setPicked] = useState(worn);
  const skin = config.skins.find(({ id }) => id === picked) ?? config.skins[0]!;
  const owned = ownsSkin(bag, skin);
  const take = (next: BagSave | null) => next && onChange(next);
  return (
    <div className="kit-screen kit-start kit-shop" data-live>
      <p className="kit-purse" aria-label={`Tienes ${bag.coins} ${config.coin.name}`}><Coin color={config.coin.color} /> {bag.coins}</p>
      <section className="kit-shop__panel" aria-label={config.title}>
        <header>
          {/* oxlint-disable-next-line jsx-a11y/no-autofocus -- se acaba de abrir la tienda: el foco pasa a ella */}
          <button type="button" className="kit-round" aria-label="Volver" autoFocus onClick={onClose}><ArrowLeft aria-hidden size={22} /></button>
          <h2 className="kit-title">{config.title}</h2>
        </header>
        <div className="kit-tabs">
          <button type="button" aria-pressed={tab === 'skins'} onClick={() => setTab('skins')}>{config.skinNoun}</button>
          <button type="button" aria-pressed={tab === 'upgrades'} onClick={() => { setTab('upgrades'); onPreview(null); setPicked(worn); }}>Mejoras</button>
        </div>
        {tab === 'skins' ? (
          <>
            <div className="kit-skins">
              {config.skins.map((item) => (
                <button key={item.id} type="button" className="kit-skin" aria-pressed={item.id === picked} onClick={() => { setPicked(item.id); onPreview(item.id); }}>
                  <i style={{ background: `linear-gradient(135deg, ${item.colors[0]} 50%, ${item.colors[1]} 50%)` }} />
                  <strong>{item.name}</strong>
                  {item.id === worn ? <span><Check aria-hidden size={16} /> Puesto</span> : ownsSkin(bag, item) ? <span>Tuyo</span> : <span><Coin color={config.coin.color} /> {item.price}</span>}
                </button>
              ))}
            </div>
            <button type="button" className="kit-play" disabled={skin.id === worn || (!owned && skin.price > bag.coins)} onClick={() => take(takeSkin(config, bag, skin.id))}>
              <span>{skin.id === worn ? 'Elegido' : owned ? 'Elegir' : skin.price > bag.coins ? `Te faltan ${skin.price - bag.coins}` : `Comprar por ${skin.price}`}</span>
            </button>
          </>
        ) : (
          <ul className="kit-upgrades">
            {config.upgrades.map(({ id, name, hint, prices }) => {
              const level = upgradeLevel(config, bag, id);
              const price = prices[level];
              return (
                <li key={id}>
                  <span>
                    <strong>{name}</strong>
                    <small>{hint}</small>
                    <span className="kit-pips" role="img" aria-label={`Nivel ${level} de ${prices.length}`}>{prices.map((cost, i) => <i key={cost} data-on={i < level || undefined} />)}</span>
                  </span>
                  <button type="button" className="button button--primary" disabled={price === undefined || price > bag.coins} onClick={() => take(buyUpgrade(config, bag, id))}>
                    {price === undefined ? 'Al máximo' : <><ArrowUp aria-hidden size={18} /> <Coin color={config.coin.color} /> {price}</>}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
