"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

export function Greeting({ name }: { name: string }) {
  const hour = useSyncExternalStore(subscribe, () => new Date().getHours(), () => -1);
  const part = hour < 0 ? "Welcome back" : hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  return (
    <>
      {part}, {name}
    </>
  );
}

export function Today() {
  const text = useSyncExternalStore(subscribe, () => new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" }), () => "");
  return <>{text}</>;
}
