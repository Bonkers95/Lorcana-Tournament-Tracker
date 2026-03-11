import React from "react";

export const INKS = [
  {
    key: "Amethyst",
    label: "Amethyst",
    file: "/inks/amethyst_ink.svg",
    order: 1,
    buttonClass:
      "border-fuchsia-500/40 bg-fuchsia-500/10 hover:bg-fuchsia-500/20",
    activeClass: "ring-2 ring-fuchsia-400 bg-fuchsia-500/20",
    badgeClass: "border-fuchsia-500/30 bg-fuchsia-500/10 text-fuchsia-300",
  },
  {
    key: "Amber",
    label: "Amber",
    file: "/inks/amber_ink.svg",
    order: 0,
    buttonClass:
      "border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20",
    activeClass: "ring-2 ring-amber-400 bg-amber-500/20",
    badgeClass: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  },
  {
    key: "Emerald",
    label: "Emerald",
    file: "/inks/emerald_ink.svg",
    order: 2,
    buttonClass:
      "border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20",
    activeClass: "ring-2 ring-emerald-400 bg-emerald-500/20",
    badgeClass: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  },
  {
    key: "Ruby",
    label: "Ruby",
    file: "/inks/ruby_ink.svg",
    order: 3,
    buttonClass:
      "border-red-500/40 bg-red-500/10 hover:bg-red-500/20",
    activeClass: "ring-2 ring-red-400 bg-red-500/20",
    badgeClass: "border-red-500/30 bg-red-500/10 text-red-300",
  },
  {
    key: "Sapphire",
    label: "Sapphire",
    file: "/inks/sapphire_ink.svg",
    order: 4,
    buttonClass:
      "border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20",
    activeClass: "ring-2 ring-sky-400 bg-sky-500/20",
    badgeClass: "border-sky-500/30 bg-sky-500/10 text-sky-300",
  },
  {
    key: "Steel",
    label: "Steel",
    file: "/inks/steel_ink.svg",
    order: 5,
    buttonClass:
      "border-slate-400/40 bg-slate-400/10 hover:bg-slate-400/20",
    activeClass: "ring-2 ring-slate-300 bg-slate-400/20",
    badgeClass: "border-slate-400/30 bg-slate-400/10 text-slate-200",
  },
];

export function getInkMeta(name) {
  return INKS.find((ink) => ink.key === name);
}

export function sortInkOrder(selected) {
  return [...selected].sort((a, b) => {
    const aInk = getInkMeta(a);
    const bInk = getInkMeta(b);
    return (aInk?.order ?? 999) - (bInk?.order ?? 999);
  });
}

export function colorsArrayToString(colors) {
  return sortInkOrder(colors).join(" / ");
}

export function stringToColorsArray(value) {
  if (!value) return [];
  return sortInkOrder(
    value
      .split("/")
      .map((v) => v.trim())
      .filter(Boolean)
  );
}

function InkImage({ ink, className = "h-7 w-7" }) {
  const meta = getInkMeta(ink);
  if (!meta) return null;

  return (
    <img
      src={meta.file}
      alt={meta.label}
      className={`${className} object-contain select-none`}
      draggable="false"
    />
  );
}

export function ColorPills({ colors = [], size = "md" }) {
  const safeColors = Array.isArray(colors) ? colors : stringToColorsArray(colors);

  if (!safeColors.length) {
    return <span className="text-slate-500">Aucune couleur</span>;
  }

  const wrapperClass =
    size === "sm"
      ? "h-8 w-8 rounded-full"
      : "h-10 w-10 rounded-full";

  const iconClass = size === "sm" ? "h-4 w-4" : "h-5 w-5";

  return (
    <div className="flex flex-wrap gap-2">
      {safeColors.map((color) => {
        const ink = getInkMeta(color);
        if (!ink) return null;

        return (
          <span
            key={color}
            className={`inline-flex items-center justify-center border ${wrapperClass} ${ink.badgeClass}`}
            title={ink.label}
          >
            <InkImage ink={ink.key} className={iconClass} />
          </span>
        );
      })}
    </div>
  );
}

export default function ColorSelector({
  value = [],
  onChange,
  max = 2,
  label = "Couleurs",
}) {
  const selected = Array.isArray(value) ? sortInkOrder(value) : [];

  const toggleInk = (ink) => {
    let next = [];

    if (selected.includes(ink)) {
      next = selected.filter((v) => v !== ink);
    } else {
      if (selected.length >= max) {
        return;
      }
      next = [...selected, ink];
    }

    onChange(sortInkOrder(next));
  };

  return (
    <div className="space-y-3">
      <div className="text-sm font-medium text-slate-300">{label}</div>

      <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
        {INKS.map((ink) => {
          const active = selected.includes(ink.key);

          return (
            <button
              key={ink.key}
              type="button"
              onClick={() => toggleInk(ink.key)}
              className={[
                "flex h-16 w-full items-center justify-center rounded-2xl border transition sm:h-20",
                ink.buttonClass,
                active ? ink.activeClass : "",
              ].join(" ")}
              title={ink.label}
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-slate-950/40 sm:h-12 sm:w-12">
                <InkImage ink={ink.key} className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>
            </button>
          );
        })}
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-950/60 px-4 py-3">
        <div className="mb-2 text-sm text-slate-300">Sélection :</div>
        <ColorPills colors={selected} />
      </div>
    </div>
  );
}