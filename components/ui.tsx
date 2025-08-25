import React from "react";
import clsx from "clsx";

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={clsx("card p-5", className)} {...props} />;
}

export function Button({ className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button className={clsx("btn", className)} {...props} />;
}

export function Tabs({ tabs, active, onChange }: { tabs: string[]; active: string; onChange: (v: string) => void; }) {
  return (
    <div className="flex gap-2">
      {tabs.map(t => (
        <button
          key={t}
          onClick={() => onChange(t)}
          className={clsx("badge", active === t ? "ring-indigo-400" : "opacity-70 hover:opacity-100")}
        >
          {t}
        </button>
      ))}
    </div>
  );
}
