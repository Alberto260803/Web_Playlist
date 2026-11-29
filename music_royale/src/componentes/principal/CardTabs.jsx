// Pestañas para elegir qué playlist se ve en pantallas estrechas (en pantallas anchas están ocultas por CSS)
// items: [{ idx, label }]  ·  selected: posición seleccionada  ·  onSelect(posición)
const CardTabs = ({ items, selected, onSelect }) => (
  <div className="tabs" role="tablist">
    {items.map((item, position) => (
      <button
        type="button"
        key={item.idx}
        role="tab"
        aria-selected={selected === position}
        data-idx={item.idx}
        className={`tab${selected === position ? ' selected' : ''}`}
        onClick={() => onSelect(position)}
      >
        {item.label}
      </button>
    ))}
  </div>
);

export default CardTabs;